/**
 * Watchlists, in the `watchlist` table. Everyone signed in can read everyone's
 * watchlist, so every query here filters by user.
 */

import { supabase } from "@/lib/supabase";
import { cacheMovie, type Movie } from "@/lib/tmdb";

/** A user's watchlist, most recently added first. */
export async function getWatchlist(
  userId: string,
  signal: AbortSignal,
): Promise<Movie[]> {
  const { data, error } = await supabase
    .from("watchlist")
    .select("created_at, films (id, title, poster_path, release_date)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .abortSignal(signal);

  if (error) throw error;
  return data.map(({ films }) => ({
    id: films.id,
    title: films.title,
    posterPath: films.poster_path,
    releaseDate: films.release_date,
  }));
}

/** Adds a movie to a user's watchlist. Adding one that's already there is fine. */
export async function addToWatchlist(
  userId: string,
  movieId: number,
): Promise<void> {
  // A watchlist row points at the movie's films row, which only the edge
  // function can write.
  await cacheMovie(movieId);

  const { error } = await supabase
    .from("watchlist")
    .upsert(
      { user_id: userId, film_id: movieId },
      { ignoreDuplicates: true },
    );
  if (error) throw error;
}

/** Removes a movie from a user's watchlist, if it's there. */
export async function removeFromWatchlist(
  userId: string,
  movieId: number,
): Promise<void> {
  const { error } = await supabase
    .from("watchlist")
    .delete()
    .eq("user_id", userId)
    .eq("film_id", movieId);
  if (error) throw error;
}
