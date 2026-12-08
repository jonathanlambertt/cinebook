/**
 * Onboarding, the steps after sign-up (app/onboarding): whether someone has
 * finished it (`profiles.onboarded_at`, set for accounts made before it
 * existed), and recording who invited them.
 */

import { supabase } from "@/lib/supabase";

/** Whether a user has finished or skipped onboarding. */
export async function getOnboarded(
  userId: string,
  signal: AbortSignal,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", userId)
    .abortSignal(signal)
    .single();

  if (error) throw error;
  return data.onboarded_at !== null;
}

/** Marks the signed-in user's onboarding done, so it isn't shown again. */
export async function finishOnboarding(): Promise<void> {
  const { error } = await supabase.rpc("finish_onboarding");
  if (error) throw error;
}

/**
 * Records that whoever has this username invited the signed-in user, from
 * their profile link. The database ignores it unless the account is new and
 * still onboarding, and records only the first.
 */
export async function recordInvite(inviterUsername: string): Promise<void> {
  const { error } = await supabase.rpc("record_invite", {
    inviter_username: inviterUsername,
  });
  if (error) throw error;
}
