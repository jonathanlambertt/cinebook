import type { User } from "@supabase/supabase-js";

/** How soon after an account is made its first sign-in happens, at most. */
const NEW_ACCOUNT_WINDOW_MS = 60_000;

/**
 * Whether this sign-in just made the account. Apple's one flow both signs up
 * and signs in, and the session alone doesn't say which, so tell them apart by
 * the server's timestamps (not this phone's clock): a new account was created
 * moments before this sign-in. An Apple ID linked to an existing email
 * account, or signing in again, has an older account.
 */
export function isNewAccount(user: User): boolean {
  if (!user.last_sign_in_at) return true;
  const sinceCreated =
    Date.parse(user.last_sign_in_at) - Date.parse(user.created_at);
  return sinceCreated < NEW_ACCOUNT_WINDOW_MS;
}
