import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet } from "react-native";

import { iconSize, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type IconButtonProps = {
  icon: LucideIcon;
  /** Read by screen readers, since the button has no text. */
  label: string;
  onPress: () => void;
  /** The icon's size. Defaults to iconSize.lg. */
  size?: number;
};

/** A round, borderless button with just an icon, such as Settings. */
export function IconButton({
  icon: Icon,
  label,
  onPress,
  size = iconSize.lg,
}: IconButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={spacing.sm}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <Icon color={theme.textMuted} size={size} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: spacing.sm,
    borderRadius: radius.full,
  },
});
