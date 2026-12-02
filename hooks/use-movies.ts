import {
  type InfiniteData,
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";

import {
  getMovieDetails,
  getTrendingMovies,
  type Movie,
  type MoviePage,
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

/** This week's most popular movies. */
export function useTrendingMovies() {
  return useQuery({
    queryKey: ["tmdb", "trending"],
    queryFn: ({ signal }) => getTrendingMovies(signal),
    // TMDB updates its trending list about once a day.
    staleTime: 60 * MINUTE,
  });
}
