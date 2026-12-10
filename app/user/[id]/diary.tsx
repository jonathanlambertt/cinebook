import { useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DiaryList } from "@/components/diary-list";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";

/**
 * Someone's diary: every movie they've logged, most recently watched first,
 * under a heading for each month. Opened from the Movies count on their
 * profile (yours opens the Diary tab instead).
 */
export default function UserDiaryScreen() {
  const { id } = useLocalSearchParams<"/user/[id]/diary">();
  const { theme } = useTheme();
  const { session } = useSession();

  return (
    // Covers the tab bar, so it keeps the bottom inset too.
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Diary" />
      <DiaryList userId={id} isYours={id === session?.user.id} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
