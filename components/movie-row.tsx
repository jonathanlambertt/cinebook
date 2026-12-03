import { router } from "expo-router";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";

import { Poster } from "@/components/poster";
import { fontFamily, fontSize, radius, spacing } from "@/constants/theme";
import { useMovieDetails } from "@/hooks/use-movies";
import { useTheme } from "@/hooks/use-theme";
import { formatYearAndRuntime } from "@/lib/format";
import type { Movie } from "@/lib/tmdb";

type MovieRowProps = {
  movie: Movie;
  /** Called on tap, in place of opening the movie's screen. */
  onSelect?: (movie: Movie) => void;
};

/**
 * A movie in a list: poster, title, release year and runtime. Tapping it opens
 * the movie's screen, unless given `onSelect`. The runtime is fetched when the row appears, and left out
 * when it's unknown or fails to load.
 */
export function MovieRow({ movie, onSelect }: MovieRowProps) {
  const { theme } = useTheme();
  const { data: details } = useMovieDetails(movie.id);

  const handlePress = () => {
    // So the search bar doesn't keep focus behind the movie's screen.
    Keyboard.dismiss();
    if (onSelect) {
      onSelect(movie);
    } else {
      router.push({ pathname: "/movie/[id]", params: { id: movie.id } });
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={handlePress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <Poster posterPath={movie.posterPath} />
      <View style={styles.text}>
        <Text numberOfLines={2} style={[styles.title, { color: theme.text }]}>
          {movie.title}
        </Text>
        <Text style={[styles.details, { color: theme.textMuted }]}>
          {formatYearAndRuntime(movie.releaseDate, details?.runtime)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    // Keeps the poster lined up with the search bar, with the pressed background
    // reaching past it.
    marginHorizontal: -spacing.sm,
    borderRadius: radius.md,
    gap: spacing.lg,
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
});
