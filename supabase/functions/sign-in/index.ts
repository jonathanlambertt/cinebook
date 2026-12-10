// Signs in with a username and password, on Supabase Edge Functions (Deno).
//
// Supabase Auth signs in only by email, and turning a username into its email
// takes the secret key, so the app sends usernames here. The email never
// leaves the server: this function signs in itself and answers with the
// session, which the app then uses. Email sign-ins don't come here at all.
//
// Nobody is signed in yet, so the app sends only the publishable key, which
// isn't a JWT: config.jsonc turns verify_jwt off, and withSupabase({ auth:
// "publishable" }) rejects anything else with a 401.
//
// Supabase limits sign-ins per IP address. Every username sign-in comes from
// this function's address, so it passes the caller's on as Sb-Forwarded-For,
// which Auth trusts only with a secret key and only once "IP forwarding" is on
// in the dashboard (Authentication → Rate Limits). Turn it on in each project.
//
// Route:
//   POST /sign-in { username, password }
//     answers { access_token, refresh_token }
//     or 400 { code: "invalid_credentials" } for an unknown username, a wrong
//     password or an account with no password (Sign in with Apple only)
//
// signInWithPassword in lib/auth.ts calls it; keep the two in step.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { createClient } from "@supabase/supabase-js";

/** What went wrong, sent as `code` with every error. */
type ErrorCode =
  | "method_not_allowed"
  | "bad_request"
  | "invalid_credentials"
  | "rate_limited"
  | "internal";

function errorResponse(status: number, code: ErrorCode, message: string) {
  return Response.json({ error: message, code }, { status });
}

/** The same as USERNAME_PATTERN in lib/profile.ts. */
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

/** The same words Supabase Auth uses for a wrong email or password. */
const INVALID_CREDENTIALS = "Invalid login credentials";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";

/** The project's default secret key: Sb-Forwarded-For needs one. */
function secretKey(): string | undefined {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const parsed = JSON.parse(keys) as Record<string, string>;
    if (parsed.default) return parsed.default;
  }
  return Deno.env.get("SUPABASE_SECRET_KEY") ?? undefined;
}

/** The caller's IP address, as the platform's proxy saw it. */
function callerIp(req: Request): string | undefined {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    undefined;
}

export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return errorResponse(405, "method_not_allowed", "Only POST is supported");
    }

    let body: { username?: unknown; password?: unknown };
    try {
      body = await req.json();
    } catch {
      return errorResponse(400, "bad_request", "Send JSON");
    }
    if (typeof body.username !== "string" || typeof body.password !== "string") {
      return errorResponse(400, "bad_request", "Send a username and password");
    }

    // As people type it: maybe with an @ in front, maybe in capitals.
    const username = body.username.trim().replace(/^@/, "").toLowerCase();
    const password = body.password;
    if (!USERNAME_PATTERN.test(username) || password.length === 0) {
      return errorResponse(400, "invalid_credentials", INVALID_CREDENTIALS);
    }

    try {
      const { data: profile, error: profileError } = await ctx.supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        return errorResponse(400, "invalid_credentials", INVALID_CREDENTIALS);
      }

      const { data: user, error: userError } = await ctx.supabaseAdmin.auth
        .admin.getUserById(profile.id);
      if (userError) throw userError;
      const email = user.user.email;
      if (!email) {
        return errorResponse(400, "invalid_credentials", INVALID_CREDENTIALS);
      }

      // A client of its own for this one sign-in, so no session is kept here.
      const ip = callerIp(req);
      const auth = createClient(supabaseUrl, secretKey() ?? "", {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: ip ? { "Sb-Forwarded-For": ip } : {} },
      });
      const { data, error } = await auth.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        if (error.status === 429) {
          return errorResponse(
            429,
            "rate_limited",
            "Too many attempts. Wait a few minutes and try again.",
          );
        }
        if (error.status === 400) {
          return errorResponse(400, "invalid_credentials", INVALID_CREDENTIALS);
        }
        throw error;
      }

      return Response.json({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
    } catch (error) {
      console.error("Couldn't sign in:", error);
      return errorResponse(500, "internal", "Couldn't sign in");
    }
  }),
};
