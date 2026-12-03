import Bell from "lucide-react-native/icons/bell";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty-state";
import { ScreenTitle } from "@/components/screen-title";
import { useTheme } from "@/hooks/use-theme";

/**
 * What the people you follow have been watching. Following isn't built yet, so
 * for now it's only an empty state.
 */
export default function ActivityScreen() {
  const { theme } = useTheme();

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title="Activity" />
      <EmptyState
        icon={Bell}
        message="When people you follow log movies, they'll show up here."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
