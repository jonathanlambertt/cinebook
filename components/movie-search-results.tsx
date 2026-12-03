import { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TextButton } from "@/components/button";
import { MovieRow } from "@/components/movie-row";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useMovieSearch } from "@/hooks/use-movies";
import { useTheme } from "@/hooks/use-theme";
import { loadErrorMessage } from "@/lib/error-message";
import type { Movie } from "@/lib/tmdb";

// How long typing has to pause before searching.
const SEARCH_DELAY_MS = 300;

type MovieSearchResultsProps = {
  /** What to search for. Render this component only when it isn't empty. */
  title: string;
  /** Called when a movie is tapped, in place of opening its screen. */
  onSelect?: (movie: Movie) => void;
};

/**
 * Movies matching a title, updating as it's typed and loading more on scroll.
 */
export function MovieSearchResults({
  title,
  onSelect,
}: MovieSearchResultsProps) {
  const { theme } = useTheme();
  const listRef = useRef<FlatList<Movie>>(null);
  const searchedTitle = useDebouncedValue(title, SEARCH_DELAY_MS, "");
  const search = useMovieSearch(searchedTitle);
  const movies = search.data;

  // New results start at the top.
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [searchedTitle]);

  // Also true when only loading more failed, so the movies come first.
  if (!movies && search.isError) {
    return (
      <View style={styles.message}>
        <Text style={[styles.messageText, { color: theme.textMuted }]}>
          {loadErrorMessage(search.error, "movies")}
        </Text>
        <TextButton label="Try again" onPress={() => search.refetch()} />
      </View>
    );
  }

  // An empty list from the last title says nothing about this one.
  if (!movies || (movies.length === 0 && search.isPlaceholderData)) {
    return (
      <View style={styles.message}>
        <ActivityIndicator color={theme.textMuted} />
      </View>
    );
  }

  if (movies.length === 0) {
    return (
      <View style={styles.message}>
        <Text style={[styles.messageText, { color: theme.textMuted }]}>
          {`No movies found for “${searchedTitle}”.`}
        </Text>
      </View>
    );
  }

  // After a failure, wait for "Try again" instead of retrying on every scroll.
  const handleEndReached = () => {
    if (
      search.hasNextPage &&
      !search.isFetching &&
      !search.isFetchNextPageError
    ) {
      search.fetchNextPage();
    }
  };

  return (
    <FlatList
      ref={listRef}
      data={movies}
      keyExtractor={(movie) => String(movie.id)}
      renderItem={({ item }) => <MovieRow movie={item} onSelect={onSelect} />}
      onEndReached={handleEndReached}
      onEndReachedThreshold={1}
      // Each row fetches its details, so don't render far past the screen.
      initialNumToRender={8}
      windowSize={5}
      keyboardDismissMode="on-drag"
      // Otherwise the first tap on a row only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      style={styles.list}
      contentContainerStyle={styles.listContent}
      ListFooterComponent={
        search.isFetchingNextPage ? (
          <ActivityIndicator color={theme.textMuted} style={styles.footer} />
        ) : search.isFetchNextPageError ? (
          <View style={styles.footer}>
            <Text style={[styles.messageText, { color: theme.textMuted }]}>
              {loadErrorMessage(search.error, "movies")}
            </Text>
            <TextButton
              label="Try again"
              onPress={() => search.fetchNextPage()}
            />
          </View>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  footer: {
    paddingVertical: spacing.lg,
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
