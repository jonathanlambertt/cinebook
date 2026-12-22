import { router } from "expo-router";
import Settings from "lucide-react-native/icons/settings";
import Share from "lucide-react-native/icons/share";
import User from "lucide-react-native/icons/user";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  SecondaryButton,
  SecondaryIconButton,
  TextButton,
} from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { ProfileHeader } from "@/components/profile-header";
import { ProfileStats } from "@/components/profile-stats";
import { ScreenTitle } from "@/components/screen-title";
import { SignedOutTab } from "@/components/signed-out-tab";
import { WatchlistStrip } from "@/components/watchlist-strip";
import {
  avatar,
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
  titleActionIconSize,
} from "@/constants/theme";
import { useFollowCounts } from "@/hooks/use-follows";
import { useLoggedMovieCount, useMyProfile } from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { useShareProfile } from "@/hooks/use-share-profile";
import { useTheme } from "@/hooks/use-theme";

/** The gear in the title's row, which opens Settings. */
function SettingsButton() {
  return (
    <IconButton
      icon={Settings}
      label="Settings"
      onPress={() => router.push("/settings")}
      size={titleActionIconSize}
    />
  );
}

/**
 * Your profile: your name, username and bio, how many movies you've logged,
 * who follows you and whom you follow, and your watchlist. Edit profile
 * changes the first three, the share icon sends your profile link, and the
 * gear opens Settings. Tapping the movie count opens your Diary tab, and the
 * other counts their lists of people. Signed out, a prompt to sign up, still with the gear,
 * for light or dark mode.
 */
export default function ProfileScreen() {
  const { session } = useSession();
  return session ? (
    <Profile userId={session.user.id} />
  ) : (
    <SignedOutTab
      title="Profile"
      action={<SettingsButton />}
      icon={User}
      promptTitle="Make it yours"
      message="Sign up for a profile with your diary, ratings and watchlist."
    />
  );
}

function Profile({ userId }: { userId: string }) {
  const { theme } = useTheme();
  const profile = useMyProfile();
  const movieCount = useLoggedMovieCount();
  const followCounts = useFollowCounts(userId);

  const shareProfile = useShareProfile("profile");
  const editProfile = () => router.push("/edit-profile");
  const openPeople = (
    pathname: "/user/[id]/followers" | "/user/[id]/following",
  ) => router.push({ pathname, params: { id: userId } });

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title="Profile" action={<SettingsButton />} />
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
            {
              count: movieCount.data,
              label: "Movies",
              onPress: () => router.navigate("/diary"),
            },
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
        <View style={styles.actions}>
          <View style={styles.action}>
            <SecondaryButton label="Edit profile" onPress={editProfile} />
          </View>
          <SecondaryIconButton
            icon={Share}
            label="Share profile"
            onPress={shareProfile}
          />
        </View>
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
  actions: {
    flexDirection: "row",
    gap: spacing.md,
  },
  // Edit profile, as wide as the share icon leaves it.
  action: {
    flex: 1,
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
