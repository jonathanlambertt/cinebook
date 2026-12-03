import { router } from "expo-router";
import Repeat from "lucide-react-native/icons/repeat";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Poster } from "@/components/poster";
import {
  diaryDayWidth,
  fontFamily,
  fontSize,
  iconSize,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { parseISODate } from "@/lib/dates";
import type { DiaryEntry } from "@/lib/logs";
import { MAX_RATING, RATING_WORDS, ratingColor } from "@/lib/rating-scale";

type DiaryRowProps = {
  entry: DiaryEntry;
};

/**
 * A watch in the diary: the day of the month, the movie's poster, title and
 * year, the rating in its color, and whether it was a rewatch. Tapping it opens
 * the movie's screen.
 */
export function DiaryRow({ entry }: DiaryRowProps) {
  const { scheme, theme } = useTheme();
  const { movie, rating, isRewatch } = entry;
  const watchedOn = parseISODate(entry.watchedOn);
  const year = movie.releaseDate?.slice(0, 4) ?? "Release date unknown";

  const accessibilityLabel = [
    movie.title,
    year,
    `watched ${watchedOn.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`,
    rating !== null &&
      `rated ${rating} out of ${MAX_RATING}, ${RATING_WORDS[rating]}`,
    isRewatch && "rewatch",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() =>
        router.push({ pathname: "/movie/[id]", params: { id: movie.id } })
      }
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <Text style={[styles.day, { color: theme.textMuted }]}>
        {watchedOn.getDate()}
      </Text>
      <Poster posterPath={movie.posterPath} />
      <View style={styles.text}>
        <Text numberOfLines={2} style={[styles.title, { color: theme.text }]}>
          {movie.title}
        </Text>
        <Text style={[styles.details, { color: theme.textMuted }]}>{year}</Text>
        <View style={styles.badges}>
          {rating !== null && (
            <Text
              style={[styles.rating, { color: ratingColor(rating, scheme) }]}
            >
              {`${rating}/${MAX_RATING}`}
            </Text>
          )}
          {isRewatch && (
            <View style={styles.rewatch}>
              <Repeat color={theme.textMuted} size={iconSize.sm} />
              <Text style={[styles.details, { color: theme.textMuted }]}>
                Rewatch
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    // Keeps the content lined up with the screen title, with the pressed
    // background reaching past it.
    marginHorizontal: -spacing.sm,
    borderRadius: radius.md,
    gap: spacing.md,
  },
  day: {
    width: diaryDayWidth,
    fontSize: fontSize.lg,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  details: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  rating: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  rewatch: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
});
