import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/hooks/use-session";
import { invalidateTaste } from "@/hooks/use-taste";
import { track } from "@/lib/analytics";
import { getMyRating, rateMovie, removeRating } from "@/lib/ratings";

// Signing out clears the query cache, so the key needs no user id.
export const ratingKey = (movieId: number) => ["ratings", movieId];

/**
 * The user's rating of a movie, from 1 to 10. `data` is null when they haven't
 * rated it, and undefined until it loads.
 */
export function useMyRating(movieId: number) {
  const { session } = useSession();

  return useQuery({
    queryKey: ratingKey(movieId),
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return getMyRating(session.user.id, movieId, signal);
    },
  });
}

/**
 * Rates a movie, or removes the rating when given null. The saved rating shows
 * everywhere once the change succeeds.
 */
export function useSetRating(movieId: number) {
  const queryClient = useQueryClient();
  const { session } = useSession();

  return useMutation({
    mutationFn: async (rating: number | null) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      if (rating === null) {
        await removeRating(session.user.id, movieId);
      } else {
        await rateMovie(session.user.id, movieId, rating);
      }
    },
    onSuccess: (_data, rating) => {
      queryClient.setQueryData(ratingKey(movieId), rating);
      if (rating !== null) {
        track("Movie Rated", { movie_id: movieId, rating });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ratingKey(movieId) });
      invalidateTaste(queryClient);
    },
  });
}
