import { FlatList, Pressable, StyleSheet } from "react-native";

import { Poster } from "@/components/poster";
import { pressedOpacity, spacing } from "@/constants/theme";
import type { Movie } from "@/lib/tmdb";

type PosterStripProps = {
  movies: Movie[];
  /** Called when a poster is tapped. Left out, they're only to look at. */
  onSelect?: (movie: Movie, index: number) => void;
};

/**
 * A row of posters that scrolls sideways, out to the screen's edges, but
 * starts lined up with the rest of the screen, whose side padding has to be
 * spacing.md.
 */
export function PosterStrip({ movies, onSelect }: PosterStripProps) {
  return (
    <FlatList
      horizontal
      data={movies}
      keyExtractor={(movie) => String(movie.id)}
      renderItem={({ item: movie, index }) => (
        <Pressable
          accessibilityRole={onSelect ? "button" : "image"}
          accessibilityLabel={movie.title}
          disabled={!onSelect}
          onPress={() => onSelect?.(movie, index)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Poster posterPath={movie.posterPath} />
        </Pressable>
      )}
      showsHorizontalScrollIndicator={false}
      // Otherwise the first tap on a poster only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      style={styles.strip}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  strip: {
    marginHorizontal: -spacing.md,
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  pressed: {
    opacity: pressedOpacity,
  },
});
