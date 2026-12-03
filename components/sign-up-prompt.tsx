import { router } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import {
  fontFamily,
  fontSize,
  iconSize,
  iconStrokeWidth,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type SignUpPromptProps = {
  /** Usually the icon of the screen or action that needs an account. */
  icon: LucideIcon;
  /** e.g. "Sign up to log movies". */
  title: string;
  /** What an account gives them here. */
  message: string;
  /**
   * Opens sign-up or sign-in in place of the current screen, rather than on
   * top of it. For the join sheet, so it doesn't stay behind them.
   */
  replace?: boolean;
};

/**
 * What a signed-out person sees in place of something that needs an account:
 * a large, faint icon, a title and a short message, then Create account and
 * Sign in. Centered in the space it fills. Signing in returns them to the
 * screen underneath, now signed in.
 */
export function SignUpPrompt({
  icon: Icon,
  title,
  message,
  replace = false,
}: SignUpPromptProps) {
  const { theme } = useTheme();
  const open = (href: "/sign-up" | "/sign-in") =>
    replace ? router.replace(href) : router.push(href);

  return (
    <View style={styles.prompt}>
      <Icon
        color={theme.textSubtle}
        size={iconSize["2xl"]}
        strokeWidth={iconStrokeWidth.thin}
      />
      <View style={styles.text}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: theme.text }]}
        >
          {title}
        </Text>
        <Text style={[styles.message, { color: theme.textMuted }]}>
          {message}
        </Text>
      </View>
      <View style={styles.actions}>
        <PrimaryButton
          label="Create account"
          onPress={() => open("/sign-up")}
        />
        <SecondaryButton label="Sign in" onPress={() => open("/sign-in")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: {
    flex: 1,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  text: {
    alignItems: "center",
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.semibold,
    textAlign: "center",
  },
  message: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  actions: {
    alignSelf: "stretch",
    gap: spacing.md,
  },
});
