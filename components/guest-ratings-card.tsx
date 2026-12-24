import Star from "lucide-react-native/icons/star";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { openJoin } from "@/components/require-sign-in";
import {
  fontFamily,
  fontSize,
  iconSize,
  radius,
  spacing,
} from "@/constants/theme";
import { useGuestRatings } from "@/hooks/use-guest-ratings";
import { useTheme } from "@/hooks/use-theme";
import { MAX_GUEST_RATINGS } from "@/lib/guest-ratings";

/**
 * At the top of Search for someone without an account: a star for each movie
 * they can rate, filled in as they do. First it invites them to rate, then it
 * offers to save what they've rated, which opens the join sheet.
 */
export function GuestRatingsCard() {
  const { theme } = useTheme();
  const { ratings } = useGuestRatings();
  const count = ratings.length;
  const title =
    count === 0
      ? `Rate ${MAX_GUEST_RATINGS} movies you've seen`
      : `${count} of ${MAX_GUEST_RATINGS} rated`;
  const note =
    count === 0
      ? "No account needed. Pick one to start."
      : count < MAX_GUEST_RATINGS
        ? "Sign up to save them."
        : "Sign up to rate more.";

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View accessible style={styles.progress}>
        <View aria-hidden style={styles.stars}>
          {Array.from({ length: MAX_GUEST_RATINGS }, (_, i) => (
            <Star
              key={i}
              color={i < count ? theme.text : theme.textSubtle}
              fill={i < count ? theme.text : "none"}
              size={iconSize.md}
            />
          ))}
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.note, { color: theme.textMuted }]}>{note}</Text>
        </View>
      </View>
      {count > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save your ratings"
          hitSlop={spacing.md}
          onPress={() => openJoin("save_ratings")}
        >
          {({ pressed }) => (
            <Text
              style={[
                styles.save,
                { color: pressed ? theme.textSubtle : theme.text },
              ]}
            >
              Save
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.lg,
  },
  progress: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  stars: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  note: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  save: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
});
