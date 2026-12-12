import { Pressable, StyleSheet, Text } from "react-native";

import {
  disabledOpacity,
  followButton,
  fontFamily,
  fontSize,
  letterSpacing,
  radius,
  spacing,
} from "@/constants/theme";
import { useIsFollowing, useToggleFollow } from "@/hooks/use-follows";
import { useTheme } from "@/hooks/use-theme";
import type { FollowSource } from "@/lib/analytics";

type FollowButtonProps = {
  personId: string;
  /** Who they are, for screen readers: "Follow {name}". */
  name: string;
  /** "sm" for a row in a list, "lg" for a full-width button on a profile. */
  size: "sm" | "lg";
  /** Where the button is, for analytics. */
  source: FollowSource;
};

/**
 * Follows someone, then says "Following" and stops following them when tapped
 * again. Filled in the accent until you follow them, then outlined. Faded, and
 * can't be pressed, until it's known whether you follow them.
 */
export function FollowButton({
  personId,
  name,
  size,
  source,
}: FollowButtonProps) {
  const { theme } = useTheme();
  const isFollowing = useIsFollowing(personId);
  const toggleFollow = useToggleFollow();
  const loading = isFollowing === undefined;

  const filled = !isFollowing;
  const background = filled
    ? (theme.accent ?? theme.text)
    : theme.background;
  const backgroundPressed = filled
    ? (theme.accentPressed ?? theme.textMuted)
    : theme.surface;
  const labelColor = filled ? (theme.onAccent ?? theme.background) : theme.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isFollowing ? `Unfollow ${name}` : `Follow ${name}`}
      accessibilityState={{ disabled: loading }}
      disabled={loading}
      onPress={() =>
        toggleFollow.mutate({ personId, follow: !isFollowing, source })
      }
      style={({ pressed }) => [
        styles.button,
        size === "sm" ? styles.small : styles.large,
        {
          backgroundColor: pressed ? backgroundPressed : background,
          borderColor: filled ? background : theme.borderStrong,
        },
        loading && styles.disabled,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          size === "sm" ? styles.smallLabel : styles.largeLabel,
          { color: labelColor },
        ]}
      >
        {isFollowing ? "Following" : "Follow"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  // Like PrimaryButton and SecondaryButton.
  large: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.lg,
  },
  small: {
    minWidth: followButton.minWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    // The other buttons' rounded corners, scaled down to its height.
    borderRadius: radius.md,
  },
  disabled: {
    opacity: disabledOpacity,
  },
  label: {
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
    textAlign: "center",
  },
  largeLabel: {
    fontSize: fontSize.md,
  },
  smallLabel: {
    fontSize: fontSize.sm,
  },
});
