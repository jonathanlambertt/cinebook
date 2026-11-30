import { StyleSheet, Text, View } from "react-native";

import { Poster } from "@/components/poster";
import { fontFamily, fontSize, spacing } from "@/constants/theme";
import { useMovieRuntime } from "@/hooks/use-movies";
import { useTheme } from "@/hooks/use-theme";
import { formatRuntime } from "@/lib/format";
import type { Movie } from "@/lib/tmdb";

type MovieRowProps = {
  movie: Movie;
};

/**
 * A movie in a list: poster, title, release year and runtime. The runtime is
 * fetched when the row appears, and left out when it's unknown or fails to load.
 */
export function MovieRow({ movie }: MovieRowProps) {
  const { theme } = useTheme();
  const { data: runtime } = useMovieRuntime(movie.id);

  const releaseYear = movie.releaseDate?.slice(0, 4);
  const details = [
    releaseYear ?? "Release date unknown",
    runtime && formatRuntime(runtime),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View accessible style={styles.row}>
      <Poster posterPath={movie.posterPath} />
      <View style={styles.text}>
        <Text numberOfLines={2} style={[styles.title, { color: theme.text }]}>
          {movie.title}
        </Text>
        <Text style={[styles.details, { color: theme.textMuted }]}>
          {details}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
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
