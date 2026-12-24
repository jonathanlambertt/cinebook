/**
 * Ratings, in the `ratings` table: each user's current rating of each movie
 * they've rated. Everyone signed in can read everyone's ratings, so every query
 * here filters by user.
 */

import { supabase } from "@/lib/supabase";
import { cacheMovie } from "@/lib/tmdb";

/** The user's rating of a movie, from 1 to 10. Null when they haven't rated it. */
export async function getMyRating(
  userId: string,
  movieId: number,
  signal: AbortSignal,
): Promise<number | null> {
  const { data, error } = await supabase
    .from("ratings")
    .select("rating")
    .eq("user_id", userId)
    .eq("film_id", movieId)
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  return data?.rating ?? null;
}

/** Rates a movie, replacing the user's earlier rating of it, if any. */
export async function rateMovie(
  userId: string,
  movieId: number,
  rating: number,
): Promise<void> {
  // A ratings row points at the movie's films row, which only the edge
  // function can write.
  await cacheMovie(movieId);

  // The database sets updated_at, so ratings are timed by its clock.
  const { error } = await supabase
    .from("ratings")
    .upsert(
      { user_id: userId, film_id: movieId, rating },
      { onConflict: "user_id,film_id" },
    );
  if (error) throw error;
}

/**
 * Rates a movie only if the user hasn't yet, for ratings made before signing
 * in. Whether it was added: false means they already had one, which stays.
 */
export async function addRatingIfMissing(
  userId: string,
  movieId: number,
  rating: number,
): Promise<boolean> {
  await cacheMovie(movieId);

  // Only rows it adds come back.
  const { data, error } = await supabase
    .from("ratings")
    .upsert(
      { user_id: userId, film_id: movieId, rating },
      { onConflict: "user_id,film_id", ignoreDuplicates: true },
    )
    .select("film_id");
  if (error) throw error;
  return data.length > 0;
}

/** Removes the user's rating of a movie, if they've rated it. */
export async function removeRating(
  userId: string,
  movieId: number,
): Promise<void> {
  const { error } = await supabase
    .from("ratings")
    .delete()
    .eq("user_id", userId)
    .eq("film_id", movieId);
  if (error) throw error;
}
