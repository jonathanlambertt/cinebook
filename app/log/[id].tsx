import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, TextButton } from "@/components/button";
import { Poster } from "@/components/poster";
import { RatingScrubber } from "@/components/rating-scrubber";
import {
  disabledOpacity,
  fontFamily,
  fontSize,
  iconSize,
  maxContentWidth,
  radius,
  multilineFieldMinHeight,
  spacing,
} from "@/constants/theme";
import { useCloseLog } from "@/hooks/use-close-log";
import { useHasLogged, useLogMovie } from "@/hooks/use-logs";
import { useMovieDetails } from "@/hooks/use-movies";
import { useTheme } from "@/hooks/use-theme";
import {
  addDays,
  formatWatchedOn,
  isSameDay,
  startOfDay,
  toISODate,
} from "@/lib/dates";

/**
 * Logs a watch of a movie, as the log flow's second step or straight from the
 * movie's screen: an optional rating, the day it was watched (today unless
 * moved back), whether it was a rewatch, and an optional review. Saving a
 * rating also makes it your rating of the movie. Then it closes the log flow.
 */
export default function LogFormScreen() {
  const { theme } = useTheme();
  const closeLog = useCloseLog();
  const { id } = useLocalSearchParams<"/log/[id]">();
  const movieId = Number(id);
  const { data: movie } = useMovieDetails(movieId);
  const { data: loggedBefore } = useHasLogged(movieId);
  const logMovie = useLogMovie(movieId);

  const today = startOfDay(new Date());
  const [rating, setRating] = useState<number | null>(null);
  const [watchedOn, setWatchedOn] = useState(today);
  // Null until switched, so it starts on for a movie you've logged before,
  // including when that loads after the screen opens.
  const [rewatchSwitched, setRewatchSwitched] = useState<boolean | null>(null);
  const rewatch = rewatchSwitched ?? loggedBefore ?? false;
  const [review, setReview] = useState("");

  const watchedToday = isSameDay(watchedOn, today);
  const switchOnColor = theme.accent ?? theme.text;

  const save = () => {
    if (logMovie.isPending) return;
    logMovie.mutate(
      {
        watchedOn: toISODate(watchedOn),
        rating,
        isRewatch: rewatch,
        review: review.trim() || null,
      },
      {
        onSuccess: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          closeLog();
        },
        onError: () => {
          Alert.alert(
            "Couldn't log this movie",
            "Check your connection and try again.",
          );
        },
      },
    );
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        // Scrolls the review field into view above the keyboard (iOS; Android
        // resizes the screen instead).
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        // Otherwise the first tap on a button only closes the keyboard.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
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
            onPress={closeLog}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && { backgroundColor: theme.surface },
            ]}
          >
            <X color={theme.textMuted} size={iconSize.lg} />
          </Pressable>
        </View>

        <View style={styles.rating}>
          <RatingScrubber value={rating} onChange={setRating} />
          {/* The scrubber only picks, so this takes a rating back. */}
          {rating !== null && (
            <TextButton label="Clear rating" onPress={() => setRating(null)} />
          )}
        </View>

        <View style={[styles.group, { borderColor: theme.borderStrong }]}>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>
              Watched
            </Text>
            <View style={styles.dateControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Day before"
                hitSlop={spacing.xs}
                onPress={() => setWatchedOn(addDays(watchedOn, -1))}
                style={({ pressed }) => [
                  styles.iconButton,
                  pressed && { backgroundColor: theme.surface },
                ]}
              >
                <ChevronLeft color={theme.text} size={iconSize.md} />
              </Pressable>
              <Text
                accessibilityLabel={`Watched ${formatWatchedOn(watchedOn)}`}
                style={[styles.date, { color: theme.text }]}
              >
                {formatWatchedOn(watchedOn)}
              </Text>
              {/* There's no logging a watch that hasn't happened yet. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Day after"
                accessibilityState={{ disabled: watchedToday }}
                disabled={watchedToday}
                hitSlop={spacing.xs}
                onPress={() => setWatchedOn(addDays(watchedOn, 1))}
                style={({ pressed }) => [
                  styles.iconButton,
                  pressed && { backgroundColor: theme.surface },
                  watchedToday && styles.disabled,
                ]}
              >
                <ChevronRight color={theme.text} size={iconSize.md} />
              </Pressable>
            </View>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>
              Rewatch
            </Text>
            <Switch
              accessibilityLabel="Rewatch"
              value={rewatch}
              onValueChange={setRewatchSwitched}
              trackColor={{ false: theme.borderStrong, true: switchOnColor }}
              ios_backgroundColor={theme.borderStrong}
              // Stands out on the track whichever color it is.
              thumbColor={rewatch ? (theme.onAccent ?? theme.background) : undefined}
            />
          </View>
        </View>

        <TextInput
          accessibilityLabel="Review"
          multiline
          value={review}
          onChangeText={setReview}
          placeholder="Add a review (optional)"
          placeholderTextColor={theme.fieldPlaceholder}
          cursorColor={switchOnColor}
          selectionColor={switchOnColor}
          style={[
            styles.review,
            { color: theme.text, backgroundColor: theme.field },
          ]}
        />

        <PrimaryButton
          label="Log movie"
          loading={logMovie.isPending}
          onPress={save}
        />
      </ScrollView>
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
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  rating: {
    gap: spacing.sm,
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
  iconButton: {
    padding: spacing.sm,
    borderRadius: radius.full,
  },
  disabled: {
    opacity: disabledOpacity,
  },
  group: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: spacing.lg,
  },
  rowLabel: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  dateControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  date: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
    textAlign: "center",
  },
  review: {
    minHeight: multilineFieldMinHeight,
    padding: spacing.lg,
    borderRadius: radius.lg,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    // Android starts multiline text in the middle.
    textAlignVertical: "top",
  },
});
