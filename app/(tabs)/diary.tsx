import BookOpen from "lucide-react-native/icons/book-open";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DiaryList } from "@/components/diary-list";
import { ScreenTitle } from "@/components/screen-title";
import { SignedOutTab } from "@/components/signed-out-tab";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";

/**
 * Every movie you've logged, most recently watched first, under a heading for
 * each month. Movies are logged with the tab bar's log button, or from their
 * screens. Also opened from the Movies count on your profile. Signed out, a
 * prompt to sign up.
 */
export default function DiaryScreen() {
  const { session } = useSession();
  return session ? (
    <Diary userId={session.user.id} />
  ) : (
    <SignedOutTab
      title="Diary"
      icon={BookOpen}
      promptTitle="Keep a movie diary"
      message="Sign up to log the movies you watch and rate them."
    />
  );
}

function Diary({ userId }: { userId: string }) {
  const { theme } = useTheme();

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title="Diary" />
      <DiaryList userId={userId} isYours />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
