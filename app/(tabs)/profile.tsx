import { Alert, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SecondaryButton } from "@/components/button";
import { ScreenTitle } from "@/components/screen-title";
import { maxContentWidth, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { supabase } from "@/lib/supabase";

/** Your profile. For now, just a way to sign out. */
export default function ProfileScreen() {
  const { theme } = useTheme();

  // On success the session ends, and the root layout's guards return to the
  // landing screen.
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      Alert.alert("Couldn't sign out", error.message);
    }
  };

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title="Profile" />
      <View style={styles.content}>
        <SecondaryButton label="Sign out" onPress={handleSignOut} />
      </View>
    </SafeAreaView>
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
  },
});
