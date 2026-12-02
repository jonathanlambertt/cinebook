import { router } from "expo-router";
import Heart from "lucide-react-native/icons/heart";
import { StyleSheet, Text, View } from "react-native";

import { MovieActionButton } from "@/components/movie-action-button";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
  radius,
  spacing,
} from "@/constants/theme";
import { useMyRating } from "@/hooks/use-ratings";
import { useTheme } from "@/hooks/use-theme";
import { MAX_RATING, RATING_WORDS, ratingColor } from "@/lib/rating-scale";

type RatingButtonProps = {
  movieId: number;
};

/**
 * Opens the rating scrubber for a movie. Reads "Rate this movie" until you've
 * rated it, then "Your rating" with the rating in a badge, e.g. "8/10", and
 * the heart filled in the rating's color. Faded, and can't be pressed, while
 * your rating loads.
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
          <Text style={[styles.label, { color: theme.text }]}>
            Your rating
          </Text>
          <View style={[styles.badge, { backgroundColor: theme.text }]}>
            <Text style={[styles.badgeText, { color: theme.background }]}>
              {`${rating}/${MAX_RATING}`}
            </Text>
          </View>
        </>
      ) : (
        <>
          <Heart color={theme.text} size={iconSize.md} />
          <Text style={[styles.label, { color: theme.text }]}>
            Rate this movie
          </Text>
        </>
      )}
    </MovieActionButton>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
});
