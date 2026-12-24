import type { LucideIcon } from "lucide-react-native";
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
  iconSize,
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
  /** Drawn beside the label, in its color. */
  icon?: LucideIcon;
  /** Fills the icon in, rather than only outlining it. */
  iconFilled?: boolean;
  /** Which side of the label the icon goes: before it unless "end". */
  iconPosition?: "start" | "end";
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
  icon: Icon,
  iconFilled = false,
  iconPosition = "start",
}: PrimaryButtonProps) {
  const { theme } = useTheme();
  const background = theme.accent ?? theme.text;
  const backgroundPressed = theme.accentPressed ?? theme.textMuted;
  const labelColor = theme.onAccent ?? theme.background;
  const iconFill = iconFilled ? labelColor : "none";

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
      <View style={[styles.content, loading && styles.hidden]}>
        {Icon && iconPosition === "start" && (
          <Icon color={labelColor} fill={iconFill} size={iconSize.md} />
        )}
        <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
        {Icon && iconPosition === "end" && (
          <Icon color={labelColor} fill={iconFill} size={iconSize.md} />
        )}
      </View>
      {loading && (
        <View style={styles.spinner}>
          <ActivityIndicator color={labelColor} />
        </View>
      )}
    </Pressable>
  );
}

type SecondaryButtonProps = ButtonProps & {
  /** Labels it in the danger color, for an action that destroys something. */
  destructive?: boolean;
  /** Shows a spinner in place of the label, and can't be pressed. */
  loading?: boolean;
  /** Drawn before the label, in its color. */
  icon?: LucideIcon;
};

/**
 * An outlined, neutral button for a secondary action beside a PrimaryButton,
 * or a destructive one.
 */
export function SecondaryButton({
  label,
  onPress,
  destructive = false,
  loading = false,
  icon: Icon,
}: SecondaryButtonProps) {
  const { theme } = useTheme();
  const labelColor = destructive ? theme.danger : theme.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      disabled={loading}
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
      {/* The label stays, hidden, so the button keeps its size. */}
      <View style={[styles.content, loading && styles.hidden]}>
        {Icon && <Icon color={labelColor} size={iconSize.md} />}
        <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
      </View>
      {loading && (
        <View style={styles.spinner}>
          <ActivityIndicator color={labelColor} />
        </View>
      )}
    </Pressable>
  );
}

type SecondaryIconButtonProps = {
  icon: LucideIcon;
  /** Read by screen readers, since the button has no text. */
  label: string;
  onPress: () => void;
};

/**
 * A SecondaryButton with only an icon, for a lesser action beside one. In a
 * row, it's as tall as the button next to it.
 */
export function SecondaryIconButton({
  icon: Icon,
  label,
  onPress,
}: SecondaryIconButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles.outlined,
        styles.iconOnly,
        {
          borderColor: theme.borderStrong,
          backgroundColor: pressed ? theme.surface : theme.background,
        },
      ]}
    >
      <Icon color={theme.text} size={iconSize.md} />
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

type PromptButtonProps = ButtonProps & {
  /** The question before the label, e.g. "Have an account?". */
  prompt: string;
};

/**
 * A question and its answer as one borderless button, e.g. "Have an account?
 * Sign in", with the answer standing out. Switches between signing up and
 * signing in, under a screen's main buttons.
 */
export function PromptButton({ prompt, label, onPress }: PromptButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${prompt} ${label}`}
      onPress={onPress}
      style={styles.textButton}
    >
      {({ pressed }) => (
        <Text
          style={[
            styles.prompt,
            { color: pressed ? theme.textSubtle : theme.textMuted },
          ]}
        >
          {prompt}{" "}
          <Text
            style={[
              styles.promptLabel,
              { color: pressed ? theme.textSubtle : theme.text },
            ]}
          >
            {label}
          </Text>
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
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  outlined: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  // About square.
  iconOnly: {
    paddingHorizontal: spacing.lg,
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
  prompt: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  promptLabel: {
    fontFamily: fontFamily.semibold,
  },
  textButton: {
    alignSelf: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
