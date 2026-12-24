import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { invalidateTaste } from "@/hooks/use-taste";
import { track } from "@/lib/analytics";
import {
  clearGuestState,
  getGuestState,
  removeGuestRating,
} from "@/lib/guest-ratings";
import { addRatingIfMissing } from "@/lib/ratings";
import { TmdbError } from "@/lib/tmdb";
import { showToast } from "@/lib/toast";

/** The account being saved to, so two saves never run at once for one. */
let savingFor: string | null = null;

/**
 * Moves the ratings made without an account to the one they've signed in to,
 * then says so in a toast. A movie the account has already rated keeps that
 * rating. Each one leaves the phone only once the server has it, so when a
 * save fails the rest stay, and it tries again when the app is next opened or
 * brought back. Does nothing while signed out (`userId` undefined).
 */
export function useSaveGuestRatings(userId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (userId === undefined) return;
    // Signing out and into another account must not finish the first one's.
    let current = true;

    const saveAll = async () => {
      if (savingFor === userId) return;
      const { ratings } = getGuestState();
      if (ratings.length === 0) {
        // Tried the app without rating anything, then signed in.
        if (getGuestState().started) clearGuestState();
        return;
      }

      savingFor = userId;
      let savedCount = 0;
      let alreadyRatedCount = 0;
      try {
        // In turn, so they're dated in the order they were rated.
        for (const { movieId, rating } of ratings) {
          try {
            const added = await addRatingIfMissing(userId, movieId, rating);
            if (!current) return;
            if (added) savedCount += 1;
            else alreadyRatedCount += 1;
          } catch (error) {
            if (!current) return;
            // TMDB no longer has the movie, so it could never be saved.
            if (!(error instanceof TmdbError && error.status === 404 && error.code === "tmdb")) {
              throw error;
            }
          }
          removeGuestRating(movieId);
        }
        clearGuestState();
      } catch (error) {
        console.warn("Couldn't save every guest rating yet:", error);
      } finally {
        if (savingFor === userId) savingFor = null;
      }

      if (savedCount + alreadyRatedCount === 0) return;
      track("Guest Ratings Saved", {
        saved_count: savedCount,
        already_rated_count: alreadyRatedCount,
      });
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
      invalidateTaste(queryClient);
      if (savedCount > 0) {
        showToast(
          savedCount === 1
            ? "Saved your rating"
            : `Saved your ${savedCount} ratings`,
        );
      }
    };

    void saveAll();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void saveAll();
    });
    return () => {
      current = false;
      subscription.remove();
    };
  }, [userId, queryClient]);
}
