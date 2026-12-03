import Moon from "lucide-react-native/icons/moon";
import Smartphone from "lucide-react-native/icons/smartphone";
import Sun from "lucide-react-native/icons/sun";
import type { ReactNode } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SecondaryButton } from "@/components/button";
import { ScreenTitle } from "@/components/screen-title";
import { type Segment, SegmentedControl } from "@/components/segmented-control";
import { TopBar } from "@/components/top-bar";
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
import { useTheme } from "@/hooks/use-theme";
import { supabase } from "@/lib/supabase";

const APPEARANCE_OPTIONS: readonly Segment<AppearancePreference>[] = [
  { value: "system", label: "System", icon: Smartphone },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/**
 * Settings, opened from the gear on your profile: light or dark mode, and your
 * account.
 */
export default function SettingsScreen() {
  const { theme } = useTheme();
  const { preference } = useAppearance();

  // On success the session ends, and the root layout's guards return to the
  // landing screen.
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("Couldn't sign out", error.message);
    }
  };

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
          <SecondaryButton label="Sign out" onPress={handleSignOut} />
          {/* Not built yet: the button is here for the layout. */}
          <SecondaryButton
            destructive
            label="Delete account"
            onPress={() => {}}
          />
        </SettingsSection>
      </ScrollView>
    </SafeAreaView>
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
