import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";

import { disabledOpacity, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type MovieActionButtonProps = {
  /** An icon, then a label, in a row. */
  children: ReactNode;
  /** What screen readers say, in place of the label. */
  accessibilityLabel?: string;
  /** What screen readers say pressing it does, when the label doesn't. */
  accessibilityHint?: string;
  onPress: () => void;
  /** Filled in, for an action that's been taken, e.g. a movie on the watchlist. */
  selected?: boolean;
  /** Faded, and can't be pressed. */
  disabled?: boolean;
};

/**
 * An outlined button for something to do with a movie on its screen, such as
 * rating it or adding it to the watchlist. It takes an equal share of the row
 * it's in, so two sit side by side.
 */
export function MovieActionButton({
  children,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  selected = false,
  disabled = false,
}: MovieActionButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: theme.borderStrong,
          backgroundColor:
            pressed || selected ? theme.surface : theme.background,
        },
        disabled && styles.disabled,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    // Narrow enough for its label at half the screen's width.
    paddingHorizontal: spacing.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.lg,
  },
  disabled: {
    opacity: disabledOpacity,
  },
});
