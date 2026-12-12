/**
 * The signed-in user's account itself, as opposed to what's in it.
 */

import { FunctionsHttpError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

/** The Apple ID that confirmed a deletion isn't the account's own. */
export class AppleAccountMismatchError extends Error {}

/**
 * Deletes the signed-in user's account for good, with everything in it: their
 * profile, diary, ratings, watchlist and follows. Then signs out on this
 * device, which clears the query cache and returns to the landing screen.
 *
 * Only the `delete-account` edge function can delete a user, since it takes
 * the secret key. For an account that signs in with Apple, pass the code from
 * `confirmWithApple` (lib/apple-auth.ts), which the function uses to
 * disconnect Cinebook from their Apple ID. Throws AppleAccountMismatchError
 * when the code is for another Apple ID, and deletes nothing then.
 */
export async function deleteAccount(
  appleAuthorizationCode?: string,
): Promise<void> {
  const { error } = await supabase.functions.invoke("delete-account", {
    method: "POST",
    body: appleAuthorizationCode
      ? { apple_authorization_code: appleAuthorizationCode }
      : undefined,
  });
  if (error) {
    if (await isAppleAccountMismatch(error)) {
      throw new AppleAccountMismatchError();
    }
    throw error;
  }

  // Only on this device: the session is already gone from the server.
  const { error: signOutError } = await supabase.auth.signOut({
    scope: "local",
  });
  if (signOutError) throw signOutError;
}

async function isAppleAccountMismatch(error: Error): Promise<boolean> {
  if (!(error instanceof FunctionsHttpError)) return false;
  const response: Response = error.context;
  try {
    const body = (await response.json()) as { code?: unknown };
    return body.code === "apple_account_mismatch";
  } catch {
    // Not the function's JSON, e.g. the platform's own error page.
    return false;
  }
}
