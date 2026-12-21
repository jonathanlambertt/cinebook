import { router } from "expo-router";
import ContactIcon from "lucide-react-native/icons/contact";
import Users from "lucide-react-native/icons/users";
import { type ReactNode, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { SecondaryButton, TextButton } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PeopleList } from "@/components/people-list";
import { ScreenTitle } from "@/components/screen-title";
import { SearchBar } from "@/components/search-bar";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useProfileSearch } from "@/hooks/use-profile";
import { useShareProfile } from "@/hooks/use-share-profile";
import { useTheme } from "@/hooks/use-theme";

// How long typing has to pause before searching.
const SEARCH_DELAY_MS = 300;

/**
 * Finds people to follow by name or username, as you type. Until you type,
 * Find friends from contacts opens the contacts screen. Opened from the
 * Activity tab.
 */
export default function FindPeopleScreen() {
  const { theme } = useTheme();
  const [query, setQuery] = useState("");
  const searched = useDebouncedValue(query.trim(), SEARCH_DELAY_MS, "");
  const search = useProfileSearch(searched);
  const people = search.data;
  const invite = useShareProfile("find_people");

  const message = (content: ReactNode) => (
    <View style={styles.message}>{content}</View>
  );

  let results;
  if (searched.length === 0) {
    results = (
      <EmptyState
        icon={Users}
        message="Search for friends by their name or username."
        // The keyboard is up, covering the bottom of the screen.
        placement="top"
      />
    );
  } else if (!people && search.isError) {
    results = message(
      <>
        <Text style={[styles.messageText, { color: theme.textMuted }]}>
          Couldn&apos;t search for people. Check your connection.
        </Text>
        <TextButton label="Try again" onPress={() => search.refetch()} />
      </>,
    );
  } else if (!people || search.isPlaceholderData) {
    // The last search's results say nothing about this one.
    results = message(<ActivityIndicator color={theme.textMuted} />);
  } else {
    results = (
      <PeopleList
        people={people}
        empty={message(
          <>
            <Text style={[styles.messageText, { color: theme.textMuted }]}>
              {`No one found for “${searched}”. Not on Cinebook yet?`}
            </Text>
            <TextButton label="Invite them" onPress={invite} />
          </>,
        )}
      />
    );
  }

  return (
    // Covers the tab bar, so it keeps the bottom inset too.
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Find people" />
      <View style={styles.search}>
        <SearchBar
          placeholder="Search name or username"
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
      </View>
      {searched.length === 0 && (
        <View style={styles.contacts}>
          <SecondaryButton
            icon={ContactIcon}
            label="Find friends from contacts"
            onPress={() =>
              router.push({
                pathname: "/contacts",
                params: { source: "find_people" },
              })
            }
          />
        </View>
      )}
      {results}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  search: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  contacts: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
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
