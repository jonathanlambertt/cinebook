import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton, TextButton } from "@/components/button";
import { PosterBackdrop } from "@/components/poster-backdrop";
import { Wordmark } from "@/components/wordmark";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * The first screen: the wordmark and tagline under a faint wall of posters, with
 * the buttons along the bottom within reach of a thumb. "What is Cinebook?"
 * opens the About slides.
 *
 * Get started and Sign in do nothing yet: accounts aren't built.
 */
export default function LandingScreen() {
  const { theme } = useTheme();

  const handleGetStarted = () => {};
  const handleSignIn = () => {};

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <PosterBackdrop />
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <Wordmark />
            <Text style={[styles.tagline, { color: theme.textMuted }]}>
              Rate, log, and share your movie taste with friends.
            </Text>
          </View>

          <View style={styles.actions}>
            <PrimaryButton label="Get started" onPress={handleGetStarted} />
            <SecondaryButton label="Sign in" onPress={handleSignIn} />
            <TextButton
              label="What is Cinebook?"
              onPress={() => router.push("/about")}
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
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
    gap: spacing.xl,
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
