import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MovieSearchResults } from "@/components/movie-search-results";
import { PopularMovies } from "@/components/popular-movies";
import { SearchBar } from "@/components/search-bar";
import { Wordmark } from "@/components/wordmark";
import { maxContentWidth, spacing, wordmarkHeight } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * The first screen after signing in or signing up: the wordmark with a search
 * bar below it, and the movies found as you type. Until then, this week's
 * popular movies.
 */
export default function SearchScreen() {
  const { theme } = useTheme();
  const [query, setQuery] = useState("");
  const title = query.trim();

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={styles.header}>
        <View style={styles.wordmark}>
          <Wordmark height={wordmarkHeight.sm} />
        </View>
        <SearchBar
          placeholder="Search movies..."
          value={query}
          onChangeText={setQuery}
        />
      </View>
      {title.length > 0 ? (
        <MovieSearchResults title={title} source="search_tab" />
      ) : (
        <PopularMovies />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width, so the search bar
    // fills large phones.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.lg,
  },
  wordmark: {
    alignItems: "center",
  },
});
