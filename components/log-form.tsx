import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import {
  Keyboard,
  Platform,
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
import { useTheme } from "@/hooks/use-theme";
import {
  addDays,
  formatWatchedOn,
  parseISODate,
  startOfDay,
  toISODate,
} from "@/lib/dates";
import type { LogDetails } from "@/lib/logs";
import type { Movie } from "@/lib/tmdb";

type LogFormProps = {
  /** Undefined until it loads. */
  movie: Movie | undefined;
  /** An existing log's details. Leave out for a new one. */
  initial?: LogDetails;
  /**
   * Whether Rewatch starts on for a new log. It can change until the switch is
   * touched, since it may load after the form opens.
   */
  defaultRewatch?: boolean;
  /** The save button's label. */
  submitLabel: string;
  saving: boolean;
  onSave: (details: LogDetails) => void;
  onClose: () => void;
};

/**
 * The form for a log, new or existing, filling its screen: the movie, an
 * optional rating, the day it was watched (today for a new log, unless moved
 * back with the arrows or picked from a calendar), whether it was a rewatch, and
 * an optional review.
 */
export function LogForm({
  movie,
  initial,
  defaultRewatch = false,
  submitLabel,
  saving,
  onSave,
  onClose,
}: LogFormProps) {
  const { theme, scheme } = useTheme();

  const today = startOfDay(new Date());
  const [rating, setRating] = useState<number | null>(initial?.rating ?? null);
  const [watchedOn, setWatchedOn] = useState(
    initial ? parseISODate(initial.watchedOn) : today,
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  // Null until switched.
  const [rewatchSwitched, setRewatchSwitched] = useState<boolean | null>(
    initial?.isRewatch ?? null,
  );
  const rewatch = rewatchSwitched ?? defaultRewatch;
  const [review, setReview] = useState(initial?.review ?? "");

  // Or later, for a log saved in a time zone that's ahead of this one.
  const watchedToday = watchedOn >= today;
  const switchOnColor = theme.accent ?? theme.text;

  const save = () => {
    if (saving) return;
    onSave({
      watchedOn: toISODate(watchedOn),
      rating,
      isRewatch: rewatch,
      review: review.trim() || null,
    });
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
            onPress={onClose}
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Watched ${formatWatchedOn(watchedOn)}`}
                accessibilityHint="Shows or hides a calendar"
                accessibilityState={{ expanded: calendarOpen }}
                hitSlop={{ top: spacing.xs, bottom: spacing.xs }}
                onPress={() => {
                  Keyboard.dismiss();
                  setCalendarOpen(!calendarOpen);
                }}
                style={({ pressed }) => [
                  styles.dateButton,
                  { backgroundColor: pressed ? theme.fieldButton : theme.field },
                ]}
              >
                <Text style={[styles.date, { color: theme.text }]}>
                  {formatWatchedOn(watchedOn)}
                </Text>
              </Pressable>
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
          {/* On iOS, a calendar under the row, open until the date is tapped
              again, since jumping to a month can change the day too. On Android,
              a dialog, which closes itself by being taken away. */}
          {calendarOpen && (
            <DateTimePicker
              mode="date"
              display={Platform.OS === "ios" ? "inline" : "default"}
              presentation="dialog"
              value={watchedOn}
              maximumDate={watchedToday ? watchedOn : today}
              onValueChange={(_event, date) => {
                setWatchedOn(startOfDay(date));
                if (Platform.OS === "android") setCalendarOpen(false);
              }}
              onDismiss={() => setCalendarOpen(false)}
              themeVariant={scheme}
              accentColor={switchOnColor}
              style={Platform.OS === "ios" && styles.calendar}
            />
          )}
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
          label={submitLabel}
          loading={saving}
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
  // Shrinks, so a long date in large text wraps rather than push the arrow
  // after it off the screen.
  dateControls: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  dateButton: {
    flexShrink: 1,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
  },
  date: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
    textAlign: "center",
  },
  calendar: {
    marginHorizontal: spacing.sm,
    marginBottom: spacing.sm,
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
