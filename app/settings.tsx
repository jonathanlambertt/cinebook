import type { LucideIcon } from "lucide-react-native";
import Check from "lucide-react-native/icons/check";
import Moon from "lucide-react-native/icons/moon";
import Smartphone from "lucide-react-native/icons/smartphone";
import Sun from "lucide-react-native/icons/sun";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import { PRIVACY_URL, TERMS_URL } from "@/constants/legal";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
  maxContentWidth,
  radius,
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

type AppearanceOptionValue = {
  value: AppearancePreference;
  label: string;
  icon: LucideIcon;
};

const APPEARANCE_OPTIONS: readonly AppearanceOptionValue[] = [
  { value: "system", label: "System", icon: Smartphone },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/**
 * Settings, opened from the gear on your profile: light or dark mode, your
 * account, and, at the bottom, small links to the terms and privacy policy.
 * Signed out, the account section offers sign-up and sign-in.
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
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Appearance"
            style={[
              styles.options,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            {APPEARANCE_OPTIONS.map((option, index) => (
              <View key={option.value}>
                {index > 0 && (
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                )}
                <AppearanceOption
                  {...option}
                  selected={option.value === preference}
                />
              </View>
            ))}
          </View>
        </SettingsSection>
        <SettingsSection title="Account">
          {session ? <AccountActions /> : <SignedOutAccountActions />}
        </SettingsSection>
        <LegalLinks />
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

type AppearanceOptionProps = AppearanceOptionValue & { selected: boolean };

/** A row in the appearance list: its icon and name, and a check when chosen. */
function AppearanceOption({
  value,
  label,
  icon: Icon,
  selected,
}: AppearanceOptionProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={() => setAppearance(value)}
      style={({ pressed }) => [
        styles.option,
        pressed && { backgroundColor: theme.fieldButton },
      ]}
    >
      <Icon color={theme.textMuted} size={iconSize.md} />
      <Text style={[styles.optionLabel, { color: theme.text }]}>{label}</Text>
      {selected && <Check color={theme.text} size={iconSize.md} />}
    </Pressable>
  );
}

/** The terms and privacy policy, as a quiet line of links at the bottom. */
function LegalLinks() {
  const { theme } = useTheme();

  return (
    <Text style={[styles.legal, { color: theme.textSubtle }]}>
      <LegalLink label="Terms of Service" url={TERMS_URL} />
      {"  ·  "}
      <LegalLink label="Privacy Policy" url={PRIVACY_URL} />
    </Text>
  );
}

type LegalLinkProps = {
  label: string;
  url: string;
};

/** One link in `LegalLinks`, darker while pressed. */
function LegalLink({ label, url }: LegalLinkProps) {
  const { theme } = useTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Text
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      suppressHighlighting
      style={{ color: pressed ? theme.text : theme.textMuted }}
    >
      {label}
    </Text>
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
  options: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  optionLabel: {
    flex: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
  },
  // Starts after the icon, lined up with the labels.
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.md * 2 + iconSize.md,
  },
  legal: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.caps,
    textTransform: "uppercase",
  },
});
