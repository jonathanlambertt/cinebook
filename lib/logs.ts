/**
 * Diaries, in the `logs` table: one row per time someone watched a movie.
 * Everyone signed in can read everyone's logs and reviews, except between
 * people where one has blocked the other, so every query for someone's diary
 * filters by user.
 */

import type { PersonSummary } from "@/lib/profile";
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
  /** What they wrote about it, or null. */
  review: string | null;
  movie: Movie;
};

/** One watch of a movie, and whose it is. */
export type LogEntry = DiaryEntry & { owner: PersonSummary };

/** Everything about a log that can be chosen, when logging or later. */
export type LogDetails = {
  /** As YYYY-MM-DD. */
  watchedOn: string;
  /** From 1 to 10, or null for none. A rating also becomes the user's rating of the movie. */
  rating: number | null;
  isRewatch: boolean;
  /** Null for none. */
  review: string | null;
};

export type NewLog = LogDetails & { movieId: number };

/**
 * Thrown for a log the signed-in user can't see: it was deleted, or one of the
 * two has blocked the other. Which one isn't said.
 */
export class LogUnavailableError extends Error {
  constructor() {
    super("This log isn't available");
    this.name = "LogUnavailableError";
  }
}

/** A user's diary, most recently watched first. */
export async function getDiary(
  userId: string,
  signal: AbortSignal,
): Promise<DiaryEntry[]> {
  const { data, error } = await supabase
    .from("logs")
    .select(
      "id, watched_on, rating, is_rewatch, review, films (id, title, poster_path, release_date)",
    )
    .eq("user_id", userId)
    .order("watched_on", { ascending: false })
    // Of the movies watched on one day, the last one logged comes first.
    .order("created_at", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ id, watched_on, rating, is_rewatch, review, films }) => ({
    id,
    watchedOn: watched_on,
    rating,
    isRewatch: is_rewatch,
    review,
    movie: {
      id: films.id,
      title: films.title,
      posterPath: films.poster_path,
      releaseDate: films.release_date,
    },
  }));
}

/**
 * One log, anyone's, and whose it is. Fails with LogUnavailableError when
 * there's none to see.
 */
export async function getLog(
  logId: string,
  signal: AbortSignal,
): Promise<LogEntry> {
  const { data, error } = await supabase
    .from("logs")
    .select(
      "id, watched_on, rating, is_rewatch, review, films (id, title, poster_path, release_date), profiles (id, username, display_name)",
    )
    .eq("id", logId)
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  if (data === null) throw new LogUnavailableError();
  return {
    id: data.id,
    watchedOn: data.watched_on,
    rating: data.rating,
    isRewatch: data.is_rewatch,
    review: data.review,
    movie: {
      id: data.films.id,
      title: data.films.title,
      posterPath: data.films.poster_path,
      releaseDate: data.films.release_date,
    },
    owner: {
      id: data.profiles.id,
      username: data.profiles.username,
      displayName: data.profiles.display_name,
    },
  };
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

/**
 * Replaces everything about one of the user's logs except its movie. If their
 * rating of the movie came from a log, it follows a change to this one's
 * rating: the last log saved with a rating decides it. The `update_log`
 * database function does both in one transaction.
 */
export async function updateLog(
  logId: string,
  details: LogDetails,
): Promise<void> {
  const { error } = await supabase.rpc("update_log", {
    log_id: logId,
    watched_on: details.watchedOn,
    is_rewatch: details.isRewatch,
    // Left out, the function clears them.
    rating: details.rating ?? undefined,
    review: details.review ?? undefined,
  });
  if (error) throw error;
}

/**
 * Deletes one of the user's logs. If their rating of the movie came from it,
 * that goes back to the one from their last other rated log of the movie, or
 * to none. A log that's already gone counts as deleted.
 */
export async function deleteLog(logId: string): Promise<void> {
  const { error } = await supabase.rpc("delete_log", { log_id: logId });
  if (error) throw error;
}
