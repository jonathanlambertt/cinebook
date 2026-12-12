import { router } from "expo-router";
import NotebookPen from "lucide-react-native/icons/notebook-pen";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { MovieSearchResults } from "@/components/movie-search-results";
import { SearchBar } from "@/components/search-bar";
import {
  fontFamily,
  fontSize,
  iconSize,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import { useCloseLog } from "@/hooks/use-close-log";
import { useTheme } from "@/hooks/use-theme";
import type { Movie } from "@/lib/tmdb";

/**
 * The first step of logging a movie, opened from the tab bar's log button:
 * search for the movie. Until you type, a prompt to search (above the
 * keyboard, which opens with the screen). Picking a movie opens the log form
 * for it.
 */
export default function LogSearchScreen() {
  const { theme } = useTheme();
  const closeLog = useCloseLog();
  const [query, setQuery] = useState("");
  const title = query.trim();

  const handleSelect = (movie: Movie) =>
    router.push({ pathname: "/log/[id]", params: { id: movie.id } });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: theme.text }]}
          >
            Log a movie
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={spacing.sm}
            onPress={closeLog}
            style={({ pressed }) => [
              styles.close,
              pressed && { backgroundColor: theme.surface },
            ]}
          >
            <X color={theme.textMuted} size={iconSize.lg} />
          </Pressable>
        </View>
        <SearchBar
          placeholder="Search movies..."
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
      </View>
      {title.length > 0 ? (
        <MovieSearchResults
          title={title}
          source="log"
          onSelect={handleSelect}
        />
      ) : (
        <EmptyState
          icon={NotebookPen}
          message="Search for the movie you want to log."
          placement="top"
        />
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
    // The side padding doesn't count toward the maximum width, as on Search.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
  close: {
    padding: spacing.sm,
    borderRadius: radius.full,
  },
});
