import Moon from "lucide-react-native/icons/moon";
import Smartphone from "lucide-react-native/icons/smartphone";
import Sun from "lucide-react-native/icons/sun";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import { ScreenTitle } from "@/components/screen-title";
import { type Segment, SegmentedControl } from "@/components/segmented-control";
import { TopBar } from "@/components/top-bar";
import { PRIVACY_URL, TERMS_URL } from "@/constants/legal";
import {
  fontFamily,
  fontSize,
  letterSpacing,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import {
  type AppearancePreference,
  setAppearance,
  useAppearance,
} from "@/hooks/use-appearance";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { deleteAccount } from "@/lib/account";
import { supabase } from "@/lib/supabase";

const APPEARANCE_OPTIONS: readonly Segment<AppearancePreference>[] = [
  { value: "system", label: "System", icon: Smartphone },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/**
 * Settings, opened from the gear on your profile: light or dark mode, your
 * account, and links to the terms and privacy policy. Signed out, the account
 * section offers sign-up and sign-in.
 */
export default function SettingsScreen() {
  const { theme } = useTheme();
  const { preference } = useAppearance();
  const { session } = useSession();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <SettingsSection title="Appearance">
          <SegmentedControl
            accessibilityLabel="Appearance"
            segments={APPEARANCE_OPTIONS}
            value={preference}
            onChange={setAppearance}
          />
        </SettingsSection>
        <SettingsSection title="Account">
          {session ? <AccountActions /> : <SignedOutAccountActions />}
        </SettingsSection>
        <SettingsSection title="About">
          <SecondaryButton
            label="Terms of Service"
            onPress={() => void Linking.openURL(TERMS_URL)}
          />
          <SecondaryButton
            label="Privacy Policy"
            onPress={() => void Linking.openURL(PRIVACY_URL)}
          />
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Sign out, and Delete account, which asks first. Either way the session ends,
 * and the root layout returns to the landing screen, so neither navigates.
 */
function AccountActions() {
  const [deleting, setDeleting] = useState(false);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("Couldn't sign out", error.message);
    }
  };

  const deleteForGood = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
    } catch {
      setDeleting(false);
      Alert.alert(
        "Couldn't delete your account",
        "Check your connection and try again.",
      );
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete your account?",
      "Your profile, diary, ratings, watchlist and follows will be deleted for good. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: deleteForGood },
      ],
    );
  };

  return (
    <>
      <SecondaryButton label="Sign out" onPress={handleSignOut} />
      <SecondaryButton
        destructive
        label="Delete account"
        loading={deleting}
        onPress={handleDelete}
      />
    </>
  );
}

/** Signed out: the way in. */
function SignedOutAccountActions() {
  return (
    <>
      <PrimaryButton
        label="Create account"
        onPress={() => router.push("/sign-up")}
      />
      <SecondaryButton
        label="Sign in"
        onPress={() => router.push("/sign-in")}
      />
    </>
  );
}

type SettingsSectionProps = {
  title: string;
  children: ReactNode;
};

/** A group of settings under a small uppercase heading. */
function SettingsSection({ title, children }: SettingsSectionProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: theme.textMuted }]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  // Lines up with the title.
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing["2xl"],
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.caps,
    textTransform: "uppercase",
  },
});
