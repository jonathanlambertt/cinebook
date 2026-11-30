import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import {
  fontFamily,
  fontSize,
  letterSpacing,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * The first screen: the wordmark and tagline, with the buttons along the
 * bottom within reach of a thumb.
 *
 * The buttons do nothing yet: account creation and sign-in aren't built.
 */
export default function LandingScreen() {
  const { theme } = useTheme();

  const handleGetStarted = () => {};
  const handleSignIn = () => {};

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={styles.content}>
        <View style={styles.hero}>
          <Text
            accessibilityRole="header"
            style={[styles.wordmark, { color: theme.text }]}
          >
            Cinebook
          </Text>
          <Text style={[styles.tagline, { color: theme.textMuted }]}>
            Rate, log, and share your movie taste with friends.
          </Text>
        </View>

        <View style={styles.actions}>
          <PrimaryButton label="Get started" onPress={handleGetStarted} />
          <SecondaryButton label="Sign in" onPress={handleSignIn} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  // Takes the space above the buttons and centers the wordmark in it.
  hero: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  wordmark: {
    fontSize: fontSize.display,
    fontFamily: fontFamily.bold,
    letterSpacing: letterSpacing.tight,
    textAlign: "center",
  },
  tagline: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  actions: {
    gap: spacing.md,
  },
});
