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
  letterSpacing,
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
          // A background, since the heading sticks to the top as its month
          // scrolls under it.
          <View style={[styles.month, { backgroundColor: theme.background }]}>
            <Text
              accessibilityRole="header"
              style={[styles.monthTitle, { color: theme.textMuted }]}
            >
              {section.title}
            </Text>
            <Text
              accessibilityLabel={`${section.data.length} movies`}
              style={[styles.monthCount, { color: theme.textSubtle }]}
            >
              {section.data.length}
            </Text>
          </View>
        )}
        // Only between rows of the same month.
        ItemSeparatorComponent={() => (
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
        )}
        // Android's default is off.
        stickySectionHeadersEnabled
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
    // Rows and headings pad themselves (spacing.md) to line up with the screen
    // title, so they and their backgrounds can run the full width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingBottom: spacing.lg,
    // So an empty diary's message can center itself in the screen.
    flexGrow: 1,
  },
  month: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  monthTitle: {
    flexShrink: 1,
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.caps,
    textTransform: "uppercase",
  },
  monthCount: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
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
