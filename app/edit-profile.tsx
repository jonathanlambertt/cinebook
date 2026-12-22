import * as Haptics from "expo-haptics";
import AtSign from "lucide-react-native/icons/at-sign";
import User from "lucide-react-native/icons/user";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, TextButton } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { TextField } from "@/components/text-field";
import { UsernameStatus } from "@/components/username-status";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  multilineFieldMinHeight,
  radius,
  spacing,
} from "@/constants/theme";
import {
  useMyProfile,
  useUpdateProfile,
  useUsernameAvailability,
} from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  type Profile,
  USERNAME_MAX_LENGTH,
  USERNAME_PATTERN,
  UsernameTakenError,
} from "@/lib/profile";

/**
 * Edits your name, username and bio, as a modal over the profile. The form
 * appears once your profile has loaded, so it always starts from what's saved.
 */
export default function EditProfileScreen() {
  const { theme } = useTheme();
  const profile = useMyProfile();

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      {profile.data ? (
        <EditProfileForm profile={profile.data} />
      ) : (
        <View style={[styles.content, styles.loading]}>
          <Header />
          <View style={styles.message}>
            {profile.isError ? (
              <>
                <Text style={[styles.messageText, { color: theme.textMuted }]}>
                  Couldn&apos;t load your profile. Check your connection.
                </Text>
                <TextButton
                  label="Try again"
                  onPress={() => profile.refetch()}
                />
              </>
            ) : (
              <ActivityIndicator color={theme.textMuted} />
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

/** The screen's title, and an X that closes it without saving. */
function Header() {
  const { theme } = useTheme();

  return (
    <View style={styles.header}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: theme.text }]}
      >
        Edit profile
      </Text>
      <IconButton icon={X} label="Close" onPress={goBack} />
    </View>
  );
}

/** Trimmed, with nothing becoming null. */
function clean(value: string): string | null {
  return value.trim() || null;
}

type EditProfileFormProps = {
  /** The saved profile, which the fields start from. */
  profile: Profile;
};

function EditProfileForm({ profile }: EditProfileFormProps) {
  const { theme } = useTheme();
  const updateProfile = useUpdateProfile();
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");

  const edited: Profile = {
    displayName: clean(displayName),
    username: clean(username),
    bio: clean(bio),
  };
  const changed =
    edited.displayName !== profile.displayName ||
    edited.username !== profile.username ||
    edited.bio !== profile.bio;
  // Usernames are optional, but one that's typed has to be valid.
  const usernameValid =
    edited.username === null || USERNAME_PATTERN.test(edited.username);
  const availability = useUsernameAvailability(
    edited.username,
    profile.username,
  );
  const canSave = changed && usernameValid && availability !== "taken";
  const cursorColor = theme.accent ?? theme.text;

  const save = () => {
    if (!canSave || updateProfile.isPending) return;
    updateProfile.mutate(edited, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        goBack();
      },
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
      // Scrolls the focused field into view above the keyboard (iOS; Android
      // resizes the screen instead).
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="on-drag"
      // Otherwise the first tap on Save only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <Header />

      <View style={styles.field}>
        {/* Screen readers read the field's own label instead. */}
        <Text aria-hidden style={[styles.label, { color: theme.text }]}>
          Name
        </Text>
        <TextField
          icon={User}
          placeholder="Name"
          value={displayName}
          onChangeText={setDisplayName}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
        />
      </View>

      <View style={styles.field}>
        <Text aria-hidden style={[styles.label, { color: theme.text }]}>
          Username
        </Text>
        <TextField
          icon={AtSign}
          placeholder="Username"
          value={username}
          // Usernames are lowercase.
          onChangeText={(text) => setUsername(text.toLowerCase())}
          maxLength={USERNAME_MAX_LENGTH}
          autoCapitalize="none"
          autoComplete="username"
          textContentType="username"
        />
        <UsernameStatus
          username={edited.username}
          availability={availability}
        />
      </View>

      <View style={styles.field}>
        <Text aria-hidden style={[styles.label, { color: theme.text }]}>
          Bio
        </Text>
        <TextInput
          accessibilityLabel="Bio"
          multiline
          value={bio}
          onChangeText={setBio}
          maxLength={BIO_MAX_LENGTH}
          placeholderTextColor={theme.fieldPlaceholder}
          cursorColor={cursorColor}
          selectionColor={cursorColor}
          style={[
            styles.bio,
            { color: theme.text, backgroundColor: theme.field },
          ]}
        />
        <Text
          accessibilityLabel={`${bio.length} of ${BIO_MAX_LENGTH} characters`}
          style={[styles.hint, styles.counter, { color: theme.textMuted }]}
        >
          {`${bio.length}/${BIO_MAX_LENGTH}`}
        </Text>
      </View>

      <PrimaryButton
        label="Save"
        disabled={!canSave}
        loading={updateProfile.isPending}
        onPress={save}
      />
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
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  loading: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
  hint: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
  },
  counter: {
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  bio: {
    minHeight: multilineFieldMinHeight,
    padding: spacing.lg,
    borderRadius: radius.lg,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    // Android starts multiline text in the middle.
    textAlignVertical: "top",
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
