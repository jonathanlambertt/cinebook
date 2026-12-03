import { router } from "expo-router";
import Heart from "lucide-react-native/icons/heart";
import { StyleSheet, Text } from "react-native";

import { MovieActionButton } from "@/components/movie-action-button";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
} from "@/constants/theme";
import { useMyRating } from "@/hooks/use-ratings";
import { useTheme } from "@/hooks/use-theme";
import { MAX_RATING, RATING_WORDS, ratingColor } from "@/lib/rating-scale";

type RatingButtonProps = {
  movieId: number;
};

/**
 * Opens the rating scrubber for a movie. Reads "Rate" until you've rated it,
 * then your rating, e.g. "8/10", beside a heart filled in the rating's color.
 * Faded, and can't be pressed, while your rating loads.
 */
export function RatingButton({ movieId }: RatingButtonProps) {
  const { scheme, theme } = useTheme();
  const { data: rating, isError } = useMyRating(movieId);
  // Rating it again replaces a rating that didn't load, so only wait while
  // it's loading.
  const loading = rating === undefined && !isError;
  const rated = rating !== undefined && rating !== null;

  const handlePress = () =>
    router.push({ pathname: "/rate/[id]", params: { id: movieId } });

  return (
    <MovieActionButton
      selected={rated}
      disabled={loading}
      onPress={handlePress}
      accessibilityLabel={
        rated
          ? `Your rating: ${rating} out of ${MAX_RATING}, ${RATING_WORDS[rating]}`
          : "Rate this movie"
      }
      accessibilityHint={rated ? "Changes your rating" : undefined}
    >
      {rated ? (
        <>
          <Heart
            color={ratingColor(rating, scheme)}
            fill={ratingColor(rating, scheme)}
            size={iconSize.md}
          />
          <Text
            numberOfLines={1}
            style={[styles.label, styles.rating, { color: theme.text }]}
          >
            {`${rating}/${MAX_RATING}`}
          </Text>
        </>
      ) : (
        <>
          <Heart color={theme.text} size={iconSize.md} />
          <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>
            Rate
          </Text>
        </>
      )}
    </MovieActionButton>
  );
}

const styles = StyleSheet.create({
  // Shrinks to fit a narrow button, ending in "…", rather than overflowing it.
  label: {
    flexShrink: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
  rating: {
    fontVariant: ["tabular-nums"],
  },
});
