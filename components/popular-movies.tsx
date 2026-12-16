import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { TextButton } from "@/components/button";
import { PosterGrid } from "@/components/poster-grid";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  posterGrid,
  spacing,
} from "@/constants/theme";
import { shuffledForLaunch, useTrendingMovies } from "@/hooks/use-movies";
import { useTheme } from "@/hooks/use-theme";
import { loadErrorMessage } from "@/lib/error-message";
import type { Movie } from "@/lib/tmdb";

const { columns } = posterGrid.lg;

/**
 * TMDB sends 20 movies. Only whole rows are shown, so the grid doesn't end on a
 * half-empty one.
 */
function wholeRows(movies: Movie[]): Movie[] {
  return movies.slice(0, movies.length - (movies.length % columns));
}

type PopularMoviesProps = {
  /** Called when a poster is tapped, in place of opening its movie's screen. */
  onSelect?: (movie: Movie) => void;
};

/**
 * This week's most popular movies, as a grid of posters under a heading, in a
 * different order each time the app launches. Tapping a poster opens the
 * movie's screen, unless given `onSelect`.
 */
export function PopularMovies({ onSelect }: PopularMoviesProps) {
  const { theme } = useTheme();
  const trending = useTrendingMovies();

  return (
    <PosterGrid
      size="lg"
      onSelect={onSelect}
      movies={trending.data ? wholeRows(shuffledForLaunch(trending.data)) : []}
      header={
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: theme.text }]}
        >
          Popular this week
        </Text>
      }
      empty={
        trending.isError ? (
          <View style={styles.message}>
            <Text style={[styles.messageText, { color: theme.textMuted }]}>
              {loadErrorMessage(trending.error, "popular movies")}
            </Text>
            <TextButton label="Try again" onPress={() => trending.refetch()} />
          </View>
        ) : trending.isPending ? (
          <View style={styles.message}>
            <ActivityIndicator color={theme.textMuted} />
          </View>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: spacing.md,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  message: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
