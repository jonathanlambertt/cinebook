import { StyleSheet, Text, View } from "react-native";

import { fontFamily, fontSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type Stat = {
  /** Undefined while it loads. */
  count: number | undefined;
  /** e.g. "Movies". */
  label: string;
};

type ProfileStatsProps = {
  stats: Stat[];
};

/** A row of counts on a profile, each a number over its label. */
export function ProfileStats({ stats }: ProfileStatsProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.row}>
      {stats.map(({ count, label }) => {
        const number = count?.toLocaleString("en-US");
        return (
          <View
            key={label}
            accessible
            accessibilityLabel={
              number === undefined
                ? `${label}, loading`
                : `${number} ${label.toLowerCase()}`
            }
            style={styles.stat}
          >
            <Text style={[styles.count, { color: theme.text }]}>
              {number ?? "–"}
            </Text>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              {label}
            </Text>
          </View>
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
