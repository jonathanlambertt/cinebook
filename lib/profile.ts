/**
 * The signed-in user's profile, in the `profiles` table: one row per account,
 * made at sign-up. Row level security limits it to their own row, and they can
 * change only their name, username and bio.
 */

import { supabase } from "@/lib/supabase";

export type Profile = {
  /** Lowercase, matching USERNAME_PATTERN. Null until they choose one. */
  username: string | null;
  displayName: string | null;
  bio: string | null;
};

/**
 * 3 to 20 lowercase letters, numbers or underscores. The database checks the
 * same, so keep the two in step.
 */
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
export const USERNAME_MAX_LENGTH = 20;
/** The database's limits on a display name and a bio. */
export const DISPLAY_NAME_MAX_LENGTH = 50;
export const BIO_MAX_LENGTH = 240;

/** Thrown when saving a username someone else already has. */
export class UsernameTakenError extends Error {
  constructor() {
    super("That username is taken");
    this.name = "UsernameTakenError";
  }
}

/** The user's profile. */
export async function getMyProfile(
  userId: string,
  signal: AbortSignal,
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, display_name, bio")
    .eq("id", userId)
    .abortSignal(signal)
    .single();

  if (error) throw error;
  return {
    username: data.username,
    displayName: data.display_name,
    bio: data.bio,
  };
}

/** Replaces the user's name, username and bio. Null clears one. */
export async function updateProfile(
  userId: string,
  profile: Profile,
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({
      username: profile.username,
      display_name: profile.displayName,
      bio: profile.bio,
    })
    .eq("id", userId);

  // unique_violation: the only unique column they can change is the username.
  if (error?.code === "23505") throw new UsernameTakenError();
  if (error) throw error;
}

/** How many different movies the user has logged. */
export async function getLoggedMovieCount(
  userId: string,
  signal: AbortSignal,
): Promise<number> {
  const { data, error } = await supabase
    .rpc("logged_movie_count", { profile_id: userId })
    .abortSignal(signal);

  if (error) throw error;
  return data;
}
