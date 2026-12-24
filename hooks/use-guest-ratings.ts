import { useSyncExternalStore } from "react";

import {
  getGuestState,
  type GuestState,
  subscribeToGuestState,
} from "@/lib/guest-ratings";

/** The ratings made on this phone without an account, and how far they've got. */
export function useGuestRatings(): GuestState {
  return useSyncExternalStore(subscribeToGuestState, getGuestState);
}

/** A guest's rating of a movie, or null when they haven't rated it. */
export function useGuestRating(movieId: number): number | null {
  const { ratings } = useGuestRatings();
  return ratings.find((rated) => rated.movieId === movieId)?.rating ?? null;
}
