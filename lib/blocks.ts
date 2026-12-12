/**
 * Blocking people. A block hides two people from each other both ways
 * (profiles, diaries, watchlists, follows, the Activity feed and search), undoes
 * follows between them and stops new ones. The blocked person isn't told. The
 * `blocks` table is closed to the app, which goes through these database
 * functions instead.
 */

import type { PersonSummary } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

/** Blocks someone. Blocking someone already blocked is fine. */
export async function blockUser(personId: string): Promise<void> {
  const { error } = await supabase.rpc("block_user", { target: personId });
  if (error) throw error;
}

/** Unblocks someone. Follows the block undid stay undone. */
export async function unblockUser(personId: string): Promise<void> {
  const { error } = await supabase.rpc("unblock_user", { target: personId });
  if (error) throw error;
}

/** The people the signed-in user has blocked, most recently blocked first. */
export async function getBlockedProfiles(
  signal: AbortSignal,
): Promise<PersonSummary[]> {
  const { data, error } = await supabase
    .rpc("blocked_profiles")
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ id, username, display_name }) => ({
    id,
    username,
    displayName: display_name,
  }));
}
