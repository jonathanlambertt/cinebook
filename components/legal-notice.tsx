import { Linking, StyleSheet, Text } from "react-native";

import { PRIVACY_URL, TERMS_URL } from "@/constants/legal";
import { fontFamily, fontSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * "By continuing, you agree to our Terms of Service and Privacy Policy", with
 * both names opening the website's pages. For below the buttons of the
 * sign-up and sign-in screens: Sign in with Apple makes an account on its
 * first use, so both screens can be the one that creates it.
 */
export function LegalNotice() {
  const { theme } = useTheme();

  return (
    <Text style={[styles.notice, { color: theme.textMuted }]}>
      By continuing, you agree to our{" "}
      <Text
        accessibilityRole="link"
        onPress={() => void Linking.openURL(TERMS_URL)}
        style={[styles.link, { color: theme.text }]}
      >
        Terms of Service
      </Text>{" "}
      and{" "}
      <Text
        accessibilityRole="link"
        onPress={() => void Linking.openURL(PRIVACY_URL)}
        style={[styles.link, { color: theme.text }]}
      >
        Privacy Policy
      </Text>
      .
    </Text>
  );
}

const styles = StyleSheet.create({
  notice: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  link: {
    fontFamily: fontFamily.medium,
    textDecorationLine: "underline",
  },
});
