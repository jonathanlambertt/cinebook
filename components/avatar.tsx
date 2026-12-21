import User from "lucide-react-native/icons/user";
import { StyleSheet, Text, View } from "react-native";

import { avatar, type AvatarSize, fontFamily, radius } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type AvatarProps = {
  displayName: string | null;
  username: string | null;
  size: AvatarSize;
};

/**
 * Pairs of initials that read as hate symbols, so an avatar never shows them
 * by accident (e.g. Sam Smith). It shows the first letter alone instead.
 * Compared after uppercasing, which also turns a lone "ß" into "SS". It only
 * catches accidents: a display name itself isn't filtered.
 */
const BLOCKED_INITIALS = new Set(["SS", "CP", "SA", "NS"]);

/**
 * The first letters of up to two words of the display name, or the first
 * letter of the username, but only the first letter when the two are in
 * BLOCKED_INITIALS. Null when there's neither.
 */
function initialsOf(displayName: string | null, username: string | null) {
  const words = displayName?.trim().split(/\s+/).filter(Boolean) ?? [];
  const letters =
    words.length > 0
      ? words.slice(0, 2).map((word) => Array.from(word)[0])
      : username
        ? [Array.from(username)[0]]
        : [];
  if (letters.length === 0) return null;
  // NFKC first, so lookalikes such as full-width letters compare as the
  // plain ones.
  const initials = letters.join("").normalize("NFKC").toUpperCase();
  return BLOCKED_INITIALS.has(initials) ? Array.from(initials)[0] : initials;
}

/**
 * Someone's profile picture: for now, a circle with their initials, or a person
 * icon when they have no name. Drawn in the accent, like the log button. Hidden
 * from screen readers: always show it beside the person's name.
 */
export function Avatar({ displayName, username, size }: AvatarProps) {
  const { theme } = useTheme();
  const { size: diameter, initialsSize, iconSize } = avatar[size];
  const initials = initialsOf(displayName, username);
  const color = theme.onAccent ?? theme.background;

  return (
    <View
      aria-hidden
      style={[
        styles.circle,
        {
          width: diameter,
          height: diameter,
          backgroundColor: theme.accent ?? theme.text,
        },
      ]}
    >
      {initials === null ? (
        <User color={color} size={iconSize} />
      ) : (
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.initials, { color, fontSize: initialsSize }]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },
  initials: {
    fontFamily: fontFamily.bold,
  },
});
