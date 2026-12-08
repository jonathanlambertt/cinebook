import type { ReactElement } from "react";
import { FlatList, StyleSheet } from "react-native";

import { PersonRow } from "@/components/person-row";
import { maxContentWidth, spacing } from "@/constants/theme";
import type { FollowSource } from "@/lib/analytics";
import type { PersonSummary } from "@/lib/profile";

type PeopleListProps = {
  people: PersonSummary[];
  /** Shown in place of the list when there's no one in it. */
  empty?: ReactElement;
  /** Where the list is, for analytics. Defaults to "list". */
  followSource?: FollowSource;
};

/** A scrolling list of people, each opening their profile. */
export function PeopleList({ people, empty, followSource }: PeopleListProps) {
  return (
    <FlatList
      data={people}
      keyExtractor={(person) => person.id}
      renderItem={({ item }) => (
        <PersonRow person={item} followSource={followSource} />
      )}
      ListEmptyComponent={empty}
      keyboardDismissMode="on-drag"
      // Otherwise the first tap on a row only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      style={styles.list}
      contentContainerStyle={styles.listContent}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    // So an empty state can center itself in the space.
    flexGrow: 1,
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
});
