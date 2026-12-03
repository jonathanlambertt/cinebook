import { router } from "expo-router";
import Settings from "lucide-react-native/icons/settings";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SecondaryButton, TextButton } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { ProfileHeader } from "@/components/profile-header";
import { ProfileStats } from "@/components/profile-stats";
import { ScreenTitle } from "@/components/screen-title";
import { WatchlistStrip } from "@/components/watchlist-strip";
import {
  avatar,
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useFollowCounts } from "@/hooks/use-follows";
import { useLoggedMovieCount, useMyProfile } from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";

/**
 * Your profile: your name, username and bio, how many movies you've logged,
 * who follows you and whom you follow, and your watchlist. Edit profile
 * changes the first three, and the gear opens Settings.
 */
export default function ProfileScreen() {
  const { theme } = useTheme();
  const profile = useMyProfile();
  const movieCount = useLoggedMovieCount();
  const { session } = useSession();
  const userId = session?.user.id;
  const followCounts = useFollowCounts(userId);

  const editProfile = () => router.push("/edit-profile");
  const openPeople = (
    pathname: "/user/[id]/followers" | "/user/[id]/following",
  ) => {
    // Only signed-in screens can reach this.
    if (userId !== undefined) router.push({ pathname, params: { id: userId } });
  };

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle
        title="Profile"
        action={
          <IconButton
            icon={Settings}
            label="Settings"
            onPress={() => router.push("/settings")}
          />
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {profile.data ? (
          <ProfileHeader
            profile={profile.data}
            onChooseUsername={editProfile}
          />
        ) : (
          <View style={styles.message}>
            {profile.isError ? (
              <>
                <Text style={[styles.messageText, { color: theme.textMuted }]}>
                  Couldn&apos;t load your profile. Check your connection.
                </Text>
                <TextButton label="Try again" onPress={() => profile.refetch()} />
              </>
            ) : (
              <ActivityIndicator color={theme.textMuted} />
            )}
          </View>
        )}
        <ProfileStats
          stats={[
            { count: movieCount.data, label: "Movies" },
            {
              count: followCounts.data?.followers,
              label: "Followers",
              onPress: () => openPeople("/user/[id]/followers"),
            },
            {
              count: followCounts.data?.following,
              label: "Following",
              onPress: () => openPeople("/user/[id]/following"),
            },
          ]}
        />
        <SecondaryButton label="Edit profile" onPress={editProfile} />
        <WatchlistStrip />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width, so the profile
    // lines up with the screen title.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  // As tall as the avatar, so the page barely moves when the profile loads.
  message: {
    minHeight: avatar.lg.size,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
