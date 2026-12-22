import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { SecondaryButton, TextButton } from "@/components/button";
import {
  fontFamily,
  fontSize,
  iconSize,
  iconStrokeWidth,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type EmptyStateProps = {
  /** Usually the screen's tab icon. */
  icon: LucideIcon;
  /** What will show up here, and how it gets here. */
  message: string;
  /** A button under the message, for the first step to filling the screen. */
  action?: { label: string; onPress: () => void; icon?: LucideIcon };
  /** A text button under that, for a lesser alternative. */
  secondaryAction?: { label: string; onPress: () => void };
  /**
   * Where it sits in its space: centered, or near the top, e.g. above a
   * keyboard. Defaults to center.
   */
  placement?: "center" | "top";
};

/**
 * A screen with nothing to show yet: a large, faint icon over a short message,
 * centered in the space it fills (or near its top), and maybe a button. In a list, give the
 * list's content container `flexGrow: 1` so there's space to fill.
 */
export function EmptyState({
  icon: Icon,
  message,
  action,
  secondaryAction,
  placement = "center",
}: EmptyStateProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.empty, placement === "top" && styles.top]}>
      <Icon
        color={theme.textSubtle}
        size={iconSize["2xl"]}
        strokeWidth={iconStrokeWidth.thin}
      />
      <Text style={[styles.message, { color: theme.textMuted }]}>
        {message}
      </Text>
      {(action || secondaryAction) && (
        <View style={styles.action}>
          {action && (
            <SecondaryButton
              icon={action.icon}
              label={action.label}
              onPress={action.onPress}
            />
          )}
          {secondaryAction && (
            <TextButton
              label={secondaryAction.label}
              onPress={secondaryAction.onPress}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  top: {
    justifyContent: "flex-start",
    paddingTop: spacing["2xl"],
  },
  message: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  action: {
    alignSelf: "stretch",
    gap: spacing.xs,
  },
});
