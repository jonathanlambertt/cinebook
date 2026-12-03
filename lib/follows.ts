/**
 * Who follows whom, in the `follows` table: one row per person following
 * another. Everyone signed in can read every row, and people can add or remove
 * only their own follows.
 */

import type { PersonSummary } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

export type FollowCounts = {
  /** How many people follow them. */
  followers: number;
  /** How many people they follow. */
  following: number;
};

/** Follows someone. Following someone already followed is fine. */
export async function follow(userId: string, personId: string): Promise<void> {
  const { error } = await supabase
    .from("follows")
    .upsert(
      { follower_id: userId, followee_id: personId },
      { ignoreDuplicates: true },
    );
  if (error) throw error;
}

/** Stops following someone, if following them. */
export async function unfollow(
  userId: string,
  personId: string,
): Promise<void> {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", userId)
    .eq("followee_id", personId);
  if (error) throw error;
}

/** How many followers someone has, and how many people they follow. */
export async function getFollowCounts(
  personId: string,
  signal: AbortSignal,
): Promise<FollowCounts> {
  const [followers, following] = await Promise.all([
    supabase
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("followee_id", personId)
      .abortSignal(signal),
    supabase
      .from("follows")
      .select("followee_id", { count: "exact", head: true })
      .eq("follower_id", personId)
      .abortSignal(signal),
  ]);

  if (followers.error) throw followers.error;
  if (following.error) throw following.error;
  return {
    followers: followers.count ?? 0,
    following: following.count ?? 0,
  };
}

/** The people following someone, most recent first. */
export async function getFollowers(
  personId: string,
  signal: AbortSignal,
): Promise<PersonSummary[]> {
  const { data, error } = await supabase
    .from("follows")
    // Named by its foreign key, since both of the row's ids are profiles.
    .select("profiles!follows_follower_id_fkey (id, username, display_name)")
    .eq("followee_id", personId)
    .order("created_at", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ profiles }) => ({
    id: profiles.id,
    username: profiles.username,
    displayName: profiles.display_name,
  }));
}

/** The people someone follows, most recently followed first. */
export async function getFollowing(
  personId: string,
  signal: AbortSignal,
): Promise<PersonSummary[]> {
  const { data, error } = await supabase
    .from("follows")
    // Named by its foreign key, since both of the row's ids are profiles.
    .select("profiles!follows_followee_id_fkey (id, username, display_name)")
    .eq("follower_id", personId)
    .order("created_at", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ profiles }) => ({
    id: profiles.id,
    username: profiles.username,
    displayName: profiles.display_name,
  }));
}

/** The ids of everyone a user follows. */
export async function getFollowingIds(
  userId: string,
  signal: AbortSignal,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", userId)
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ followee_id }) => followee_id);
}
