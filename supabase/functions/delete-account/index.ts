// Deletes the signed-in user's account, on Supabase Edge Functions (Deno).
//
// Only the secret key can delete a user, so the app asks this function to.
// Signed-in users only: config.jsonc keeps verify_jwt on, and withSupabase
// rejects anything that isn't a user's JWT with a 401. It deletes the user the
// JWT belongs to, never one named in the request.
//
// Deleting the auth user deletes their profile, whose foreign keys delete their
// logs, ratings, watchlist and follows (all `on delete cascade`).
//
// Sign in with Apple: Apple wants an app to revoke a user's Apple tokens when
// their account is deleted. Native sign-in never gives the server a refresh
// token, so the app has the person confirm with Apple once more and sends the
// fresh authorization code. This exchanges it for a refresh token and revokes
// that, which disconnects Cinebook from their Apple ID. That needs the
// APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY (a Sign in with Apple .p8
// key, as PEM) secrets.
//
// Route:
//   POST /delete-account { apple_authorization_code?: string }
//     answers { deleted: true }
//
// lib/account.ts in the app calls it; keep the two in step.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { decodeJwt, importPKCS8, SignJWT } from "jose";

/** What went wrong, sent as `code` with every error. */
type ErrorCode =
  | "method_not_allowed"
  | "unauthorized"
  | "bad_request"
  | "not_configured"
  | "apple_account_mismatch"
  | "delete_failed";

function errorResponse(status: number, code: ErrorCode, message: string) {
  return Response.json({ error: message, code }, { status });
}

/** The app's bundle ID: the client ID of a native Sign in with Apple. */
const APPLE_CLIENT_ID = "app.cinebook";
const APPLE_URL = "https://appleid.apple.com";

const appleTeamId = Deno.env.get("APPLE_TEAM_ID");
const appleKeyId = Deno.env.get("APPLE_KEY_ID");
const applePrivateKey = Deno.env.get("APPLE_PRIVATE_KEY");

type DeleteRequest = { apple_authorization_code?: string };

/** Thrown when the Apple ID that confirmed isn't the account's. */
class AppleAccountMismatchError extends Error {}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return errorResponse(405, "method_not_allowed", "Only POST is supported");
    }

    // From the verified JWT.
    const userId = ctx.userClaims?.id;
    if (!userId) {
      return errorResponse(401, "unauthorized", "Sign in to delete your account");
    }

    // Older apps, and accounts without Apple, send no body.
    let body: DeleteRequest = {};
    const text = await req.text();
    if (text.trim().length > 0) {
      try {
        body = (JSON.parse(text) ?? {}) as DeleteRequest;
      } catch {
        return errorResponse(400, "bad_request", "Send JSON");
      }
    }
    const code = body.apple_authorization_code;
    if (code !== undefined && typeof code !== "string") {
      return errorResponse(400, "bad_request", "Send the code as a string");
    }

    if (code) {
      if (!appleTeamId || !appleKeyId || !applePrivateKey) {
        console.error("Set APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY");
        return errorResponse(
          500,
          "not_configured",
          "Couldn't delete the account",
        );
      }
      try {
        const { data, error } =
          await ctx.supabaseAdmin.auth.admin.getUserById(userId);
        if (error) throw error;
        const appleIds = (data.user.identities ?? [])
          .filter((identity) => identity.provider === "apple")
          .flatMap((identity) => [identity.id, identity.identity_data?.sub]);
        if (appleIds.length > 0) {
          await revokeAppleTokens(code, appleIds);
        }
      } catch (error) {
        if (error instanceof AppleAccountMismatchError) {
          return errorResponse(
            400,
            "apple_account_mismatch",
            "Confirm with the Apple ID you use for Cinebook.",
          );
        }
        // Best effort: Apple being down mustn't keep someone from deleting
        // their account.
        console.error("Couldn't revoke the Apple tokens:", error);
      }
    }

    try {
      // A hard delete, so the cascades run and nothing of theirs is kept.
      const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
      if (error) throw error;
    } catch (error) {
      console.error("Couldn't delete the account:", error);
      return errorResponse(500, "delete_failed", "Couldn't delete the account");
    }

    return Response.json({ deleted: true });
  }),
};

/**
 * Exchanges the authorization code for a refresh token, checks it's for one of
 * the account's Apple IDs, and revokes it. Throws AppleAccountMismatchError
 * when the code is for another Apple ID.
 */
async function revokeAppleTokens(
  code: string,
  appleIds: readonly unknown[],
): Promise<void> {
  const clientSecret = await appleClientSecret();

  const tokenResponse = await fetch(`${APPLE_URL}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: APPLE_CLIENT_ID,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!tokenResponse.ok) {
    throw new Error(
      `Apple token: ${tokenResponse.status} ${await tokenResponse.text()}`,
    );
  }
  const tokens = (await tokenResponse.json()) as {
    refresh_token?: string;
    id_token?: string;
  };
  if (!tokens.refresh_token || !tokens.id_token) {
    throw new Error("Apple sent no refresh token or ID token");
  }

  // Straight from Apple over TLS, so there's nothing to verify it against.
  const { sub } = decodeJwt(tokens.id_token);
  if (!sub || !appleIds.includes(sub)) {
    throw new AppleAccountMismatchError();
  }

  const revokeResponse = await fetch(`${APPLE_URL}/auth/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: APPLE_CLIENT_ID,
      client_secret: clientSecret,
      token: tokens.refresh_token,
      token_type_hint: "refresh_token",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!revokeResponse.ok) {
    throw new Error(
      `Apple revoke: ${revokeResponse.status} ${await revokeResponse.text()}`,
    );
  }
}

/**
 * The client secret Apple's REST API takes: a short-lived JWT signed with the
 * Sign in with Apple key.
 */
async function appleClientSecret(): Promise<string> {
  // Secrets set on one line may carry "\n" in place of newlines.
  const pem = applePrivateKey!.replaceAll("\\n", "\n");
  const key = await importPKCS8(pem, "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: appleKeyId })
    .setIssuer(appleTeamId!)
    .setSubject(APPLE_CLIENT_ID)
    .setAudience(APPLE_URL)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
}
