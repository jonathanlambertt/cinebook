import { router } from "expo-router";
import Bell from "lucide-react-native/icons/bell";
import UserPlus from "lucide-react-native/icons/user-plus";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { ScreenTitle } from "@/components/screen-title";
import { useTheme } from "@/hooks/use-theme";

/**
 * What the people you follow have been watching. The feed isn't built yet, so
 * for now it's an empty state, with a way to find people to follow.
 */
export default function ActivityScreen() {
  const { theme } = useTheme();
  const findPeople = () => router.push("/find-people");

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle
        title="Activity"
        action={
          <IconButton icon={UserPlus} label="Find people" onPress={findPeople} />
        }
      />
      <EmptyState
        icon={Bell}
        message="When people you follow log movies, they'll show up here."
        action={{ label: "Find people to follow", onPress: findPeople }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
