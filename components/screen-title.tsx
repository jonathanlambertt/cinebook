import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type ScreenTitleProps = {
  title: string;
  /** Drawn at the end of the row, e.g. an IconButton. */
  action?: ReactNode;
};

/** A screen's title, at the top of a screen that hides the native header. */
export function ScreenTitle({ title, action }: ScreenTitleProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.bar}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: theme.text }]}
      >
        {title}
      </Text>
      {action && <View style={styles.action}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  // An IconButton's padding reaches past the row, so the row is as tall as on
  // screens without one, and the icon lines up with the content's edge.
  action: {
    marginVertical: -spacing.sm,
    marginRight: -spacing.sm,
  },
  title: {
    flexShrink: 1,
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
});
