import { router } from "expo-router";
import UserPlus from "lucide-react-native/icons/user-plus";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ActivityIcon } from "@/components/activity-icon";
import { ActivityRow } from "@/components/activity-row";
import { TextButton } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { ScreenTitle } from "@/components/screen-title";
import { SignedOutTab } from "@/components/signed-out-tab";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
  titleActionIconSize,
} from "@/constants/theme";
import { useActivityFeed } from "@/hooks/use-activity";
import { useSession } from "@/hooks/use-session";
import { useShareProfile } from "@/hooks/use-share-profile";
import { useTheme } from "@/hooks/use-theme";

/**
 * What the people you follow have been doing, newest first: the movies they
 * log, rate and add to their watchlists, and whom they follow, along with who
 * follows you. Pull down to refresh; older activity loads on scroll. The
 * header's button finds people to follow. Signed out, a prompt to sign up.
 */
export default function ActivityScreen() {
  const { session } = useSession();
  return session ? (
    <Activity />
  ) : (
    <SignedOutTab
      title="Activity"
      icon={ActivityIcon}
      promptTitle="See what friends watch"
      message="Sign up to follow friends and see what they log."
    />
  );
}

function Activity() {
  const { theme } = useTheme();
  const feed = useActivityFeed();
  const events = feed.data;
  // Only a pull shows the spinner at the top, not refreshes in the background.
  const [refreshing, setRefreshing] = useState(false);
  const findPeople = () => router.push("/find-people");
  const invite = useShareProfile("activity_empty");

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await feed.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  // After a failure, wait for "Try again" instead of retrying on every scroll.
  const handleEndReached = () => {
    if (feed.hasNextPage && !feed.isFetching && !feed.isFetchNextPageError) {
      feed.fetchNextPage();
    }
  };

  let body;
  if (!events && feed.isError) {
    body = (
      <View style={styles.message}>
        <Text style={[styles.messageText, { color: theme.textMuted }]}>
          Couldn&apos;t load activity. Check your connection.
        </Text>
        <TextButton label="Try again" onPress={() => feed.refetch()} />
      </View>
    );
  } else if (!events) {
    body = (
      <View style={styles.message}>
        <ActivityIndicator color={theme.textMuted} />
      </View>
    );
  } else {
    body = (
      <FlatList
        data={events}
        keyExtractor={(event) => event.id}
        renderItem={({ item }) => <ActivityRow event={item} />}
        // Hairlines between rows, like the Diary.
        ItemSeparatorComponent={() => (
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
        )}
        onEndReached={handleEndReached}
        onEndReachedThreshold={1}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.textMuted}
            colors={[theme.textMuted]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={ActivityIcon}
            message="Activity from people you follow will show up here."
            action={{ label: "Find people to follow", onPress: findPeople }}
            secondaryAction={{ label: "Invite friends", onPress: invite }}
          />
        }
        ListFooterComponent={
          feed.isFetchingNextPage ? (
            <ActivityIndicator color={theme.textMuted} style={styles.footer} />
          ) : feed.isFetchNextPageError ? (
            <View style={styles.footer}>
              <Text style={[styles.messageText, { color: theme.textMuted }]}>
                Couldn&apos;t load more activity. Check your connection.
              </Text>
              <TextButton
                label="Try again"
                onPress={() => feed.fetchNextPage()}
              />
            </View>
          ) : undefined
        }
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />
    );
  }

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle
        title="Activity"
        action={
          <IconButton
            icon={UserPlus}
            label="Find people"
            onPress={findPeople}
            size={titleActionIconSize}
          />
        }
      />
      {body}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    // So the empty state can center itself in the space.
    flexGrow: 1,
    alignSelf: "center",
    width: "100%",
    // Rows pad themselves (spacing.md) to line up with the screen title, so
    // they and the dividers between them can run the full width, as in the
    // Diary.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingBottom: spacing.lg,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.sm,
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
