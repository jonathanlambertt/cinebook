import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { PosterGrid } from "@/components/poster-grid";
import { ScreenTitle } from "@/components/screen-title";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useWatchlist } from "@/hooks/use-watchlist";

/**
 * The movies you've saved to watch, most recently added first, as a grid of
 * posters. Movies are added from their screens.
 */
export default function WatchlistScreen() {
  const { theme } = useTheme();
  const watchlist = useWatchlist();

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title="Watchlist" />
      <PosterGrid
        size="sm"
        movies={watchlist.data ?? []}
        empty={
          <View style={styles.message}>
            {watchlist.isError ? (
              <>
                <Text style={[styles.messageText, { color: theme.textMuted }]}>
                  Couldn&apos;t load your watchlist. Check your connection.
                </Text>
                <TextButton
                  label="Try again"
                  onPress={() => watchlist.refetch()}
                />
              </>
            ) : watchlist.isPending ? (
              <ActivityIndicator color={theme.textMuted} />
            ) : (
              <Text style={[styles.messageText, { color: theme.textMuted }]}>
                Movies you add to your watchlist will show up here.
              </Text>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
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
