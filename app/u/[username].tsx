import { router, useLocalSearchParams } from "expo-router";
import UserPlus from "lucide-react-native/icons/user-plus";
import UserX from "lucide-react-native/icons/user-x";
import { useEffect, useRef } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { SignUpPrompt } from "@/components/sign-up-prompt";
import { TopBar } from "@/components/top-bar";
import { fontFamily, fontSize, spacing } from "@/constants/theme";
import {
  usePersonByUsername,
  useProfilePreview,
} from "@/hooks/use-profile";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { setPendingProfile } from "@/lib/pending-profile";
import { nameOf } from "@/lib/profile";

/**
 * Where a profile link (https://cinebook.app/@username, rewritten by
 * app/+native-intent.tsx) lands. Signed in, it opens that person's profile in
 * its place, or your own Profile tab. Signed out, it says whose profile it is
 * and asks them to sign up or sign in, and remembers the username so that
 * signing in opens the profile, or a new account's onboarding suggests
 * following them (RootNavigator in app/_layout.tsx). Either way,
 * a username no one has gets a short note.
 */
export default function ProfileLinkScreen() {
  const { username: param } = useLocalSearchParams<"/u/[username]">();
  const username = param.toLowerCase();
  const { theme } = useTheme();
  const { session } = useSession();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      {session ? (
        <SignedIn username={username} userId={session.user.id} />
      ) : (
        <SignedOut username={username} />
      )}
    </SafeAreaView>
  );
}

/** Tracks Profile Link Opened once, when whether anyone has it is known. */
function useTrackLinkOpened(found: object | null | undefined) {
  const tracked = useRef(false);
  useEffect(() => {
    if (found === undefined || tracked.current) return;
    tracked.current = true;
    track("Profile Link Opened", { found: found !== null });
  }, [found]);
}

function SignedIn({ username, userId }: { username: string; userId: string }) {
  const person = usePersonByUsername(username);
  const found = person.data;
  useTrackLinkOpened(found);

  useEffect(() => {
    if (!found) return;
    // In this screen's place, so Back skips it. With nothing to go back to
    // (the link opened the app), Back goes to Search.
    if (found.id === userId) {
      // Back to the tabs underneath, if there are any, rather than a second
      // copy of them.
      router.dismissTo("/profile");
    } else {
      router.replace({ pathname: "/user/[id]", params: { id: found.id } });
    }
  }, [found, userId]);

  if (person.data === null) {
    return (
      <EmptyState
        icon={UserX}
        message={`No one on Cinebook goes by @${username}.`}
        action={{
          label: "Find people",
          onPress: () => router.replace("/find-people"),
        }}
      />
    );
  }
  return <Loading isError={person.isError} retry={() => person.refetch()} />;
}

function SignedOut({ username }: { username: string }) {
  const preview = useProfilePreview(username);
  const found = preview.data;
  useTrackLinkOpened(found);

  // Signing up or in from here, or anywhere else within a day, then opens
  // this profile (or, for a new account, suggests following them).
  useEffect(() => {
    if (found) {
      setPendingProfile(username);
      track("Join Prompt Viewed", { action: "profile" });
    }
  }, [found, username]);

  if (found) {
    return (
      <SignUpPrompt
        icon={UserPlus}
        title={`${nameOf(found)} is on Cinebook`}
        message="Create an account or sign in to see their profile and follow them."
      />
    );
  }
  if (found === null) {
    return (
      <EmptyState
        icon={UserX}
        message={`No one on Cinebook goes by @${username}.`}
      />
    );
  }
  return <Loading isError={preview.isError} retry={() => preview.refetch()} />;
}

function Loading({ isError, retry }: { isError: boolean; retry: () => void }) {
  const { theme } = useTheme();

  return (
    <View style={styles.message}>
      {isError ? (
        <>
          <Text style={[styles.messageText, { color: theme.textMuted }]}>
            Couldn&apos;t open this profile. Check your connection.
          </Text>
          <TextButton label="Try again" onPress={retry} />
        </>
      ) : (
        <ActivityIndicator color={theme.textMuted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
