import CircleCheck from "lucide-react-native/icons/circle-check";
import CircleX from "lucide-react-native/icons/circle-x";
import { useEffect } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fontFamily, fontSize, iconSize, spacing } from "@/constants/theme";
import type { UsernameAvailability } from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";

type UsernameStatusProps = {
  /** The username as typed, trimmed. Null when there's none. */
  username: string | null;
  availability: UsernameAvailability;
};

/**
 * The line under a username field: the rules for one, until what's typed
 * follows them, then whether it's free (a green check) or taken (a red X).
 * Only the icon has a color: the text is gray, with the username in bold.
 */
export function UsernameStatus({
  username,
  availability,
}: UsernameStatusProps) {
  const { theme } = useTheme();
  const settled = availability === "available" || availability === "taken";
  const verdict = availability === "available" ? "is available!" : "is taken";

  // Android reads the line out as a live region instead.
  useEffect(() => {
    if (settled && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(`@${username} ${verdict}`);
    }
  }, [settled, username, verdict]);

  const Icon = availability === "available" ? CircleCheck : CircleX;
  const iconColor =
    availability === "available" ? theme.success : theme.danger;

  return (
    <View accessibilityLiveRegion="polite" style={styles.line}>
      {settled && <Icon color={iconColor} size={iconSize.sm} />}
      <Text style={[styles.text, { color: theme.textMuted }]}>
        {settled ? (
          <>
            <Text style={[styles.username, { color: theme.text }]}>
              {`@${username}`}
            </Text>
            {` ${verdict}`}
          </>
        ) : availability === "checking" ? (
          "Checking…"
        ) : (
          "3–20 lowercase letters, numbers or underscores."
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // As tall with an icon as without, so the form doesn't move.
  line: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: iconSize.sm,
    gap: spacing.xs,
  },
  text: {
    flexShrink: 1,
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
  },
  username: {
    fontFamily: fontFamily.semibold,
  },
});
