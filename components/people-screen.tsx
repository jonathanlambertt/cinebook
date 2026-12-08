import type { UseQueryResult } from "@tanstack/react-query";
import Users from "lucide-react-native/icons/users";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PeopleList } from "@/components/people-list";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { PersonSummary } from "@/lib/profile";

type PeopleScreenProps = {
  title: string;
  people: UseQueryResult<PersonSummary[]>;
  /** Shown when the list is empty. */
  emptyMessage: string;
  /** A button under that message. */
  emptyAction?: { label: string; onPress: () => void };
};

/**
 * A screen listing people, such as someone's followers, with a back button,
 * and loading, error and empty states.
 */
export function PeopleScreen({
  title,
  people,
  emptyMessage,
  emptyAction,
}: PeopleScreenProps) {
  const { theme } = useTheme();

  return (
    // Covers the tab bar, so it keeps the bottom inset too.
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title={title} />
      {people.data ? (
        <PeopleList
          people={people.data}
          empty={
            <EmptyState
              icon={Users}
              message={emptyMessage}
              action={emptyAction}
            />
          }
        />
      ) : people.isError ? (
        <View style={styles.message}>
          <Text style={[styles.messageText, { color: theme.textMuted }]}>
            Couldn&apos;t load these people. Check your connection.
          </Text>
          <TextButton label="Try again" onPress={() => people.refetch()} />
        </View>
      ) : (
        <View style={styles.message}>
          <ActivityIndicator color={theme.textMuted} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  message: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
