import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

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
};

/**
 * A screen with nothing to show yet: a large, faint icon over a short message,
 * centered in the space it fills. In a list, give the list's content container
 * `flexGrow: 1` so there's space to fill.
 */
export function EmptyState({ icon: Icon, message }: EmptyStateProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.empty}>
      <Icon
        color={theme.textSubtle}
        size={iconSize["2xl"]}
        strokeWidth={iconStrokeWidth.thin}
      />
      <Text style={[styles.message, { color: theme.textMuted }]}>
        {message}
      </Text>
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
  message: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
