import ChevronLeft from "lucide-react-native/icons/chevron-left";
import { Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { backdrop, iconSize, radius, spacing } from "@/constants/theme";
import { goBack } from "@/lib/go-back";

/**
 * A back button for screens topped by a Backdrop. It floats in the top left
 * corner, below the status bar.
 */
export function BackdropBackButton() {
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      hitSlop={spacing.sm}
      onPress={goBack}
      style={({ pressed }) => [
        styles.button,
        {
          top: insets.top + spacing.md,
          left: insets.left + spacing.md,
          backgroundColor: pressed ? backdrop.buttonPressed : backdrop.button,
        },
      ]}
    >
      <ChevronLeft color={backdrop.icon} size={iconSize.lg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    zIndex: 1,
    padding: spacing.xs,
    borderRadius: radius.full,
  },
});
