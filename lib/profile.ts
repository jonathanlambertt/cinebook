/**
 * Profiles, in the `profiles` table: one row per account, made at sign-up.
 * Everyone signed in can read everyone's, and people can change only their own
 * name, username and bio.
 */

import { supabase } from "@/lib/supabase";

export type Profile = {
  /** Lowercase, matching USERNAME_PATTERN. Null until they choose one. */
  username: string | null;
  displayName: string | null;
  bio: string | null;
};

/** Enough of someone to list them: who they are and how to open their profile. */
export type PersonSummary = {
  id: string;
  username: string | null;
  displayName: string | null;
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

/** What to call someone with neither a name nor a username. */
export const NAMELESS_PERSON = "Cinebook member";

/** What to call someone: their name, else their @username. */
export function nameOf(
  person: Pick<Profile, "displayName" | "username">,
  fallback = NAMELESS_PERSON,
): string {
  if (person.displayName !== null) return person.displayName;
  if (person.username !== null) return `@${person.username}`;
  return fallback;
}

/** Thrown when saving a username someone else already has. */
export class UsernameTakenError extends Error {
  constructor() {
    super("That username is taken");
    this.name = "UsernameTakenError";
  }
}

/** A user's profile. */
export async function getProfile(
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

/** How many different movies a user has logged. */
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

/**
 * Up to 30 people whose username starts with the search or whose name contains
 * it, best matches first, leaving out the signed-in user. A leading @ is
 * ignored.
 */
export async function searchProfiles(
  search: string,
  signal: AbortSignal,
): Promise<PersonSummary[]> {
  const { data, error } = await supabase
    .rpc("search_profiles", { search })
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ id, username, display_name }) => ({
    id,
    username,
    displayName: display_name,
  }));
}
