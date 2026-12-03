import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamily, fontSize, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type Stat = {
  /** Undefined while it loads. */
  count: number | undefined;
  /** e.g. "Movies". */
  label: string;
  /** When given, tapping the stat calls this, e.g. to list the people counted. */
  onPress?: () => void;
};

type ProfileStatsProps = {
  stats: Stat[];
};

/** A row of counts on a profile, each a number over its label. */
export function ProfileStats({ stats }: ProfileStatsProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.row}>
      {stats.map(({ count, label, onPress }) => {
        const number = count?.toLocaleString("en-US");
        return (
          <Pressable
            key={label}
            accessible
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={
              number === undefined
                ? `${label}, loading`
                : `${number} ${label.toLowerCase()}`
            }
            disabled={!onPress}
            onPress={onPress}
            style={({ pressed }) => [
              styles.stat,
              pressed && { backgroundColor: theme.surface },
            ]}
          >
            <Text style={[styles.count, { color: theme.text }]}>
              {number ?? "–"}
            </Text>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    gap: spacing.xs,
  },
  count: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
});
