import {
  type InfiniteData,
  keepPreviousData,
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { Image } from "expo-image";

import { posterGrid } from "@/constants/theme";
import { prefetchRecommendations } from "@/hooks/use-recommendations";
import { queryClient } from "@/lib/query-client";
import {
  getMovieDetails,
  getTrendingMovies,
  type Movie,
  type MoviePage,
  posterUrl,
  searchMovies,
} from "@/lib/tmdb";

const MINUTE = 60 * 1000;

/** Every page's movies in one list. A movie can repeat on a later page if
 * TMDB's order shifts between requests, so repeats are dropped. */
function flattenPages(data: InfiniteData<MoviePage>): Movie[] {
  const byId = new Map<number, Movie>();
  for (const movie of data.pages.flatMap((page) => page.movies)) {
    if (!byId.has(movie.id)) byId.set(movie.id, movie);
  }
  return [...byId.values()];
}

/**
 * Movies matching a title, a page at a time. While a new title loads, `data` is
 * still the last title's movies (`isPlaceholderData`). Waits while the title is
 * empty.
 */
export function useMovieSearch(title: string) {
  return useInfiniteQuery({
    queryKey: ["tmdb", "search", title],
    queryFn: ({ pageParam, signal }) => searchMovies(title, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    select: flattenPages,
    enabled: title.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 5 * MINUTE,
  });
}

/**
 * A movie and its details. Search result rows use this too, so the movie screen
 * usually opens with its details already loaded.
 */
export function useMovieDetails(id: number) {
  return useQuery({
    queryKey: ["tmdb", "movie", id],
    queryFn: ({ signal }) => getMovieDetails(id, signal),
    // Details hardly ever change, so fetch each movie's once per session.
    staleTime: Infinity,
    gcTime: 60 * MINUTE,
  });
}

const trendingMoviesQuery = queryOptions({
  queryKey: ["tmdb", "trending"],
  queryFn: ({ signal }) => getTrendingMovies(signal),
  // TMDB updates its trending list about once a day.
  staleTime: 60 * MINUTE,
});

/** This week's most popular movies. */
export function useTrendingMovies() {
  return useQuery(trendingMoviesQuery);
}

/** A random sort key for each movie seen since the app launched. */
const launchOrder = new Map<number, number>();

/**
 * The movies in a random order that stays the same until the app is next
 * launched: tab switches, remounts and refetches keep it, and a movie new to
 * the list takes a random place in it.
 */
export function shuffledForLaunch(movies: Movie[]): Movie[] {
  for (const movie of movies) {
    if (!launchOrder.has(movie.id)) launchOrder.set(movie.id, Math.random());
  }
  return [...movies].sort(
    (a, b) => (launchOrder.get(a.id) ?? 0) - (launchOrder.get(b.id) ?? 0),
  );
}

/** How long launch waits for the popular movies before opening anyway. */
const LAUNCH_PREFETCH_TIMEOUT_MS = 2500;

/** Rows of Search's poster grid that fill about one screen. */
const LAUNCH_POSTER_ROWS = 4;

/**
 * Loads this week's popular movies, the posters that fill the first screen,
 * and which movies the person might like, while the splash screen is up, so
 * Search (or, signed out, the landing screen's poster wall) opens with its
 * posters already there. The rest of the posters keep loading afterwards.
 *
 * Resolves once those have loaded or failed, or once
 * `LAUNCH_PREFETCH_TIMEOUT_MS` has passed, whichever comes first. Never
 * rejects: a failed list stays in the query's error state, and the screens
 * show it (and fetch it again) as usual.
 */
export function prefetchPopularMovies(): Promise<void> {
  const loaded = queryClient
    .fetchQuery(trendingMoviesQuery)
    .then(async (movies) => {
      // The size both the grid and the wall ask for (`Poster size="fill"`).
      // In the order Search shows them, so its first screen is what's loaded.
      const urls = shuffledForLaunch(movies).flatMap((movie) =>
        movie.posterPath === null ? [] : [posterUrl(movie.posterPath, true)],
      );
      const firstScreen = posterGrid.lg.columns * LAUNCH_POSTER_ROWS;
      const later = urls.slice(firstScreen);
      // The same cache policy as `Poster`, so it finds them.
      if (later.length > 0) {
        void Image.prefetch(later, "memory-disk");
      }
      if (urls.length > 0) {
        await Image.prefetch(urls.slice(0, firstScreen), "memory-disk");
      }
    })
    .catch(() => {});
  const timedOut = new Promise<void>((resolve) =>
    setTimeout(resolve, LAUNCH_PREFETCH_TIMEOUT_MS),
  );
  // The "You might like" strips, in the same time. Without them, Search
  // still opens, and loads them itself.
  const recommended = prefetchRecommendations().catch(() => {});
  return Promise.race([
    Promise.all([loaded, recommended]).then(() => {}),
    timedOut,
  ]);
}
