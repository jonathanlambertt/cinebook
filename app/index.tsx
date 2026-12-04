import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton, TextButton } from "@/components/button";
import { Wordmark } from "@/components/wordmark";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * The first screen: the wordmark and tagline, with the buttons along the bottom
 * within reach of a thumb. Get started opens sign-up, Sign in opens sign-in,
 * "Browse movies" opens the tabs without an account, and "What is Cinebook?"
 * opens the About slides. Only shown when signed out.
 */
export default function LandingScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={styles.content}>
        <View style={styles.hero}>
          <Wordmark />
          <Text style={[styles.tagline, { color: theme.textMuted }]}>
            Rate, log, and share your movie taste with friends.
          </Text>
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label="Get started"
            onPress={() => router.push("/sign-up")}
          />
          <SecondaryButton
            label="Sign in"
            onPress={() => router.push("/sign-in")}
          />
          <TextButton
            label="Browse movies"
            // In place of this screen, so the tabs are the first screen and
            // there's nothing to go back to.
            onPress={() => router.replace("/search")}
          />
          <TextButton
            label="What is Cinebook?"
            onPress={() => router.push("/about")}
          />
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
