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
};

/**
 * A tab screen's title, at the top of the screen. Lines up with content that
 * uses the same width and side padding: `maxContentWidth` plus `spacing.md` on
 * each side.
 */
export function ScreenTitle({ title }: ScreenTitleProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.bar}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: theme.text }]}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
});
