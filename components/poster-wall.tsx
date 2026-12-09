import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { Poster } from "@/components/poster";
import { posterWall } from "@/constants/theme";
import type { Movie } from "@/lib/tmdb";

const {
  rows,
  postersPerRow,
  posterWidth,
  gap,
  tilt,
  msPerPoster,
} = posterWall;

/** How far a row drifts before it repeats: one set of its posters. */
const setWidth = postersPerRow * (posterWidth + gap);

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Each row's posters: `postersPerRow` of the movies. Each row steps through
 * the list by a stride that shares no factor with its length, so a row shows
 * different movies before repeating, and starts further along than the row
 * above, so the same movie doesn't sit next to itself in neighboring rows.
 */
function rowsOf(movies: Movie[]): Movie[][] {
  const count = movies.length;
  let stride = 3;
  while (count > 1 && gcd(stride, count) !== 1) stride++;
  const rowOffset = Math.max(1, Math.floor(count / rows));
  return Array.from({ length: rows }, (_, row) =>
    Array.from(
      { length: postersPerRow },
      (_, i) => movies[(row * rowOffset + i * stride) % count],
    ),
  );
}

type PosterWallProps = {
  /** Movies with posters. Needs at least one. */
  movies: Movie[];
  /** How tall it is, to tilt it around its middle. */
  height: number;
};

/**
 * Rows of posters, tilted, drifting slowly sideways, in turn left and right,
 * and looping without a seam. Still when the phone asks for reduced motion.
 * Decoration only: it can't be pressed, and screen readers skip it. Fills its
 * container, which should clip it.
 */
export function PosterWall({ movies, height }: PosterWallProps) {
  const window = useWindowDimensions();
  // Tilts around the middle of what's on screen, not of the long rows, most
  // of which are off to the right.
  const origin = `${posterWidth + window.width / 2}px ${
    posterWidth + height / 2
  }px`;

  return (
    <View aria-hidden style={styles.wall}>
      <View style={[styles.tilted, { transformOrigin: origin }]}>
        {rowsOf(movies).map((row, index) => (
          <PosterRow
            // The rows never change order.
            key={index}
            movies={row}
            reverse={index % 2 === 1}
          />
        ))}
      </View>
    </View>
  );
}

function PosterRow({ movies, reverse }: { movies: Movie[]; reverse: boolean }) {
  const reducedMotion = useReducedMotion();
  // 0 to 1: how far through one set of posters the row has drifted.
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    progress.set(
      withRepeat(
        withTiming(1, {
          duration: postersPerRow * msPerPoster,
          easing: Easing.linear,
        }),
        -1,
      ),
    );
  }, [progress, reducedMotion]);

  // Two sets side by side: when one has drifted out of view, the row jumps
  // back by exactly its width, which looks the same.
  const drift = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: reverse
          ? (progress.get() - 1) * setWidth
          : -progress.get() * setWidth,
      },
    ],
  }));

  return (
    <Animated.View style={[styles.row, drift]}>
      {[...movies, ...movies].map((movie, index) => (
        <View
          // The same movie appears in both sets, so the index tells them apart.
          key={`${movie.id}-${index}`}
          style={styles.poster}
        >
          <Poster posterPath={movie.posterPath} size="fill" />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wall: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    pointerEvents: "none",
  },
  // Wider and taller than the wall, so its tilt never shows a corner. Starts
  // a poster's width off the left edge, so the rows that drift right don't
  // show their start.
  tilted: {
    position: "absolute",
    top: -posterWidth,
    left: -posterWidth,
    gap,
    transform: [{ rotate: tilt }],
  },
  row: {
    flexDirection: "row",
    gap,
  },
  poster: {
    width: posterWidth,
  },
});
