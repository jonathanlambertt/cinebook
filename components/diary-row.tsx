import { router } from "expo-router";
import Repeat from "lucide-react-native/icons/repeat";
import TextIcon from "lucide-react-native/icons/text";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Poster } from "@/components/poster";
import {
  diaryDayWidth,
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { formatWeekday, parseISODate } from "@/lib/dates";
import type { DiaryEntry } from "@/lib/logs";
import { MAX_RATING, RATING_WORDS } from "@/lib/rating-scale";

type DiaryRowProps = {
  entry: DiaryEntry;
};

/**
 * A watch in the diary, across the full width of the list: the day and weekday
 * it was watched, the movie's poster, title and year, whether it was a rewatch,
 * an icon when there's a review, and the rating, e.g. "8/10". Tapping it opens
 * the log's page, with the review.
 */
export function DiaryRow({ entry }: DiaryRowProps) {
  const { theme } = useTheme();
  const { movie, rating, isRewatch, review } = entry;
  const watchedOn = parseISODate(entry.watchedOn);
  const year = movie.releaseDate?.slice(0, 4) ?? "Release date unknown";

  const accessibilityLabel = [
    movie.title,
    year,
    `watched ${watchedOn.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`,
    rating !== null &&
      `rated ${rating} out of ${MAX_RATING}, ${RATING_WORDS[rating]}`,
    isRewatch && "rewatch",
    review !== null && "has a review",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() =>
        router.push({ pathname: "/entry/[id]", params: { id: entry.id } })
      }
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <View style={styles.date}>
        <Text style={[styles.day, { color: theme.text }]}>
          {watchedOn.getDate()}
        </Text>
        <Text style={[styles.weekday, { color: theme.textSubtle }]}>
          {formatWeekday(watchedOn)}
        </Text>
      </View>
      <Poster posterPath={movie.posterPath} size="xs" />
      <View style={styles.text}>
        <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
          {movie.title}
        </Text>
        <View style={styles.details}>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            {year}
          </Text>
          {isRewatch && (
            <View style={styles.rewatch}>
              <Repeat color={theme.textSubtle} size={iconSize.xs} />
              <Text style={[styles.detail, { color: theme.textSubtle }]}>
                Rewatch
              </Text>
            </View>
          )}
          {review !== null && (
            <TextIcon color={theme.textSubtle} size={iconSize.xs} />
          )}
        </View>
      </View>
      {rating !== null && (
        <Text style={[styles.rating, { color: theme.text }]}>
          {rating}
          <Text style={[styles.ratingScale, { color: theme.textSubtle }]}>
            {`/${MAX_RATING}`}
          </Text>
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Padded to line up with the screen title; the pressed background and the
  // dividers between rows run the full width.
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.lg,
  },
  date: {
    width: diaryDayWidth,
    alignItems: "center",
  },
  day: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.semibold,
    fontVariant: ["tabular-nums"],
  },
  weekday: {
    fontSize: fontSize["2xs"],
    fontFamily: fontFamily.regular,
    letterSpacing: letterSpacing.wide,
    textTransform: "uppercase",
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
  },
  details: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  detail: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    fontVariant: ["tabular-nums"],
  },
  rewatch: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  rating: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  ratingScale: {
    fontFamily: fontFamily.regular,
  },
});
