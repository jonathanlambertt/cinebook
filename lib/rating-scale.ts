import { type ColorSchemeName, ratingRamp } from "@/constants/theme";

/** Ratings are whole numbers from 1 to 10. */
export const MIN_RATING = 1;
export const MAX_RATING = 10;

/** Keeps a number within the ratings, rounded to a whole one. */
export function clampRating(value: number): number {
  return Math.min(MAX_RATING, Math.max(MIN_RATING, Math.round(value)));
}

/** e.g. "8/10". */
export function formatRating(rating: number): string {
  return `${rating}/${MAX_RATING}`;
}

/** A word for each rating, shown beside it. */
export const RATING_WORDS: Readonly<Record<number, string>> = {
  1: "Awful",
  2: "Bad",
  3: "Weak",
  4: "Meh",
  5: "Okay",
  6: "Decent",
  7: "Good",
  8: "Great",
  9: "Superb",
  10: "Masterpiece",
};

/**
 * A rating's color on the theme's rating ramp, as "rgb(r, g, b)". Ratings
 * between two of the ramp's stops blend their colors.
 */
export function ratingColor(rating: number, scheme: ColorSchemeName): string {
  const stops = ratingRamp[scheme];
  const value = Math.min(MAX_RATING, Math.max(MIN_RATING, rating));

  let lower = stops[0];
  let upper = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (value >= stops[i][0] && value <= stops[i + 1][0]) {
      lower = stops[i];
      upper = stops[i + 1];
      break;
    }
  }

  const t =
    lower[0] === upper[0] ? 0 : (value - lower[0]) / (upper[0] - lower[0]);
  const [r, g, b] = lower[1].map((channel, i) =>
    Math.round(channel + (upper[1][i] - channel) * t),
  );
  return `rgb(${r}, ${g}, ${b})`;
}
