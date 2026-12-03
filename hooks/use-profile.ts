import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/hooks/use-session";
import {
  getLoggedMovieCount,
  getMyProfile,
  type Profile,
  updateProfile,
} from "@/lib/profile";

// Signing out clears the query cache, so the keys need no user id.
const profileKey = ["profile"];
// Under "logs", so logging a movie (which invalidates every logs query)
// updates it.
const loggedMovieCountKey = ["logs", "movie-count"];

/** The signed-in user's profile. */
export function useMyProfile() {
  const { session } = useSession();

  return useQuery({
    queryKey: profileKey,
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return getMyProfile(session.user.id, signal);
    },
  });
}

/** How many different movies the signed-in user has logged. */
export function useLoggedMovieCount() {
  const { session } = useSession();

  return useQuery({
    queryKey: loggedMovieCountKey,
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return getLoggedMovieCount(session.user.id, signal);
    },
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
      queryClient.setQueryData(profileKey, profile);
    },
  });
}
