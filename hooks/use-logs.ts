import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ratingKey } from "@/hooks/use-ratings";
import { useSession } from "@/hooks/use-session";
import { getDiary, hasLogged, logMovie, type NewLog } from "@/lib/logs";

// Signing out clears the query cache, so the keys need no user id.
const logsKey = ["logs"];

/** The diary, most recently watched first. */
export function useDiary() {
  return useQuery({
    queryKey: [...logsKey, "diary"],
    queryFn: ({ signal }) => getDiary(signal),
  });
}

/** Whether the user has logged a movie before. Undefined until it loads. */
export function useHasLogged(movieId: number) {
  return useQuery({
    queryKey: [...logsKey, "has-logged", movieId],
    queryFn: ({ signal }) => hasLogged(movieId, signal),
  });
}

/**
 * Logs a watch of a movie. Once saved, the diary updates, and the log's rating
 * shows everywhere as the user's rating of the movie.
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
    onSuccess: (_data, { rating }) => {
      queryClient.setQueryData(ratingKey(movieId), rating);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: logsKey });
      queryClient.invalidateQueries({ queryKey: ratingKey(movieId) });
    },
  });
}
