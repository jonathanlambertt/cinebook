import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";

import { tasteQuery, useTaste } from "@/hooks/use-taste";
import { getGuestState, guestRatingsRead } from "@/lib/guest-ratings";
import { queryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";
import { guestTaste, type TasteSeed } from "@/lib/taste";
import { getRecommendedMovies, type Movie } from "@/lib/tmdb";

const DAY = 24 * 60 * 60 * 1000;

/** What TMDB recommends to people who liked a movie. */
const recommendedMoviesQuery = (movieId: number) =>
  queryOptions({
    queryKey: ["tmdb", "recommendations", movieId],
    queryFn: ({ signal }) => getRecommendedMovies(movieId, signal),
    staleTime: DAY,
    gcTime: DAY,
  });

/**
 * Every movie recommended for any of the seeds, best first. Each one scores
 * its seeds' weights, less the further down TMDB's list it is, so a movie
 * that several of them lead to beats one near the top of a single list.
 */
function rank(lists: { weight: number; movies: Movie[] }[]): Movie[] {
  const scored = new Map<number, { movie: Movie; score: number }>();
  for (const { weight, movies } of lists) {
    movies.forEach((movie, index) => {
      const score = weight * (1 - index / movies.length);
      const seen = scored.get(movie.id);
      if (seen) seen.score += score;
      else scored.set(movie.id, { movie, score });
    });
  }
  return [...scored.values()]
    .sort((a, b) => b.score - a.score)
    .map(({ movie }) => movie);
}

function picksQuery(seeds: TasteSeed[]) {
  return queryOptions({
    queryKey: ["picks", seeds],
    queryFn: async () => {
      const results = await Promise.allSettled(
        seeds.map(async ({ movieId, weight }) => ({
          weight,
          movies: await queryClient.fetchQuery(recommendedMoviesQuery(movieId)),
        })),
      );
      const lists = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      // A few missing lists still make good picks, but none can't.
      if (lists.length === 0 && results[0]?.status === "rejected") {
        throw results[0].reason;
      }
      return rank(lists);
    },
    enabled: seeds.length > 0,
    staleTime: DAY,
  });
}

/**
 * Movies the person might like, best first, from what they've rated, logged
 * and saved. Leaves out all of those, and `excludedIds`. Empty when there's
 * nothing to go on yet, or it couldn't load. After a change, the last picks
 * stay until the new ones have loaded.
 */
export function useRecommendations(excludedIds: number[]): {
  picks: Movie[];
  /** Loading for the first time, so there may be picks soon. */
  loading: boolean;
} {
  const taste = useTaste();
  const seeds = taste?.seeds ?? [];
  const { data, isPending } = useQuery({
    ...picksQuery(seeds),
    placeholderData: keepPreviousData,
  });

  if (taste === undefined) return { picks: [], loading: true };
  if (taste === null || seeds.length === 0) {
    return { picks: [], loading: false };
  }
  const excluded = new Set([...taste.knownIds, ...excludedIds]);
  return {
    picks: (data ?? []).filter(
      (movie) => movie.posterPath !== null && !excluded.has(movie.id),
    ),
    loading: isPending,
  };
}

/** Loads the picks at launch, so Search opens with them. Can reject. */
export async function prefetchRecommendations(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  let seeds: TasteSeed[];
  if (data.session) {
    const taste = await queryClient.fetchQuery(
      tasteQuery(data.session.user.id),
    );
    seeds = taste.seeds;
  } else {
    await guestRatingsRead;
    seeds = guestTaste(getGuestState().ratings).seeds;
  }
  if (seeds.length > 0) await queryClient.fetchQuery(picksQuery(seeds));
}
