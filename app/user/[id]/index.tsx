import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { FollowButton } from "@/components/follow-button";
import { ProfileHeader } from "@/components/profile-header";
import { ProfileStats } from "@/components/profile-stats";
import { TopBar } from "@/components/top-bar";
import { WatchlistStrip } from "@/components/watchlist-strip";
import {
  avatar,
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useFollowCounts } from "@/hooks/use-follows";
import { useOnboarded } from "@/hooks/use-onboarding";
import { useLoggedMovieCount, useProfile } from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { NAMELESS_PERSON, nameOf } from "@/lib/profile";

/**
 * Someone's profile: their name, username and bio, how many movies they've
 * logged, who follows them and whom they follow, a Follow button and their
 * watchlist. Opened from lists of people. Tapping the movie count opens their
 * diary, and the other counts their lists of people.
 *
 * Opened from Find your friends during onboarding, it's only to look at, plus
 * Follow: its lists and movies don't open, which keeps people on onboarding
 * (the movie screen is closed until it's done anyway).
 */
export default function UserScreen() {
  const { id } = useLocalSearchParams<"/user/[id]">();
  const { theme } = useTheme();
  const { session } = useSession();
  const isYou = id === session?.user.id;
  const profile = useProfile(id);
  const movieCount = useLoggedMovieCount(id);
  const followCounts = useFollowCounts(id);
  const browsable = useOnboarded() !== false;

  return (
    // Covers the tab bar, so it keeps the bottom inset too.
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScrollView contentContainerStyle={styles.content}>
        {profile.data ? (
          <ProfileHeader profile={profile.data} fallbackName={NAMELESS_PERSON} />
        ) : (
          <View style={styles.message}>
            {profile.isError ? (
              <>
                <Text style={[styles.messageText, { color: theme.textMuted }]}>
                  Couldn&apos;t load this profile. Check your connection.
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
              onPress: !browsable
                ? undefined
                : isYou
                  ? () => router.navigate("/diary")
                  : () =>
                      router.push({
                        pathname: "/user/[id]/diary",
                        params: { id },
                      }),
            },
            {
              count: followCounts.data?.followers,
              label: "Followers",
              onPress: browsable
                ? () =>
                    router.push({
                      pathname: "/user/[id]/followers",
                      params: { id },
                    })
                : undefined,
            },
            {
              count: followCounts.data?.following,
              label: "Following",
              onPress: browsable
                ? () =>
                    router.push({
                      pathname: "/user/[id]/following",
                      params: { id },
                    })
                : undefined,
            },
          ]}
        />
        {!isYou && profile.data && (
          <FollowButton
            personId={id}
            name={nameOf(profile.data)}
            size="lg"
            source={browsable ? "profile" : "onboarding"}
          />
        )}
        <WatchlistStrip userId={id} browsable={browsable} />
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
    // lines up with the back button.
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
