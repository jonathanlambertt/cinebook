import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamily, fontSize, iconSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type SectionHeadingProps = {
  title: string;
  /** Shown beside the title, e.g. how many there are. */
  count?: number;
  /** What the count counts, for screen readers, e.g. "people". */
  countNoun?: string;
  /** Adds "See all" on the right. */
  seeAll?: {
    /** For screen readers, e.g. "See all ratings and reviews". */
    accessibilityLabel: string;
    onPress: () => void;
  };
};

/**
 * A section's heading on a screen: its title, maybe a count beside it, and
 * maybe "See all" on the right. Styled like the watchlist strip's.
 */
export function SectionHeading({
  title,
  count,
  countNoun,
  seeAll,
}: SectionHeadingProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.heading}>
      <View style={styles.title}>
        <Text
          accessibilityRole="header"
          style={[styles.titleText, { color: theme.text }]}
        >
          {title}
        </Text>
        {count !== undefined && (
          <Text
            accessibilityLabel={
              countNoun === undefined ? undefined : `${count} ${countNoun}`
            }
            style={[styles.count, { color: theme.textMuted }]}
          >
            {count.toLocaleString("en-US")}
          </Text>
        )}
      </View>
      {seeAll && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={seeAll.accessibilityLabel}
          hitSlop={spacing.sm}
          onPress={seeAll.onPress}
          style={styles.seeAll}
        >
          {({ pressed }) => {
            const color = pressed ? theme.textSubtle : theme.textMuted;
            return (
              <>
                <Text style={[styles.seeAllText, { color }]}>See all</Text>
                <ChevronRight color={color} size={iconSize.sm} />
              </>
            );
          }}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm,
  },
  titleText: {
    flexShrink: 1,
    fontSize: fontSize.lg,
    fontFamily: fontFamily.semibold,
  },
  count: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
    fontVariant: ["tabular-nums"],
  },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  seeAllText: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
});
