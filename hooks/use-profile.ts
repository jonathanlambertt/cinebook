import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSession } from "@/hooks/use-session";
import { queryClient } from "@/lib/query-client";
import {
  getLoggedMovieCount,
  getPersonByUsername,
  getProfile,
  getProfilePreview,
  isUsernameAvailable,
  type Profile,
  searchProfiles,
  updateProfile,
  USERNAME_PATTERN,
  UsernameTakenError,
} from "@/lib/profile";

// Signing out clears the query cache, so the keys needn't say who's signed in,
// only whose data they hold.
export const profileKey = (userId: string | undefined) => ["profile", userId];
// Under "logs", so logging a movie (which invalidates every logs query)
// updates it.
const loggedMovieCountKey = (userId: string | undefined) => [
  "logs",
  "movie-count",
  userId,
];

/**
 * Refetches a user's profile, for a change made outside `useUpdateProfile`,
 * e.g. the name Sign in with Apple saves.
 */
export function invalidateProfile(userId: string) {
  return queryClient.invalidateQueries({ queryKey: profileKey(userId) });
}

/** A user's profile: the signed-in user's when given no id. */
export function useProfile(userId?: string) {
  const { session } = useSession();
  const id = userId ?? session?.user.id;

  return useQuery({
    queryKey: profileKey(id),
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (id === undefined) throw new Error("Not signed in");
      return getProfile(id, signal);
    },
  });
}

/** The signed-in user's profile. */
export function useMyProfile() {
  return useProfile();
}

/**
 * How many different movies a user has logged: the signed-in user when given
 * no id.
 */
export function useLoggedMovieCount(userId?: string) {
  const { session } = useSession();
  const id = userId ?? session?.user.id;

  return useQuery({
    queryKey: loggedMovieCountKey(id),
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (id === undefined) throw new Error("Not signed in");
      return getLoggedMovieCount(id, signal);
    },
  });
}

/**
 * Whoever has a username (null when no one does), for profile links. Signed in
 * only. Off when `enabled` is false.
 */
export function usePersonByUsername(username: string, enabled = true) {
  return useQuery({
    queryKey: ["profile-by-username", username],
    queryFn: ({ signal }) => getPersonByUsername(username, signal),
    enabled,
  });
}

/**
 * The name behind a username (null when no one has it), for profile links
 * opened signed out. Off when `enabled` is false.
 */
export function useProfilePreview(username: string, enabled = true) {
  return useQuery({
    queryKey: ["profile-preview", username],
    queryFn: ({ signal }) => getProfilePreview(username, signal),
    enabled,
  });
}

/**
 * What's known about a username being typed. "unknown" when there's nothing to
 * check (none, not a valid one, or the one they have), or the check failed.
 */
export type UsernameAvailability =
  | "unknown"
  | "checking"
  | "available"
  | "taken";

// How long typing a username has to pause before checking it.
const USERNAME_CHECK_DELAY_MS = 400;

const usernameAvailabilityKey = ["username-availability"];

/**
 * Whether the username being typed is free. Checks once typing pauses, and
 * never answers for an earlier spelling. `saved` is the one they already have.
 */
export function useUsernameAvailability(
  username: string | null,
  saved: string | null,
): UsernameAvailability {
  const candidate =
    username !== null && username !== saved && USERNAME_PATTERN.test(username)
      ? username
      : null;
  const settled = useDebouncedValue(candidate, USERNAME_CHECK_DELAY_MS, null);
  const check = useQuery({
    queryKey: [...usernameAvailabilityKey, settled],
    queryFn: ({ signal }) => isUsernameAvailable(settled ?? "", signal),
    enabled: settled !== null,
  });

  if (candidate === null) return "unknown";
  if (candidate !== settled) return "checking";
  if (check.data !== undefined) return check.data ? "available" : "taken";
  return check.isError ? "unknown" : "checking";
}

/**
 * People matching a search, best matches first. Searches only when the search
 * isn't empty, and keeps the last results while the next ones load.
 */
export function useProfileSearch(search: string) {
  return useQuery({
    queryKey: ["profile-search", search],
    queryFn: ({ signal }) => searchProfiles(search, signal),
    enabled: search.length > 0,
    placeholderData: keepPreviousData,
  });
}

/**
 * Saves the user's name, username and bio. Fails with UsernameTakenError when
 * someone else has the username.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { session } = useSession();

  return useMutation({
    mutationFn: async (profile: Profile) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      await updateProfile(session.user.id, profile);
    },
    onSuccess: (_data, profile) => {
      queryClient.setQueryData(profileKey(session?.user.id), profile);
      // Lists of people show names too.
      queryClient.invalidateQueries({ queryKey: ["follows"] });
      queryClient.invalidateQueries({ queryKey: ["profile-search"] });
    },
    onError: (error) => {
      // Someone took it after the check said it was free.
      if (error instanceof UsernameTakenError) {
        queryClient.invalidateQueries({ queryKey: usernameAvailabilityKey });
      }
    },
  });
}
