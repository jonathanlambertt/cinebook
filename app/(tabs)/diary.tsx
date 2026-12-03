import BookOpen from "lucide-react-native/icons/book-open";
import {
  ActivityIndicator,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { DiaryRow } from "@/components/diary-row";
import { EmptyState } from "@/components/empty-state";
import { ScreenTitle } from "@/components/screen-title";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useDiary } from "@/hooks/use-logs";
import { useTheme } from "@/hooks/use-theme";
import { formatMonth, parseISODate } from "@/lib/dates";
import type { DiaryEntry } from "@/lib/logs";

type Month = {
  /** YYYY-MM. */
  key: string;
  /** e.g. "December 2026". */
  title: string;
  data: DiaryEntry[];
};

/** Diary entries, newest first, split into months. */
function groupByMonth(entries: DiaryEntry[]): Month[] {
  const months: Month[] = [];
  for (const entry of entries) {
    const key = entry.watchedOn.slice(0, 7);
    const last = months.at(-1);
    if (last?.key === key) {
      last.data.push(entry);
    } else {
      months.push({
        key,
        title: formatMonth(parseISODate(entry.watchedOn)),
        data: [entry],
      });
    }
  }
  return months;
}

/**
 * Every movie you've logged, most recently watched first, under a heading for
 * each month. Movies are logged with the tab bar's log button, or from their
 * screens.
 */
export default function DiaryScreen() {
  const { theme } = useTheme();
  const diary = useDiary();

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title="Diary" />
      <SectionList
        sections={diary.data ? groupByMonth(diary.data) : []}
        keyExtractor={(entry) => entry.id}
        renderItem={({ item }) => <DiaryRow entry={item} />}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            // A background, since the heading sticks to the top on iOS.
            style={[
              styles.month,
              { color: theme.textMuted, backgroundColor: theme.background },
            ]}
          >
            {section.title}
          </Text>
        )}
        ListEmptyComponent={
          diary.isError ? (
            <View style={styles.message}>
              <Text style={[styles.messageText, { color: theme.textMuted }]}>
                Couldn&apos;t load your diary. Check your connection.
              </Text>
              <TextButton label="Try again" onPress={() => diary.refetch()} />
            </View>
          ) : diary.isPending ? (
            <View style={styles.message}>
              <ActivityIndicator color={theme.textMuted} />
            </View>
          ) : (
            <EmptyState
              icon={BookOpen}
              message="Movies you log will show up here."
            />
          )
        }
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width, so the list
    // lines up with the screen title.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    // So an empty diary's message can center itself in the screen.
    flexGrow: 1,
  },
  month: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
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
