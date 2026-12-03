import { Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/avatar";
import {
  fontFamily,
  fontSize,
  lineHeight,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { nameOf, type Profile } from "@/lib/profile";

type ProfileHeaderProps = {
  profile: Profile;
  /**
   * When given, someone without a username sees a link to choose one, which
   * calls this. Leave it out on other people's profiles.
   */
  onChooseUsername?: () => void;
  /** Shown in place of a name when they have neither name nor username. */
  fallbackName?: string;
};

/**
 * The top of a profile, yours or someone else's: avatar, name, @username and
 * bio.
 */
export function ProfileHeader({
  profile,
  onChooseUsername,
  fallbackName = "Your profile",
}: ProfileHeaderProps) {
  const { theme } = useTheme();
  const { displayName, username, bio } = profile;
  const handle = username === null ? null : `@${username}`;
  const name = nameOf(profile, fallbackName);

  return (
    <View style={styles.header}>
      <View style={styles.identity}>
        <Avatar displayName={displayName} username={username} size="lg" />
        <View style={styles.names}>
          <Text
            accessibilityRole="header"
            numberOfLines={2}
            style={[styles.name, { color: theme.text }]}
          >
            {name}
          </Text>
          {displayName !== null && handle !== null && (
            <Text
              numberOfLines={1}
              style={[styles.username, { color: theme.textMuted }]}
            >
              {handle}
            </Text>
          )}
          {username === null && onChooseUsername && (
            <Pressable
              accessibilityRole="button"
              hitSlop={spacing.sm}
              onPress={onChooseUsername}
              style={styles.linkButton}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.username,
                    styles.link,
                    { color: pressed ? theme.textMuted : theme.text },
                  ]}
                >
                  Choose a username
                </Text>
              )}
            </Pressable>
          )}
        </View>
      </View>
      {bio !== null && (
        <Text style={[styles.bio, { color: theme.textMuted }]}>{bio}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.lg,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  names: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
  username: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
  },
  // Only as wide as its text, so the space beside it isn't a button.
  linkButton: {
    alignSelf: "flex-start",
  },
  link: {
    fontFamily: fontFamily.semibold,
    textDecorationLine: "underline",
  },
  bio: {
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
    fontFamily: fontFamily.regular,
  },
});
