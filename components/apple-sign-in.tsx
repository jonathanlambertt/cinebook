import * as AppleAuthentication from "expo-apple-authentication";
import { useRef } from "react";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";

import {
  authButtonHeight,
  fontFamily,
  fontSize,
  radius,
  spacing,
} from "@/constants/theme";
import { invalidateProfile } from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { signInWithApple } from "@/lib/apple-auth";

type AppleSignInProps = {
  /** Sets the button's label: "Sign up with Apple" or "Sign in with Apple". */
  type: "sign-up" | "sign-in";
};

/**
 * An "or" divider, then Apple's own Sign in with Apple button, for below the
 * email form. Apple draws the button: black in light mode, white in dark.
 * iOS only, so Android shows nothing and keeps email and password.
 */
export function AppleSignIn({ type }: AppleSignInProps) {
  if (Platform.OS !== "ios") return null;
  return <AppleSignInIOS type={type} />;
}

function AppleSignInIOS({ type }: AppleSignInProps) {
  const { scheme, theme } = useTheme();
  // Ignores taps while Apple's sheet or the sign-in is still going.
  const busy = useRef(false);

  const handlePress = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const userId = await signInWithApple();
      // The first sign-in may have saved the name from Apple.
      if (userId !== null) void invalidateProfile(userId);
    } catch (error) {
      Alert.alert(
        "Couldn't sign in with Apple",
        error instanceof Error ? error.message : "Try again.",
      );
    } finally {
      busy.current = false;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
        <Text style={[styles.or, { color: theme.textMuted }]}>or</Text>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
      </View>
      <AppleAuthentication.AppleAuthenticationButton
        // The native button keeps the style it was made with, so make a new
        // one when light or dark mode changes.
        key={scheme}
        buttonType={
          type === "sign-up"
            ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
            : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
        }
        buttonStyle={
          scheme === "dark"
            ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
            : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
        }
        cornerRadius={radius.lg}
        style={styles.button}
        onPress={handlePress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The form's actions sit close together, so set the divider apart.
  container: {
    gap: spacing.lg,
    marginVertical: spacing.md,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  or: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  // Apple's button needs both set, and draws its own color and corners.
  button: {
    width: "100%",
    height: authButtonHeight,
  },
});
