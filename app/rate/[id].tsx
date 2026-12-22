import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, TextButton } from "@/components/button";
import { Poster } from "@/components/poster";
import { RatingScrubber } from "@/components/rating-scrubber";
import {
  fontFamily,
  fontSize,
  iconSize,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import { useMovieDetails } from "@/hooks/use-movies";
import { useMyRating, useSetRating } from "@/hooks/use-ratings";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";
import { MAX_RATING } from "@/lib/rating-scale";
import { showToast } from "@/lib/toast";

/**
 * Rates a movie, as a modal over its screen: the rating scrubber, starting at
 * your current rating if you have one, and a button to save it. Closes once
 * saved, and a toast says so. Also removes your rating.
 */
export default function RateScreen() {
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<"/rate/[id]">();
  const movieId = Number(id);
  const { data: movie } = useMovieDetails(movieId);
  const { data: savedRating } = useMyRating(movieId);
  const setRating = useSetRating(movieId);

  // Null until you scrub, so your saved rating shows until then, including
  // when it loads after the screen opens.
  const [scrubbed, setScrubbed] = useState<number | null>(null);
  const rating = scrubbed ?? savedRating ?? null;
  const rated = savedRating !== undefined && savedRating !== null;

  const save = (value: number | null) => {
    if (setRating.isPending) return;
    setRating.mutate(value, {
      onSuccess: () => {
        if (value !== null) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        goBack();
        if (value !== null) showToast(`Rated ${value}/${MAX_RATING}`);
      },
      onError: () => {
        Alert.alert(
          value === null
            ? "Couldn't remove your rating"
            : "Couldn't save your rating",
          "Check your connection and try again.",
        );
      },
    });
  };

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.movie}>
            {movie && (
              <>
                <Poster posterPath={movie.posterPath} />
                <View style={styles.movieText}>
                  <Text
                    accessibilityRole="header"
                    numberOfLines={3}
                    style={[styles.title, { color: theme.text }]}
                  >
                    {movie.title}
                  </Text>
                  <Text style={[styles.year, { color: theme.textMuted }]}>
                    {movie.releaseDate?.slice(0, 4) ?? "Release date unknown"}
                  </Text>
                </View>
              </>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={spacing.sm}
            onPress={goBack}
            style={({ pressed }) => [
              styles.close,
              pressed && { backgroundColor: theme.surface },
            ]}
          >
            <X color={theme.textMuted} size={iconSize.lg} />
          </Pressable>
        </View>

        <RatingScrubber value={rating} onChange={setScrubbed} />

        <View style={styles.actions}>
          <PrimaryButton
            label="Save rating"
            disabled={rating === null}
            loading={setRating.isPending && setRating.variables !== null}
            onPress={() => save(rating)}
          />
          {rated && (
            <TextButton label="Remove rating" onPress={() => save(null)} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.lg * 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  movie: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  movieText: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.bold,
  },
  year: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  close: {
    padding: spacing.sm,
    borderRadius: radius.full,
  },
  actions: {
    gap: spacing.sm,
  },
});
