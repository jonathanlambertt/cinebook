import { router } from "expo-router";
import type { ReactElement } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { FollowButton } from "@/components/follow-button";
import { fontFamily, fontSize, radius, spacing } from "@/constants/theme";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import type { FollowSource } from "@/lib/analytics";
import { nameOf, type PersonSummary } from "@/lib/profile";

type PersonRowProps = {
  person: PersonSummary;
  /** Where the list is, for analytics. Defaults to "list". */
  followSource?: FollowSource;
  /**
   * Drawn in place of the Follow button, for people whose profiles can't be
   * opened, such as those you've blocked: the row then doesn't open one.
   */
  action?: ReactElement;
};

/**
 * Someone in a list: avatar, name and @username, and a Follow button. Tapping
 * it opens their profile. Your own row has no button and opens your Profile
 * tab. Given an action, it shows that instead and doesn't open anything.
 */
export function PersonRow({
  person,
  followSource = "list",
  action,
}: PersonRowProps) {
  const { theme } = useTheme();
  const { session } = useSession();
  const isYou = person.id === session?.user.id;
  const name = nameOf(person);
  // Under the name, unless the name already is the @username.
  const handle =
    person.displayName !== null && person.username !== null
      ? `@${person.username}`
      : null;

  const handlePress = () => {
    // So a search bar doesn't keep focus behind their profile.
    Keyboard.dismiss();
    if (isYou) {
      router.navigate("/profile");
    } else {
      router.push({ pathname: "/user/[id]", params: { id: person.id } });
    }
  };

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole={action ? undefined : "button"}
        accessibilityLabel={isYou ? `${name}, you` : name}
        disabled={action !== undefined}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.person,
          pressed && { backgroundColor: theme.surface },
        ]}
      >
        <Avatar
          displayName={person.displayName}
          username={person.username}
          size="sm"
        />
        <View style={styles.text}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {name}
          </Text>
          {handle !== null && (
            <Text
              numberOfLines={1}
              style={[styles.handle, { color: theme.textMuted }]}
            >
              {handle}
            </Text>
          )}
        </View>
      </Pressable>
      {action ??
        (!isYou && (
          <FollowButton
            personId={person.id}
            name={name}
            size="sm"
            source={followSource}
          />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  // Only this part opens their profile, so a near miss of the Follow button
  // doesn't.
  person: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    // Keeps the avatar lined up with the search bar, with the pressed
    // background reaching past it.
    marginLeft: -spacing.sm,
    borderRadius: radius.md,
    gap: spacing.lg,
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  handle: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
});
