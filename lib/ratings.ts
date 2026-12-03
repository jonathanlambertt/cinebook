/**
 * The signed-in user's ratings, in the `ratings` table: one current rating per
 * movie. Row level security limits reads to their own rows, but queries here
 * filter by user anyway, so they stay right if ratings become public.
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

  const { error } = await supabase.from("ratings").upsert(
    {
      user_id: userId,
      film_id: movieId,
      rating,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,film_id" },
  );
  if (error) throw error;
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
