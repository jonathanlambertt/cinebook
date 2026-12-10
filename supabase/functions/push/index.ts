// Sends push notifications, on Supabase Edge Functions (Deno).
//
// Database triggers call it through pg_net (send_push in the push
// notifications migration), never the app. They send the PUSH_WEBHOOK_SECRET
// secret as a bearer token, kept in each project's Vault as
// `push_webhook_secret`; config.jsonc turns verify_jwt off, and this checks
// the secret itself. It reads people's push tokens with the secret key and
// sends through Expo's push service, with EXPO_ACCESS_TOKEN (Expo's "enhanced
// push security").
//
// Route:
//   POST /push { kind: "follow", follower_id, followee_id }
//     "<name> started following you", which opens the follower's profile.
//     Answers { sent: number }.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

/** Expo takes at most this many messages per request. */
const EXPO_BATCH_SIZE = 100;

/** The Android channel the app makes (lib/notifications.ts). */
const ANDROID_CHANNEL = "default";

/** The same as NAMELESS_PERSON in lib/profile.ts. */
const NAMELESS_PERSON = "Cinebook member";

const webhookSecret = Deno.env.get("PUSH_WEBHOOK_SECRET");
const expoAccessToken = Deno.env.get("EXPO_ACCESS_TOKEN");

/** What went wrong, sent as `code` with every error. */
type ErrorCode =
  | "method_not_allowed"
  | "unauthorized"
  | "bad_request"
  | "not_configured"
  | "internal";

function errorResponse(status: number, code: ErrorCode, message: string) {
  return Response.json({ error: message, code }, { status });
}

type FollowPayload = {
  kind: "follow";
  follower_id: string;
  followee_id: string;
};

/** A message for Expo's push service. */
type ExpoMessage = {
  to: string;
  body: string;
  sound: "default";
  channelId: string;
  /** `url` is the screen a tap opens (lib/notifications.ts). */
  data: { url: string; kind: string };
};

type ExpoTicket =
  | { status: "ok"; id: string }
  | { status: "error"; message: string; details?: { error?: string } };

/** Compares in constant time, so the secret can't be guessed a byte at a time. */
function safeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

/** What to call someone, as nameOf in lib/profile.ts does. Keep them in step. */
function nameOf(person: {
  display_name: string | null;
  username: string | null;
}): string {
  if (person.display_name !== null) return person.display_name;
  if (person.username !== null) return `@${person.username}`;
  return NAMELESS_PERSON;
}

function isFollowPayload(body: unknown): body is FollowPayload {
  const payload = body as Partial<FollowPayload> | null;
  return (
    payload?.kind === "follow" &&
    typeof payload.follower_id === "string" &&
    typeof payload.followee_id === "string"
  );
}

export default {
  fetch: withSupabase({ auth: "none" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return errorResponse(405, "method_not_allowed", "Only POST is supported");
    }
    if (!webhookSecret || !expoAccessToken) {
      return errorResponse(
        500,
        "not_configured",
        "Set PUSH_WEBHOOK_SECRET and EXPO_ACCESS_TOKEN",
      );
    }
    const bearer = req.headers.get("authorization")?.replace(/^Bearer /, "");
    if (!bearer || !safeEqual(bearer, webhookSecret)) {
      return errorResponse(401, "unauthorized", "Wrong or missing secret");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorResponse(400, "bad_request", "Send JSON");
    }
    if (!isFollowPayload(body)) {
      return errorResponse(400, "bad_request", "Unknown notification");
    }

    try {
      const db = ctx.supabaseAdmin;
      const { follower_id: followerId, followee_id: followeeId } = body;

      // Unfollowed already, e.g. a follow tapped by mistake: say nothing.
      const { data: follow, error: followError } = await db
        .from("follows")
        .select("follower_id")
        .eq("follower_id", followerId)
        .eq("followee_id", followeeId)
        .maybeSingle();
      if (followError) throw followError;
      if (!follow) return Response.json({ sent: 0 });

      const { data: follower, error: followerError } = await db
        .from("profiles")
        .select("display_name, username, hidden")
        .eq("id", followerId)
        .maybeSingle();
      if (followerError) throw followerError;
      // Hidden accounts, such as App Review's, stay out of sight.
      if (!follower || follower.hidden) return Response.json({ sent: 0 });

      const { data: tokens, error: tokensError } = await db
        .from("push_tokens")
        .select("token")
        .eq("user_id", followeeId);
      if (tokensError) throw tokensError;

      const messages: ExpoMessage[] = tokens.map(({ token }) => ({
        to: token,
        body: `${nameOf(follower)} started following you`,
        sound: "default",
        channelId: ANDROID_CHANNEL,
        data: { url: `/user/${followerId}`, kind: "follow" },
      }));

      const sent = await sendToExpo(messages, async (deadTokens) => {
        const { error } = await db
          .from("push_tokens")
          .delete()
          .in("token", deadTokens);
        if (error) console.error("Couldn't delete dead tokens:", error);
      });
      return Response.json({ sent });
    } catch (error) {
      console.error("Couldn't send the notification:", error);
      return errorResponse(500, "internal", "Couldn't send the notification");
    }
  }),
};

/**
 * Sends messages through Expo's push service, in batches, and returns how many
 * it accepted. Tokens whose app was uninstalled (DeviceNotRegistered) go to
 * `onDeadTokens`, to be forgotten. Receipts aren't checked.
 */
async function sendToExpo(
  messages: ExpoMessage[],
  onDeadTokens: (tokens: string[]) => Promise<void>,
): Promise<number> {
  let accepted = 0;
  const dead: string[] = [];

  for (let start = 0; start < messages.length; start += EXPO_BATCH_SIZE) {
    const batch = messages.slice(start, start + EXPO_BATCH_SIZE);
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${expoAccessToken}`,
      },
      body: JSON.stringify(batch),
    });
    if (!response.ok) {
      throw new Error(
        `Expo answered ${response.status}: ${await response.text()}`,
      );
    }
    const { data: tickets } = (await response.json()) as {
      data: ExpoTicket[];
    };
    tickets.forEach((ticket, index) => {
      if (ticket.status === "ok") {
        accepted += 1;
      } else if (ticket.details?.error === "DeviceNotRegistered") {
        dead.push(batch[index].to);
      } else {
        console.error("Expo rejected a message:", ticket.message);
      }
    });
  }

  if (dead.length > 0) await onDeadTokens(dead);
  return accepted;
}
