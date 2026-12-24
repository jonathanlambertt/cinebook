import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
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
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";

type RateFormProps = {
  movieId: number;
  /** Their rating so far. Null for none, or until it loads. */
  savedRating: number | null;
  saving?: boolean;
  /** A line under the button. */
  note?: string;
  onSave: (rating: number) => void;
  onRemove: () => void;
};

/**
 * The form for rating a movie, filling its screen: the movie, the scrubber,
 * starting at the rating it has, if any, and a button that shows and saves
 * the one picked. Also removes the rating.
 */
export function RateForm({
  movieId,
  savedRating,
  saving = false,
  note,
  onSave,
  onRemove,
}: RateFormProps) {
  const { theme } = useTheme();
  const { data: movie } = useMovieDetails(movieId);

  // Null until you scrub, so your saved rating shows until then, including
  // when it loads after the screen opens.
  const [scrubbed, setScrubbed] = useState<number | null>(null);
  const rating = scrubbed ?? savedRating;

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
            label={rating === null ? "Rate" : `Rate · ${rating}`}
            disabled={rating === null}
            loading={saving}
            onPress={() => {
              if (rating !== null) onSave(rating);
            }}
          />
          {note !== undefined && (
            <Text style={[styles.note, { color: theme.textMuted }]}>{note}</Text>
          )}
          {savedRating !== null && (
            <TextButton label="Remove rating" onPress={onRemove} />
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
  note: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
