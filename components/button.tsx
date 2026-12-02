import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  disabledOpacity,
  fontFamily,
  fontSize,
  letterSpacing,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type ButtonProps = {
  label: string;
  onPress: () => void;
};

type PrimaryButtonProps = ButtonProps & {
  /** Faded, and can't be pressed. */
  disabled?: boolean;
  /** Shows a spinner in place of the label, and can't be pressed. */
  loading?: boolean;
};

/**
 * A full-width button in the brand accent, for the screen's main action. Until
 * the brand colors in the theme are chosen, it falls back to neutrals.
 */
export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
}: PrimaryButtonProps) {
  const { theme } = useTheme();
  const background = theme.accent ?? theme.text;
  const backgroundPressed = theme.accentPressed ?? theme.textMuted;
  const labelColor = theme.onAccent ?? theme.background;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? backgroundPressed : background },
        disabled && styles.disabled,
      ]}
    >
      {/* The label stays, hidden, so the button keeps its size. */}
      <Text
        style={[styles.label, { color: labelColor }, loading && styles.hidden]}
      >
        {label}
      </Text>
      {loading && (
        <View style={styles.spinner}>
          <ActivityIndicator color={labelColor} />
        </View>
      )}
    </Pressable>
  );
}

/** An outlined, neutral button for a secondary action beside a PrimaryButton. */
export function SecondaryButton({ label, onPress }: ButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles.outlined,
        {
          borderColor: theme.borderStrong,
          backgroundColor: pressed ? theme.surface : theme.background,
        },
      ]}
    >
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * A borderless text button for a minor action, such as a link under a screen's
 * main buttons. Centered, and tall enough to tap comfortably.
 */
export function TextButton({ label, onPress }: ButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.textButton}
    >
      {({ pressed }) => (
        <Text
          style={[
            styles.label,
            { color: pressed ? theme.textSubtle : theme.textMuted },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.lg,
  },
  outlined: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  disabled: {
    opacity: disabledOpacity,
  },
  hidden: {
    opacity: 0,
  },
  spinner: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
    textAlign: "center",
  },
  textButton: {
    alignSelf: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
