import { router } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import Heart from "lucide-react-native/icons/heart";
import NotebookPen from "lucide-react-native/icons/notebook-pen";
import Users from "lucide-react-native/icons/users";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import { Wordmark } from "@/components/wordmark";
import {
  fontFamily,
  fontSize,
  iconSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type Feature = {
  text: string;
  Icon: LucideIcon;
};

const FEATURES: readonly Feature[] = [
  { text: "Log every movie you see", Icon: NotebookPen },
  { text: "Rate them from 1 to 10", Icon: Heart },
  { text: "See what friends watch", Icon: Users },
];

/**
 * The first screen, on a vignette that darkens toward the edges: the
 * wordmark, tagline and what the app does, with the buttons along the bottom
 * within reach of a thumb. Get started opens sign-up, Sign in opens sign-in,
 * and "Just looking? Browse movies" opens the tabs without an account. Only
 * shown when signed out.
 */
export default function LandingScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView
      style={[
        styles.screen,
        {
          backgroundColor: theme.background,
          backgroundImage: theme.vignette,
        },
      ]}
    >
      {/* Scrolls only if large text makes it too tall for the screen. */}
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.hero}>
            <Wordmark />
            <Text style={[styles.tagline, { color: theme.textMuted }]}>
              Rate, log, and share your movie taste with friends.
            </Text>
            <View style={styles.features}>
              {FEATURES.map(({ text, Icon }) => (
                <View key={text} style={styles.feature}>
                  <View aria-hidden>
                    <Icon
                      color={theme.accent ?? theme.text}
                      size={iconSize.md}
                    />
                  </View>
                  <Text style={[styles.featureText, { color: theme.text }]}>
                    {text}
                  </Text>
                </View>
              ))}
            </View>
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Browse movies"
              // In place of this screen, so the tabs are the first screen and
              // there's nothing to go back to.
              onPress={() => router.replace("/search")}
              style={styles.browse}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.browseText,
                    { color: pressed ? theme.textSubtle : theme.textMuted },
                  ]}
                >
                  Just looking?{" "}
                  <Text
                    style={[
                      styles.browseLink,
                      { color: pressed ? theme.textSubtle : theme.text },
                    ]}
                  >
                    Browse movies
                  </Text>
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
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
    paddingVertical: spacing.xl,
  },
  tagline: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  features: {
    gap: spacing.md,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  featureText: {
    flexShrink: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  actions: {
    gap: spacing.md,
  },
  browse: {
    alignSelf: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  browseText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  browseLink: {
    fontFamily: fontFamily.semibold,
  },
});
