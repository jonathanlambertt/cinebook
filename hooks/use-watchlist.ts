import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Alert } from "react-native";

import { useSession } from "@/hooks/use-session";
import type { Movie } from "@/lib/tmdb";
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
} from "@/lib/watchlist";

const watchlistQuery = queryOptions({
  // Signing out clears the query cache, so the key needs no user id.
  queryKey: ["watchlist"],
  queryFn: ({ signal }) => getWatchlist(signal),
});

/** The watchlist's movies, most recently added first. */
export function useWatchlist() {
  return useQuery(watchlistQuery);
}

/** Whether a movie is on the watchlist. Undefined until the watchlist loads. */
export function useIsOnWatchlist(movieId: number): boolean | undefined {
  const { data } = useQuery({
    ...watchlistQuery,
    select: (movies) => movies.some((movie) => movie.id === movieId),
  });
  return data;
}

type ToggleVariables = {
  movie: Movie;
  /** True to add the movie, false to remove it. */
  add: boolean;
};

/**
 * Adds a movie to the watchlist or removes it. The watchlist changes straight
 * away, and goes back if saving fails.
 */
export function useToggleWatchlist() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const { queryKey } = watchlistQuery;

  return useMutation({
    mutationFn: async ({ movie, add }: ToggleVariables) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      if (add) {
        await addToWatchlist(session.user.id, movie.id);
      } else {
        await removeFromWatchlist(session.user.id, movie.id);
      }
    },
    onMutate: async ({ movie, add }) => {
      // So a fetch that started before this change can't overwrite it.
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (movies = []) => {
        const others = movies.filter((other) => other.id !== movie.id);
        if (!add) return others;
        // Only what the watchlist query returns, even when given more.
        const { id, title, posterPath, releaseDate } = movie;
        return [{ id, title, posterPath, releaseDate }, ...others];
      });
      return { previous };
    },
    onError: (_error, { add }, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      Alert.alert(
        add
          ? "Couldn't add to your watchlist"
          : "Couldn't remove from your watchlist",
        "Check your connection and try again.",
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
