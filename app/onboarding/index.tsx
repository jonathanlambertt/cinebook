import { router } from "expo-router";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import AtSign from "lucide-react-native/icons/at-sign";
import User from "lucide-react-native/icons/user";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  type TextInputInstance,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, TextButton } from "@/components/button";
import { TextField } from "@/components/text-field";
import { UsernameStatus } from "@/components/username-status";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import {
  useMyProfile,
  useUpdateProfile,
  useUsernameAvailability,
} from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { recordInvite } from "@/lib/onboarding";
import { peekPendingProfile } from "@/lib/pending-profile";
import {
  DISPLAY_NAME_MAX_LENGTH,
  type Profile,
  USERNAME_MAX_LENGTH,
  USERNAME_PATTERN,
  UsernameTakenError,
} from "@/lib/profile";

/**
 * Onboarding's first step: your name, and a username, which makes your profile
 * link. Sign in with Apple usually brings the name. The username starts empty,
 * and says whether it's free as they type one. "Later" skips the step.
 * Records who invited you, when a profile link brought you here.
 */
export default function ProfileStep() {
  const { theme } = useTheme();
  // A profile link opened before signing up: who invited them. Forgotten when
  // onboarding finishes.
  const [inviter] = useState(() => peekPendingProfile() ?? undefined);
  const profile = useMyProfile();

  useEffect(() => {
    track("Onboarding Step Viewed", { step: "profile" });
  }, []);

  // The database ignores it unless this account is new and still onboarding.
  useEffect(() => {
    if (inviter) {
      recordInvite(inviter).catch(() => {});
    }
  }, [inviter]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      {profile.data ? (
        <ProfileForm profile={profile.data} inviter={inviter} />
      ) : (
        <View style={styles.message}>
          {profile.isError ? (
            <>
              <Text style={[styles.body, { color: theme.textMuted }]}>
                Couldn&apos;t load your profile. Check your connection.
              </Text>
              <TextButton label="Try again" onPress={() => profile.refetch()} />
            </>
          ) : (
            <ActivityIndicator color={theme.textMuted} />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

type ProfileFormProps = {
  profile: Profile;
  inviter: string | undefined;
};

/** Trimmed, with nothing becoming null. */
function clean(value: string): string | null {
  return value.trim() || null;
}

function ProfileForm({ profile, inviter }: ProfileFormProps) {
  const { theme } = useTheme();
  const updateProfile = useUpdateProfile();
  const usernameRef = useRef<TextInputInstance>(null);
  // Each field shows what's saved until they type in it. Sign in with Apple
  // saves the name a moment after the account is made, so it can arrive late.
  const [name, setName] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const shownName = name ?? profile.displayName ?? "";
  const shownUsername = username ?? profile.username ?? "";

  const edited: Profile = {
    ...profile,
    displayName: clean(shownName),
    username: clean(shownUsername),
  };
  // Usernames are optional, but one that's there has to be valid.
  const usernameValid =
    edited.username === null || USERNAME_PATTERN.test(edited.username);
  const availability = useUsernameAvailability(
    edited.username,
    profile.username,
  );
  const canContinue =
    usernameValid &&
    availability !== "taken" &&
    (edited.displayName !== null || edited.username !== null);

  const next = () =>
    router.push({
      pathname: "/onboarding/friends",
      params: inviter ? { inviter } : {},
    });

  const skip = () => {
    track("Onboarding Step Skipped", { step: "profile" });
    next();
  };

  const save = () => {
    if (!canContinue || updateProfile.isPending) return;
    if (
      edited.displayName === profile.displayName &&
      edited.username === profile.username
    ) {
      next();
      return;
    }
    updateProfile.mutate(edited, {
      onSuccess: next,
      onError: (error) => {
        if (error instanceof UsernameTakenError) {
          Alert.alert("That username is taken", "Try another one.");
        } else {
          Alert.alert(
            "Couldn't save your profile",
            "Check your connection and try again.",
          );
        }
      },
    });
  };

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: theme.text }]}
        >
          Set up your profile
        </Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          This is how friends will find you.
        </Text>
      </View>

      <View style={styles.field}>
        {/* Screen readers read the field's own label instead. */}
        <Text aria-hidden style={[styles.label, { color: theme.text }]}>
          Name
        </Text>
        <TextField
          icon={User}
          placeholder="Name"
          value={shownName}
          onChangeText={setName}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => usernameRef.current?.focus()}
        />
      </View>

      <View style={styles.field}>
        <Text aria-hidden style={[styles.label, { color: theme.text }]}>
          Username
        </Text>
        <TextField
          ref={usernameRef}
          icon={AtSign}
          placeholder="Username"
          value={shownUsername}
          // Usernames are lowercase.
          onChangeText={(text) => setUsername(text.toLowerCase())}
          maxLength={USERNAME_MAX_LENGTH}
          autoCapitalize="none"
          // A new username, so not one the phone has saved: AutoFill can offer
          // the email they signed up with.
          autoComplete="off"
          textContentType="none"
          returnKeyType="go"
          onSubmitEditing={save}
        />
        <UsernameStatus
          username={edited.username}
          availability={availability}
        />
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label="Continue"
          icon={ArrowRight}
          iconPosition="end"
          disabled={!canContinue}
          loading={updateProfile.isPending}
          onPress={save}
        />
        <TextButton label="Later" onPress={skip} />
      </View>
    </ScrollView>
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
    maxWidth: maxContentWidth + spacing.lg * 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl * 2,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
  body: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
  actions: {
    gap: spacing.xs,
  },
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
});
