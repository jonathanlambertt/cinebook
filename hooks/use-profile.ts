import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useSession } from "@/hooks/use-session";
import { queryClient } from "@/lib/query-client";
import {
  getLoggedMovieCount,
  getPersonByUsername,
  getProfile,
  getProfilePreview,
  type Profile,
  searchProfiles,
  suggestUsername,
  updateProfile,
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
 * A free username made from a name, for onboarding: null when the name
 * doesn't make one. Off while the name is null.
 */
export function useUsernameSuggestion(name: string | null) {
  return useQuery({
    queryKey: ["username-suggestion", name],
    queryFn: ({ signal }) => suggestUsername(name ?? "", signal),
    enabled: name !== null,
    // Random numbers: keep the first suggestion rather than change it.
    staleTime: Infinity,
    // Keeps showing the last name's while the next one loads.
    placeholderData: keepPreviousData,
  });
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
  });
}
