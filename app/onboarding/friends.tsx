import { router, useLocalSearchParams } from "expo-router";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Check from "lucide-react-native/icons/check";
import ContactIcon from "lucide-react-native/icons/contact";
import Share from "lucide-react-native/icons/share";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { PrimaryButton, SecondaryButton } from "@/components/button";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  followButton,
  iconSize,
  letterSpacing,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import {
  useFollowingIds,
  useIsFollowing,
  useToggleFollow,
} from "@/hooks/use-follows";
import { useFinishOnboarding } from "@/hooks/use-onboarding";
import { useMyProfile, usePersonByUsername } from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { useShareProfile } from "@/hooks/use-share-profile";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { getNotificationPermission } from "@/lib/notifications";
import { takePendingProfile } from "@/lib/pending-profile";
import { nameOf, type PersonSummary } from "@/lib/profile";

/**
 * Onboarding's second step, Invite your friends: whoever invited you, with
 * Follow already selected (Continue follows them unless you unselect it), then
 * Find friends from contacts (app/contacts.tsx) and Share invite link (your
 * profile link). New accounts rarely know anyone here yet, so it's about
 * bringing friends in rather than searching. Everything on it is optional, so
 * there's no Skip: Continue is the only way on. It finishes onboarding, and
 * the root layout moves on to Search, unless the notifications step comes
 * first (only when the phone hasn't been asked about them yet).
 */
export default function FriendsStep() {
  const { theme } = useTheme();
  const { inviter } = useLocalSearchParams<{ inviter?: string }>();
  const { session } = useSession();
  const profile = useMyProfile();
  const invitedBy = usePersonByUsername(inviter ?? "", Boolean(inviter));
  const inviterPerson =
    inviter && invitedBy.data && invitedBy.data.id !== session?.user.id
      ? invitedBy.data
      : null;
  const followingIds = useFollowingIds();
  const toggleFollow = useToggleFollow();
  const finishOnboarding = useFinishOnboarding();
  const [followInviter, setFollowInviter] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const shareInvite = useShareProfile("onboarding");

  useEffect(() => {
    track("Onboarding Step Viewed", { step: "friends" });
  }, []);

  const finish = async () => {
    if (finishing) return;
    setFinishing(true);
    let followedCount = followingIds?.length ?? 0;
    if (
      inviterPerson &&
      followInviter &&
      !followingIds?.includes(inviterPerson.id)
    ) {
      try {
        await toggleFollow.mutateAsync({
          personId: inviterPerson.id,
          follow: true,
          source: "invite",
        });
        followedCount += 1;
      } catch {
        // useToggleFollow has told them; carry on.
      }
    }
    track("Onboarding Completed", {
      followed_count: followedCount,
      chose_username: Boolean(profile.data?.username),
      // This step had a Skip until December 2026; kept so reports from
      // before then still read the same.
      skipped: false,
    });
    // The inviter's been offered; a later sign-in shouldn't open them.
    takePendingProfile();
    // Then notifications, if this phone has never been asked: that step
    // finishes onboarding. In place of this one, so there's no coming back.
    const permission = await getNotificationPermission().catch(
      () => "denied" as const,
    );
    if (permission === "undetermined") {
      router.replace("/onboarding/notifications");
      return;
    }
    // Done (even if saving failed), which closes onboarding: see
    // useFinishOnboarding.
    finishOnboarding.mutate();
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Invite your friends" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          Cinebook is better with friends.
        </Text>
        {inviterPerson && (
          <InviterRow
            person={inviterPerson}
            selected={followInviter}
            onToggle={() => setFollowInviter((selected) => !selected)}
          />
        )}
        <View style={styles.actions}>
          <SecondaryButton
            icon={ContactIcon}
            label="Find friends from contacts"
            onPress={() =>
              router.push({
                pathname: "/contacts",
                params: { source: "onboarding" },
              })
            }
          />
          <SecondaryButton
            icon={Share}
            label="Share invite link"
            onPress={shareInvite}
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Continue"
          icon={ArrowRight}
          iconPosition="end"
          loading={finishing}
          onPress={finish}
        />
      </View>
    </SafeAreaView>
  );
}

type InviterRowProps = {
  person: PersonSummary;
  /** Whether Continue will follow them. */
  selected: boolean;
  onToggle: () => void;
};

/**
 * The person whose profile link brought them here, with a Follow choice that
 * Continue carries out. Once they already follow them (e.g. from their contacts),
 * says so instead.
 */
function InviterRow({ person, selected, onToggle }: InviterRowProps) {
  const { theme } = useTheme();
  const isFollowing = useIsFollowing(person.id);
  const name = nameOf(person);
  const checked = isFollowing === true || selected;
  const labelColor = checked
    ? (theme.onAccent ?? theme.background)
    : theme.text;

  return (
    <View style={[styles.inviter, { backgroundColor: theme.surface }]}>
      <Avatar
        displayName={person.displayName}
        username={person.username}
        size="sm"
      />
      <View style={styles.inviterText}>
        <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
          {name}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.invited, { color: theme.textMuted }]}
        >
          Invited you to Cinebook
        </Text>
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Follow ${name}`}
        accessibilityState={{ checked, disabled: isFollowing === true }}
        disabled={isFollowing === true}
        onPress={onToggle}
        style={[
          styles.toggle,
          {
            backgroundColor: checked
              ? (theme.accent ?? theme.text)
              : theme.background,
            borderColor: checked
              ? (theme.accent ?? theme.text)
              : theme.borderStrong,
          },
        ]}
      >
        {checked && <Check color={labelColor} size={iconSize.sm} />}
        <Text style={[styles.toggleLabel, { color: labelColor }]}>
          {isFollowing ? "Following" : "Follow"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  body: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  actions: {
    gap: spacing.md,
  },
  footer: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth + spacing.lg * 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  inviter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  inviterText: {
    flex: 1,
    gap: spacing.xs / 2,
  },
  name: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  invited: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  // Like FollowButton's small size.
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minWidth: followButton.minWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  toggleLabel: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
