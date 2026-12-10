import { router, useLocalSearchParams } from "expo-router";
import Check from "lucide-react-native/icons/check";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import {
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "@/components/button";
import { PeopleList } from "@/components/people-list";
import { ScreenTitle } from "@/components/screen-title";
import { SearchBar } from "@/components/search-bar";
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
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useFollowingIds,
  useIsFollowing,
  useToggleFollow,
} from "@/hooks/use-follows";
import { useFinishOnboarding } from "@/hooks/use-onboarding";
import {
  useMyProfile,
  usePersonByUsername,
  useProfileSearch,
} from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { useShareProfile } from "@/hooks/use-share-profile";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { getNotificationPermission } from "@/lib/notifications";
import { takePendingProfile } from "@/lib/pending-profile";
import { nameOf, type PersonSummary } from "@/lib/profile";

// How long typing has to pause before searching, as in Find people.
const SEARCH_DELAY_MS = 300;

/**
 * Onboarding's second step: whoever invited you, with Follow already selected
 * (Done follows them unless you unselect it), a search to follow people now,
 * and a button to invite friends with your own link. Skip leaves without
 * following anyone. Either way onboarding is done, and the root layout moves
 * on to Search, unless the notifications step comes first (only when the phone
 * hasn't been asked about them yet).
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
  const invite = useShareProfile("onboarding");
  const [followInviter, setFollowInviter] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [query, setQuery] = useState("");
  const searched = useDebouncedValue(query.trim(), SEARCH_DELAY_MS, "");
  const search = useProfileSearch(searched);

  useEffect(() => {
    track("Onboarding Step Viewed", { step: "friends" });
  }, []);

  const finish = async (skipped: boolean) => {
    if (finishing) return;
    setFinishing(true);
    let followedCount = followingIds?.length ?? 0;
    if (
      !skipped &&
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
    if (skipped) {
      track("Onboarding Step Skipped", { step: "friends" });
    }
    track("Onboarding Completed", {
      followed_count: followedCount,
      chose_username: Boolean(profile.data?.username),
      skipped,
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

  let results;
  if (searched.length === 0) {
    results = (
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Search for friends by their name or username.
      </Text>
    );
  } else if (!search.data && search.isError) {
    results = (
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Couldn&apos;t search for people. Check your connection.
      </Text>
    );
  } else if (!search.data || search.isPlaceholderData) {
    results = (
      <ActivityIndicator color={theme.textMuted} style={styles.spinner} />
    );
  } else {
    results = (
      <PeopleList
        people={search.data}
        followSource="onboarding"
        empty={
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            {`No one found for “${searched}”. Invite them below.`}
          </Text>
        }
      />
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.screen}
      >
        <TopBar />
        <ScreenTitle
          title="Find your friends"
          action={
            <TextButton label="Skip" onPress={() => finish(true)} />
          }
        />
        <View style={styles.top}>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            Cinebook is better with friends: see what they watch and how they
            rate it.
          </Text>
          {inviterPerson && (
            <InviterRow
              person={inviterPerson}
              selected={followInviter}
              onToggle={() => setFollowInviter((selected) => !selected)}
            />
          )}
          <SearchBar
            placeholder="Search name or username"
            value={query}
            onChangeText={setQuery}
          />
        </View>
        <View style={styles.results}>{results}</View>
        <View style={styles.footer}>
          <SecondaryButton label="Invite friends" onPress={invite} />
          <PrimaryButton
            label="Done"
            loading={finishing}
            onPress={() => finish(false)}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type InviterRowProps = {
  person: PersonSummary;
  /** Whether Done will follow them. */
  selected: boolean;
  onToggle: () => void;
};

/**
 * The person whose profile link brought them here, with a Follow choice that
 * Done carries out. Once they already follow them (e.g. from the search),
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
  top: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.lg,
  },
  body: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  results: {
    flex: 1,
  },
  spinner: {
    padding: spacing.xl,
  },
  hint: {
    alignSelf: "center",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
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
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  toggleLabel: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
