import ArrowLeft from "lucide-react-native/icons/arrow-left";
import { Pressable, StyleSheet, View } from "react-native";

import { iconSize, maxContentWidth, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";

/**
 * The top of a screen that hides the native header: a back button.
 */
export function TopBar() {
  const { theme } = useTheme();

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={spacing.sm}
        onPress={goBack}
        style={({ pressed }) => [
          styles.button,
          pressed && { backgroundColor: theme.surface },
        ]}
      >
        <ArrowLeft color={theme.textMuted} size={iconSize.lg} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  button: {
    padding: spacing.sm,
    borderRadius: radius.full,
  },
});
