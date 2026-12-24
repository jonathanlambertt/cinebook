/**
 * What someone's own movies say about their taste, for Search's "You might
 * like" (hooks/use-recommendations.ts): the few that count most, and
 * everything they've already rated, logged or saved, so it isn't suggested.
 * Plain arithmetic on purpose: TMDB's terms ban machine learning on its data.
 */

import type { GuestRating } from "@/lib/guest-ratings";
import { supabase } from "@/lib/supabase";

/** A movie to base picks on, and how much it counts. */
export type TasteSeed = { movieId: number; weight: number };

export type Taste = {
  /** What counts most first. Empty when there's nothing to go on yet. */
  seeds: TasteSeed[];
  /** Every movie they've rated, logged or saved. */
  knownIds: number[];
};

/** A rating lower than this says they didn't love it, so it never counts. */
const MIN_LIKED_RATING = 7;
/** Movies they logged without rating, or saved for later, count this much. */
const INTEREST_WEIGHT = 1;
/** How many movies picks are based on: each one is a request to TMDB. */
const MAX_SEEDS = 6;
/** Seeds come from this many of their latest movies, so taste can change. */
const RECENT_MOVIES = 30;
/** The most rows of each kind to read, which is also the API's own limit. */
const MAX_ROWS = 1000;

type Interest = { movieId: number; at: string };
type Rated = Interest & { rating: number };

/** From 2 for a 7 to 5 for a 10. */
const ratingWeight = (rating: number) => rating - 5;

/** All newest first. */
function buildTaste(rated: Rated[], logged: Interest[], saved: Interest[]): Taste {
  const ratedIds = new Set(rated.map(({ movieId }) => movieId));
  const interests = new Map<number, TasteSeed & { at: string }>();
  for (const { movieId, rating, at } of rated) {
    if (rating >= MIN_LIKED_RATING) {
      interests.set(movieId, { movieId, weight: ratingWeight(rating), at });
    }
  }
  for (const { movieId, at } of [...logged, ...saved]) {
    // A rating says more than a log or the watchlist does, even a low one.
    if (!ratedIds.has(movieId) && !interests.has(movieId)) {
      interests.set(movieId, { movieId, weight: INTEREST_WEIGHT, at });
    }
  }

  const seeds = [...interests.values()]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, RECENT_MOVIES)
    // Of two that count the same, the newer stays first.
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MAX_SEEDS)
    .map(({ movieId, weight }) => ({ movieId, weight }));
  const knownIds = new Set(
    [...rated, ...logged, ...saved].map(({ movieId }) => movieId),
  );
  return { seeds, knownIds: [...knownIds] };
}

/** A user's taste, from their ratings, logs and watchlist. */
export async function getTaste(
  userId: string,
  signal: AbortSignal,
): Promise<Taste> {
  const [ratings, logs, watchlist] = await Promise.all([
    supabase
      .from("ratings")
      .select("film_id, rating, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(MAX_ROWS)
      .abortSignal(signal),
    supabase
      .from("logs")
      .select("film_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
      .abortSignal(signal),
    supabase
      .from("watchlist")
      .select("film_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS)
      .abortSignal(signal),
  ]);
  if (ratings.error) throw ratings.error;
  if (logs.error) throw logs.error;
  if (watchlist.error) throw watchlist.error;

  const toInterest = (row: { film_id: number; created_at: string }) => ({
    movieId: row.film_id,
    at: row.created_at,
  });
  return buildTaste(
    ratings.data.map((row) => ({
      movieId: row.film_id,
      rating: row.rating,
      at: row.updated_at,
    })),
    logs.data.map(toInterest),
    watchlist.data.map(toInterest),
  );
}

/** A guest's taste, from the ratings on their phone. */
export function guestTaste(ratings: readonly GuestRating[]): Taste {
  return {
    seeds: ratings
      .filter(({ rating }) => rating >= MIN_LIKED_RATING)
      .map(({ movieId, rating }) => ({ movieId, weight: ratingWeight(rating) })),
    knownIds: ratings.map(({ movieId }) => movieId),
  };
}
