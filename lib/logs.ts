/**
 * Diaries, in the `logs` table: one row per time someone watched a movie.
 * Everyone signed in can read everyone's logs, so every query here filters by
 * user.
 */

import { supabase } from "@/lib/supabase";
import { cacheMovie, type Movie } from "@/lib/tmdb";

/** One watch of a movie in the diary. */
export type DiaryEntry = {
  id: string;
  /** The day it was watched, as YYYY-MM-DD. */
  watchedOn: string;
  /** From 1 to 10. Null when the log has none. */
  rating: number | null;
  /** Watched before, according to the user. */
  isRewatch: boolean;
  movie: Movie;
};

export type NewLog = {
  movieId: number;
  /** As YYYY-MM-DD. */
  watchedOn: string;
  /** From 1 to 10, or null for none. A rating also becomes the user's rating of the movie. */
  rating: number | null;
  isRewatch: boolean;
  /** Null for none. */
  review: string | null;
};

/** A user's diary, most recently watched first. */
export async function getDiary(
  userId: string,
  signal: AbortSignal,
): Promise<DiaryEntry[]> {
  const { data, error } = await supabase
    .from("logs")
    .select(
      "id, watched_on, rating, is_rewatch, films (id, title, poster_path, release_date)",
    )
    .eq("user_id", userId)
    .order("watched_on", { ascending: false })
    // Of the movies watched on one day, the last one logged comes first.
    .order("created_at", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ id, watched_on, rating, is_rewatch, films }) => ({
    id,
    watchedOn: watched_on,
    rating,
    isRewatch: is_rewatch,
    movie: {
      id: films.id,
      title: films.title,
      posterPath: films.poster_path,
      releaseDate: films.release_date,
    },
  }));
}

/** Whether a user has logged a movie before. */
export async function hasLogged(
  userId: string,
  movieId: number,
  signal: AbortSignal,
): Promise<boolean> {
  const { count, error } = await supabase
    .from("logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("film_id", movieId)
    .abortSignal(signal);

  if (error) throw error;
  return (count ?? 0) > 0;
}

/**
 * Adds a watch of a movie to the diary, takes the movie off the user's
 * watchlist, and, when it has a rating, makes that the user's rating of the
 * movie. The `log_movie` database function does all of it in one transaction,
 * so none of it is saved without the rest. A log with no rating leaves the
 * user's rating of the movie as it was.
 */
export async function logMovie(log: NewLog): Promise<void> {
  // A log points at the movie's films row, which only the edge function can
  // write.
  await cacheMovie(log.movieId);

  const { error } = await supabase.rpc("log_movie", {
    film_id: log.movieId,
    watched_on: log.watchedOn,
    is_rewatch: log.isRewatch,
    // Left out, the function saves no rating and no review.
    rating: log.rating ?? undefined,
    review: log.review ?? undefined,
  });
  if (error) throw error;
}
