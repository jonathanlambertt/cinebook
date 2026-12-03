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
// Route:
//   POST /delete-account   answers { deleted: true }
//
// lib/account.ts in the app calls it; keep the two in step.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

/** What went wrong, sent as `code` with every error. */
type ErrorCode = "method_not_allowed" | "unauthorized" | "delete_failed";

function errorResponse(status: number, code: ErrorCode, message: string) {
  return Response.json({ error: message, code }, { status });
}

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
