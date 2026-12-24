/**
 * Sign in with Apple, on iOS only. One flow both creates accounts and signs in:
 * Supabase makes the account the first time an Apple ID signs in, and links it
 * to an existing account with the same email.
 */

import type { User } from "@supabase/supabase-js";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";

import { identify, track } from "@/lib/analytics";
import { getGuestState } from "@/lib/guest-ratings";
import { isNewAccount } from "@/lib/new-account";
import { peekPendingProfile } from "@/lib/pending-profile";
import { DISPLAY_NAME_MAX_LENGTH } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

/**
 * Shows Apple's sign-in sheet, then signs in to Supabase with its identity
 * token. Resolves to the signed-in user's id, or null if they cancelled.
 *
 * Signing in changes the session, so the root layout's guards move on by
 * themselves: don't navigate afterwards.
 */
export async function signInWithApple(): Promise<string | null> {
  // Apple puts the nonce's hash in the identity token, and Supabase checks it
  // against the raw one, so a stolen token can't be replayed.
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    rawNonce,
  );

  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (error) {
    if (isCancellation(error)) return null;
    throw error;
  }

  if (!credential.identityToken) {
    throw new Error("Apple didn't send an identity token. Try again.");
  }

  // Before signing in, which starts moving them to the account.
  const guest = getGuestState();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error) throw error;

  identify(data.user.id);
  if (isNewAccount(data.user)) {
    track("Signed Up", {
      method: "apple",
      invited: peekPendingProfile() !== null,
      from_guest: guest.started || guest.ratings.length > 0,
      guest_rating_count: guest.ratings.length,
    });
  } else {
    track("Signed In", { method: "apple" });
  }

  const name = fullNameOf(credential.fullName);
  if (name !== null) {
    await saveNameIfMissing(data.user.id, name);
  }
  return data.user.id;
}

/**
 * Whether this account signs in with Apple, so deleting it should disconnect
 * Cinebook from their Apple ID.
 */
export function usesAppleSignIn(user: User): boolean {
  return (user.identities ?? []).some(
    (identity) => identity.provider === "apple",
  );
}

/**
 * Before deleting an account: has the person confirm with Apple once more and
 * resolves to the fresh authorization code, which the `delete-account`
 * function uses to revoke their Apple tokens. Null if they cancelled. iOS
 * only.
 */
export async function confirmWithApple(): Promise<string | null> {
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    // No scopes: only the code is needed.
    credential = await AppleAuthentication.signInAsync();
  } catch (error) {
    if (isCancellation(error)) return null;
    throw error;
  }
  if (!credential.authorizationCode) {
    throw new Error("Apple didn't send an authorization code. Try again.");
  }
  return credential.authorizationCode;
}

/** Whether the person closed Apple's sheet without signing in. */
function isCancellation(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "ERR_REQUEST_CANCELED"
  );
}

/** "Given Family", or null when Apple sent no name. */
function fullNameOf(
  fullName: AppleAuthentication.AppleAuthenticationFullName | null,
): string | null {
  const name = [fullName?.givenName, fullName?.familyName]
    .filter((part) => part != null && part.trim().length > 0)
    .join(" ")
    .trim()
    .slice(0, DISPLAY_NAME_MAX_LENGTH);
  return name.length > 0 ? name : null;
}

/**
 * Apple sends the name only on an Apple ID's first sign-in, after the database
 * has already made the profile (with no name, since the identity token has
 * none). So save it here, but only into an empty name: an Apple ID whose email
 * matches an existing account signs in to that account, which may have a name
 * of its own.
 *
 * The account works without a name, so a failure here is only logged.
 */
async function saveNameIfMissing(userId: string, name: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name })
    .eq("id", userId)
    .is("display_name", null);
  if (error) {
    console.warn("Couldn't save the name from Apple:", error.message);
  }
}
