import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import X from "lucide-react-native/icons/x";
import { Alert, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { IconButton } from "@/components/icon-button";
import { LogForm } from "@/components/log-form";
import { LogMessage } from "@/components/log-message";
import { spacing } from "@/constants/theme";
import { useLog, useUpdateLog } from "@/hooks/use-logs";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";
import type { LogDetails, LogEntry } from "@/lib/logs";

/**
 * Changes one of your logs, as a modal over its page: the log form, filled in
 * with its rating, day, rewatch and review. The movie can't be changed.
 */
export default function EditLogScreen() {
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<"/edit-log/[id]">();
  const log = useLog(id);

  // The form keeps what it starts with, so it waits for the log itself rather
  // than start from a diary that may be out of date. The log's page has
  // usually loaded it already.
  if (log.data && !log.isPlaceholderData) {
    return <EditLogForm entry={log.data} />;
  }

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={styles.header}>
        <IconButton icon={X} label="Close" onPress={goBack} />
      </View>
      <LogMessage error={log.error} onRetry={() => log.refetch()} />
    </SafeAreaView>
  );
}

function EditLogForm({ entry }: { entry: LogEntry }) {
  const updateLog = useUpdateLog({
    logId: entry.id,
    movieId: entry.movie.id,
  });

  const save = (details: LogDetails) =>
    updateLog.mutate(details, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        goBack();
      },
      onError: () => {
        Alert.alert(
          "Couldn't save your changes",
          "Check your connection and try again.",
        );
      },
    });

  return (
    <LogForm
      movie={entry.movie}
      initial={entry}
      submitLabel="Save changes"
      saving={updateLog.isPending}
      onSave={save}
      onClose={goBack}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    alignItems: "flex-end",
    padding: spacing.lg,
  },
});
