import { router } from "expo-router";
import Star from "lucide-react-native/icons/star";
import { StyleSheet, Text } from "react-native";

import { PrimaryButton } from "@/components/button";
import { MovieActionButton } from "@/components/movie-action-button";
import { openJoin } from "@/components/require-sign-in";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
} from "@/constants/theme";
import { useGuestRating } from "@/hooks/use-guest-ratings";
import { useMyRating } from "@/hooks/use-ratings";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { canGuestRate, getGuestState } from "@/lib/guest-ratings";
import { formatRating, MAX_RATING, RATING_WORDS } from "@/lib/rating-scale";

type RatingButtonProps = {
  movieId: number;
};

/**
 * Opens the rating scrubber for a movie. Reads "Rate" until you've rated it,
 * then your rating, e.g. "8/10", beside a filled-in star.
 * Faded, and can't be pressed, while your rating loads. Signed out, it's the
 * movie screen's main button instead.
 */
export function RatingButton({ movieId }: RatingButtonProps) {
  const { session } = useSession();
  return session ? (
    <SignedInRatingButton movieId={movieId} />
  ) : (
    <GuestRatingButton movieId={movieId} />
  );
}

/**
 * A guest's version: a full-width main button, for a row of its own, since
 * rating is what they can do without an account. Asks them to sign up once
 * they're out of ratings, unless it's to change one.
 */
function GuestRatingButton({ movieId }: RatingButtonProps) {
  const rating = useGuestRating(movieId);

  const handlePress = () => {
    if (canGuestRate(getGuestState(), movieId)) {
      router.push({ pathname: "/rate/[id]", params: { id: movieId } });
    } else {
      openJoin("rate");
    }
  };

  return (
    <PrimaryButton
      icon={Star}
      iconFilled={rating !== null}
      label={
        rating === null ? "Rate this movie" : `Rated ${formatRating(rating)}`
      }
      onPress={handlePress}
    />
  );
}

function SignedInRatingButton({ movieId }: RatingButtonProps) {
  const { theme } = useTheme();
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
          <Star color={theme.text} fill={theme.text} size={iconSize.md} />
          <Text
            numberOfLines={1}
            style={[styles.label, styles.rating, { color: theme.text }]}
          >
            {formatRating(rating)}
          </Text>
        </>
      ) : (
        <>
          <Star color={theme.text} size={iconSize.md} />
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
