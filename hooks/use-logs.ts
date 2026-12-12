import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ratingKey } from "@/hooks/use-ratings";
import { useSession } from "@/hooks/use-session";
import { watchlistKey } from "@/hooks/use-watchlist";
import { track } from "@/lib/analytics";
import { getDiary, hasLogged, logMovie, type NewLog } from "@/lib/logs";

// Signing out clears the query cache, so the keys for your own logs need no
// user id. Keys for anyone's include theirs.
const logsKey = ["logs"];

/** Someone's diary, yours or anyone's, most recently watched first. */
export function useDiary(userId: string) {
  return useQuery({
    queryKey: [...logsKey, "diary", userId],
    queryFn: ({ signal }) => getDiary(userId, signal),
  });
}

/** Whether the signed-in user has logged a movie. Undefined until it loads. */
export function useHasLogged(movieId: number) {
  const { session } = useSession();

  return useQuery({
    queryKey: [...logsKey, "has-logged", movieId],
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return hasLogged(session.user.id, movieId, signal);
    },
  });
}

/**
 * Logs a watch of a movie. Once saved, the diary updates, the log's rating
 * shows everywhere as the user's rating of the movie, and the movie leaves the
 * user's watchlist.
 */
export function useLogMovie(movieId: number) {
  const queryClient = useQueryClient();
  const { session } = useSession();

  return useMutation({
    mutationFn: async (log: Omit<NewLog, "movieId">) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      await logMovie({ ...log, movieId });
    },
    onSuccess: (_data, { rating, isRewatch, review }) => {
      // A log with no rating leaves the user's rating as it was.
      if (rating !== null) queryClient.setQueryData(ratingKey(movieId), rating);
      track("Movie Logged", {
        movie_id: movieId,
        rating,
        is_rewatch: isRewatch,
        has_review: review !== null,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: logsKey });
      queryClient.invalidateQueries({ queryKey: ratingKey(movieId) });
      // log_movie takes the movie off the watchlist.
      queryClient.invalidateQueries({ queryKey: watchlistKey });
    },
  });
}
