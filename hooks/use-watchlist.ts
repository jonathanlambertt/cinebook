import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Alert } from "react-native";

import { useSession } from "@/hooks/use-session";
import { invalidateTaste } from "@/hooks/use-taste";
import { track } from "@/lib/analytics";
import type { Movie } from "@/lib/tmdb";
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
} from "@/lib/watchlist";

/** The start of every watchlist's query key, to refresh them all. */
export const watchlistKey = ["watchlist"];

/**
 * A user's watchlist. Undefined is the signed-in user: only signed-in screens
 * use these, so there always is one.
 */
function watchlistQuery(userId: string | undefined) {
  return queryOptions({
    queryKey: [...watchlistKey, userId],
    queryFn: ({ signal }) => {
      if (userId === undefined) throw new Error("Not signed in");
      return getWatchlist(userId, signal);
    },
  });
}

/**
 * A user's watchlist, most recently added first: the signed-in user's when
 * given no id.
 */
export function useWatchlist(userId?: string) {
  const { session } = useSession();
  return useQuery(watchlistQuery(userId ?? session?.user.id));
}

/**
 * Whether a movie is on the signed-in user's watchlist. Undefined until the
 * watchlist loads.
 */
export function useIsOnWatchlist(movieId: number): boolean | undefined {
  const { session } = useSession();
  const { data } = useQuery({
    ...watchlistQuery(session?.user.id),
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
 * Adds a movie to the signed-in user's watchlist or removes it. The watchlist
 * changes straight away, and goes back if saving fails.
 */
export function useToggleWatchlist() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const { queryKey } = watchlistQuery(session?.user.id);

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
    onSuccess: (_data, { movie, add }) => {
      if (add) {
        track("Movie Added to Watchlist", { movie_id: movie.id });
      }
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
      invalidateTaste(queryClient);
    },
  });
}
