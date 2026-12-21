import { Linking, StyleSheet, Text, View } from "react-native";

import { PRIVACY_URL, TERMS_URL } from "@/constants/legal";
import { fontFamily, fontSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * "By continuing, you agree to our", then, on a line of its own so the two
 * links stay together, "Privacy Policy and Terms of Service", both opening
 * the website's pages. For below the buttons of the sign-up and sign-in
 * screens: Sign in with Apple makes an account on its first use, so both
 * screens can be the one that creates it. The links are underlined so they
 * clearly stand out (this is where people agree to the terms), but on iOS the
 * underline is drawn in the muted color to keep it quiet. Android ignores
 * textDecorationColor and draws it in the text color.
 */
export function LegalNotice() {
  const { theme } = useTheme();

  return (
    <View style={styles.notice}>
      <Text style={[styles.text, { color: theme.textMuted }]}>
        By continuing, you agree to our
      </Text>
      <Text style={[styles.text, { color: theme.textMuted }]}>
        <Text
          accessibilityRole="link"
          onPress={() => void Linking.openURL(PRIVACY_URL)}
          style={[
            styles.link,
            { color: theme.text, textDecorationColor: theme.textMuted },
          ]}
        >
          Privacy Policy
        </Text>{" "}
        and{" "}
        <Text
          accessibilityRole="link"
          onPress={() => void Linking.openURL(TERMS_URL)}
          style={[
            styles.link,
            { color: theme.text, textDecorationColor: theme.textMuted },
          ]}
        >
          Terms of Service
        </Text>
        .
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  text: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  link: {
    fontFamily: fontFamily.medium,
    textDecorationLine: "underline",
  },
});
