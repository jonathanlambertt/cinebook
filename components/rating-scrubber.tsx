import * as Haptics from "expo-haptics";
import { useEffect, useRef } from "react";
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import {
  fontFamily,
  fontSize,
  radius,
  ratingPulse,
  ratingScrubber,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
  clampRating,
  MAX_RATING,
  MIN_RATING,
  RATING_WORDS,
  ratingColor,
} from "@/lib/rating-scale";

const RATINGS = Array.from(
  { length: MAX_RATING - MIN_RATING + 1 },
  (_, i) => MIN_RATING + i,
);

// The ruler's side padding.
const TRACK_PADDING = spacing.lg;

// From each end of the ruler to the middle of its first or last tick. Touches
// map to ratings between those two ticks, so each tick's rating is picked
// right under it.
const TICK_INSET = TRACK_PADDING + ratingScrubber.tickColumnWidth / 2;

type RatingScrubberProps = {
  /** The rating shown. Null shows the scrubber empty, with no rating picked. */
  value: number | null;
  /** Called with each new rating while scrubbing. */
  onChange: (rating: number) => void;
};

/**
 * Picks a rating from 1 to 10: drag along the ruler, or tap it, and it snaps to
 * the nearest whole rating. Shows the rating as a big number with a word for
 * it, in the rating's color. Each new rating ticks a haptic and pulses the
 * number, unless reduce motion is on. Screen readers adjust it by swiping up
 * and down.
 */
export function RatingScrubber({ value, onChange }: RatingScrubberProps) {
  const { scheme, theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const trackWidth = useRef(0);
  const numberScale = useSharedValue(1);

  // The last rating picked. A drag can pick several before the parent
  // re-renders with them, so `value` can be behind.
  const lastValue = useRef(value);
  useEffect(() => {
    lastValue.current = value;
  }, [value]);

  const color = value === null ? theme.textSubtle : ratingColor(value, scheme);

  const pick = (rating: number) => {
    if (rating === lastValue.current) return;
    lastValue.current = rating;
    Haptics.selectionAsync();
    if (!reducedMotion) {
      numberScale.set(
        withSequence(
          withTiming(ratingPulse.scale, { duration: ratingPulse.duration }),
          withSpring(1, {
            damping: ratingPulse.damping,
            stiffness: ratingPulse.stiffness,
          }),
        ),
      );
    }
    onChange(rating);
  };

  // x is from the ruler's left edge.
  const pickAt = (x: number) => {
    const usable = trackWidth.current - TICK_INSET * 2;
    // Not laid out yet.
    if (usable <= 0) return;
    const t = Math.min(1, Math.max(0, (x - TICK_INSET) / usable));
    pick(clampRating(MIN_RATING + t * (MAX_RATING - MIN_RATING)));
  };

  const pan = usePanGesture({
    // Calls back on the JS thread, where the rating's state lives.
    runOnJS: true,
    // On touch down, so a tap picks a rating too.
    onBegin: (event) => pickAt(event.x),
    onUpdate: (event) => pickAt(event.x),
  });

  const numberStyle = useAnimatedStyle(() => ({
    transform: [{ scale: numberScale.get() }],
  }));

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    trackWidth.current = event.nativeEvent.layout.width;
  };

  // Either way from empty starts at the lowest rating.
  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    const current = lastValue.current;
    if (event.nativeEvent.actionName === "increment") {
      pick(current === null ? MIN_RATING : clampRating(current + 1));
    } else if (event.nativeEvent.actionName === "decrement") {
      pick(current === null ? MIN_RATING : clampRating(current - 1));
    }
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Rating out of 10"
      accessibilityValue={
        value === null
          ? { text: "Not rated" }
          : {
              min: MIN_RATING,
              max: MAX_RATING,
              now: value,
              text: `${value}, ${RATING_WORDS[value]}`,
            }
      }
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={handleAccessibilityAction}
      style={styles.scrubber}
    >
      <View style={styles.readout}>
        <Animated.Text style={[styles.number, numberStyle, { color }]}>
          {value ?? "–"}
        </Animated.Text>
        <Text style={[styles.word, { color }]}>
          {value === null ? "Drag the ruler" : RATING_WORDS[value]}
        </Text>
      </View>

      <GestureDetector gesture={pan}>
        <View
          onLayout={handleTrackLayout}
          style={[
            styles.track,
            { borderColor: theme.border, backgroundColor: theme.background },
          ]}
        >
          {RATINGS.map((rating) => {
            const filled = value !== null && rating <= value;
            const current = rating === value;
            return (
              <View key={rating} style={styles.tickColumn}>
                <View
                  style={[
                    styles.tick,
                    { backgroundColor: filled ? color : theme.borderStrong },
                  ]}
                />
                <Text
                  style={[
                    styles.tickLabel,
                    current
                      ? { color, fontFamily: fontFamily.bold }
                      : { color: theme.textSubtle },
                  ]}
                >
                  {rating}
                </Text>
              </View>
            );
          })}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  scrubber: {
    gap: spacing.lg,
  },
  readout: {
    alignItems: "center",
  },
  number: {
    fontSize: ratingScrubber.numberSize,
    lineHeight: ratingScrubber.numberSize,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  word: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.semibold,
  },
  track: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: TRACK_PADDING,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  tickColumn: {
    width: ratingScrubber.tickColumnWidth,
    alignItems: "center",
    gap: spacing.xs,
  },
  tick: {
    width: ratingScrubber.tickWidth,
    height: ratingScrubber.tickHeight,
    borderRadius: ratingScrubber.tickRadius,
  },
  tickLabel: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
  },
});
