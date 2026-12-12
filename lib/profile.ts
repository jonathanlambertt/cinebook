/**
 * Profiles, in the `profiles` table: one row per account, made at sign-up.
 * Everyone signed in can read everyone's, except between people where one has
 * blocked the other, and people can change only their own name, username and
 * bio.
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

/**
 * Thrown for a profile the signed-in user can't see: the account is gone, or
 * one of the two has blocked the other. Which one isn't said.
 */
export class ProfileUnavailableError extends Error {
  constructor() {
    super("This profile isn't available");
    this.name = "ProfileUnavailableError";
  }
}

/**
 * A user's profile. Fails with ProfileUnavailableError when there's none to
 * see.
 */
export async function getProfile(
  userId: string,
  signal: AbortSignal,
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, display_name, bio")
    .eq("id", userId)
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  if (data === null) throw new ProfileUnavailableError();
  return {
    username: data.username,
    displayName: data.display_name,
    bio: data.bio,
  };
}

/**
 * Whoever has a username, or null when no one does (or it isn't a valid
 * username). For signed-in users, who can read every profile.
 */
export async function getPersonByUsername(
  username: string,
  signal: AbortSignal,
): Promise<PersonSummary | null> {
  if (!USERNAME_PATTERN.test(username)) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  return (
    data && {
      id: data.id,
      username: data.username,
      displayName: data.display_name,
    }
  );
}

/**
 * The name behind a username, or null when no one has it. Works signed out:
 * the `profile_preview` database function is the only thing signed-out users
 * can read, and gives nothing but the name.
 */
export async function getProfilePreview(
  username: string,
  signal: AbortSignal,
): Promise<Pick<Profile, "username" | "displayName"> | null> {
  if (!USERNAME_PATTERN.test(username)) return null;
  const { data, error } = await supabase
    .rpc("profile_preview", { handle: username })
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  return (
    data && { username: data.username, displayName: data.display_name }
  );
}

/**
 * A free username made from someone's name, e.g. "Jon Lambert" → jon_lambert,
 * or jon_lambert42 if that's taken. Null when the name doesn't make one.
 */
export async function suggestUsername(
  name: string,
  signal: AbortSignal,
): Promise<string | null> {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, USERNAME_MAX_LENGTH);
  if (!USERNAME_PATTERN.test(base)) return null;

  // The name itself, then a few with numbers, checked at once.
  const stem = base.slice(0, USERNAME_MAX_LENGTH - 3).replace(/_+$/, "");
  const candidates = [
    base,
    ...Array.from(
      { length: 4 },
      () => `${stem}${Math.floor(10 + Math.random() * 990)}`,
    ),
  ].filter((candidate) => USERNAME_PATTERN.test(candidate));

  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .in("username", candidates)
    .abortSignal(signal);
  if (error) throw error;

  const taken = new Set(data.map((row) => row.username));
  return candidates.find((candidate) => !taken.has(candidate)) ?? null;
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
