import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { posterWidth, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

const GAP = spacing.md;
const POSTER_HEIGHT = posterWidth * 1.5;

// How far down the screen the posters reach, clear of the wordmark.
const HEIGHT_RATIO = 0.36;

/**
 * A tilted wall of blank posters across the top of a screen, fading into the
 * background. Purely decorative: hidden from screen readers and transparent to
 * touches.
 */
export function PosterBackdrop() {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const wallHeight = height * HEIGHT_RATIO;

  // The tilt leaves gaps at the corners, so the wall is built to fit a square
  // as wide as the wall's diagonal, which covers it at any angle. Every other
  // column is moved up, so there's one more row than that.
  const diagonal = Math.hypot(width, wallHeight);
  const columns = Math.ceil(diagonal / (posterWidth + GAP));
  const rows = Math.ceil(diagonal / (POSTER_HEIGHT + GAP)) + 1;

  return (
    <View aria-hidden style={[styles.container, { height: wallHeight }]}>
      <View style={styles.wall}>
        {Array.from({ length: columns }, (_, column) => (
          <View
            key={column}
            style={[styles.column, column % 2 === 1 && styles.columnOffset]}
          >
            {Array.from({ length: rows }, (_, row) => (
              <View
                key={row}
                style={[styles.poster, { backgroundColor: theme.decor }]}
              />
            ))}
          </View>
        ))}
      </View>

      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.background} stopOpacity={0} />
            <Stop offset="1" stopColor={theme.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    pointerEvents: "none",
  },
  wall: {
    flexDirection: "row",
    flexShrink: 0,
    gap: GAP,
    transform: [{ rotate: "-12deg" }],
  },
  column: {
    gap: GAP,
  },
  columnOffset: {
    marginTop: -POSTER_HEIGHT / 2,
  },
  poster: {
    width: posterWidth,
    height: POSTER_HEIGHT,
    borderRadius: radius.md,
  },
});
