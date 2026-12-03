import type { LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  fontFamily,
  fontSize,
  iconSize,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type Segment<T extends string> = {
  value: T;
  label: string;
  /** Drawn before the label, in its color. */
  icon?: LucideIcon;
};

type SegmentedControlProps<T extends string> = {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Read by screen readers for the group, e.g. "Appearance". */
  accessibilityLabel: string;
};

/**
 * A row of options in a track, one of them chosen, for picking between a few
 * settings. The options share the width equally.
 */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { theme } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: theme.field }]}
    >
      {segments.map(({ value: segmentValue, label, icon: Icon }) => {
        const selected = segmentValue === value;
        const color = selected ? theme.text : theme.textMuted;
        return (
          <Pressable
            key={segmentValue}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(segmentValue)}
            style={({ pressed }) => [
              styles.segment,
              selected && { backgroundColor: theme.segmentSelected },
              !selected && pressed && { backgroundColor: theme.fieldButton },
            ]}
          >
            {Icon && <Icon color={color} size={iconSize.sm} />}
            <Text numberOfLines={1} style={[styles.label, { color }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: spacing.xs,
    gap: spacing.xs,
    borderRadius: radius.md,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  label: {
    flexShrink: 1,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
});
