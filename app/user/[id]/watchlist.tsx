import { useLocalSearchParams } from "expo-router";
import Bookmark from "lucide-react-native/icons/bookmark";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PosterGrid } from "@/components/poster-grid";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { useWatchlist } from "@/hooks/use-watchlist";

/**
 * The movies someone has saved to watch, yours or anyone's, most recently
 * added first, as a grid of posters. Opened from "See all" on a profile;
 * movies are added from their screens.
 */
export default function WatchlistScreen() {
  const { id } = useLocalSearchParams<"/user/[id]/watchlist">();
  const { theme } = useTheme();
  const { session } = useSession();
  const isYours = id === session?.user.id;
  const watchlist = useWatchlist(id);

  return (
    // Covers the tab bar, so it keeps the bottom inset too.
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Watchlist" />
      <PosterGrid
        size="sm"
        movies={watchlist.data ?? []}
        empty={
          watchlist.isError ? (
            <View style={styles.message}>
              <Text style={[styles.messageText, { color: theme.textMuted }]}>
                {`Couldn't load ${isYours ? "your" : "their"} watchlist. Check your connection.`}
              </Text>
              <TextButton
                label="Try again"
                onPress={() => watchlist.refetch()}
              />
            </View>
          ) : watchlist.isPending ? (
            <View style={styles.message}>
              <ActivityIndicator color={theme.textMuted} />
            </View>
          ) : (
            <EmptyState
              icon={Bookmark}
              message={
                isYours
                  ? "Movies you add to your watchlist will show up here."
                  : "Nothing on their watchlist yet."
              }
            />
          )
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
