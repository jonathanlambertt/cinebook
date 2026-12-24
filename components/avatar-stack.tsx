import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { avatar, avatarStack, radius } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { PersonSummary } from "@/lib/profile";

type AvatarStackProps = {
  /** The first goes in front, on the left, with the rest behind it. */
  people: readonly PersonSummary[];
};

/**
 * A few people's small avatars overlapping, with a ring of the screen's
 * background around each to tell them apart. Hidden from screen readers, like
 * Avatar: say who they are beside it.
 */
export function AvatarStack({ people }: AvatarStackProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.stack}>
      {people.map((person, index) => (
        <View
          key={person.id}
          style={[
            styles.ring,
            {
              backgroundColor: theme.background,
              zIndex: people.length - index,
            },
            index > 0 && styles.behind,
          ]}
        >
          <Avatar
            displayName={person.displayName}
            username={person.username}
            size="xs"
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    flexDirection: "row",
  },
  // Its margin cancels its width, so it takes no space of its own.
  ring: {
    padding: avatarStack.ringWidth,
    margin: -avatarStack.ringWidth,
    borderRadius: radius.full,
  },
  behind: {
    marginLeft: avatarStack.offset - avatar.xs.size - avatarStack.ringWidth,
  },
});
