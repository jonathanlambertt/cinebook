import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { TextButton } from "@/components/button";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { LogUnavailableError } from "@/lib/logs";

type LogMessageProps = {
  /** Why the log didn't load, or null while it's loading. */
  error: Error | null;
  onRetry: () => void;
};

/**
 * In place of a log that isn't there: a spinner while it loads, that it isn't
 * available, or that it couldn't load, with a button to try again.
 */
export function LogMessage({ error, onRetry }: LogMessageProps) {
  const { theme } = useTheme();
  const unavailable = error instanceof LogUnavailableError;

  return (
    <View style={styles.message}>
      {error === null ? (
        <ActivityIndicator color={theme.textMuted} />
      ) : (
        <Text style={[styles.text, { color: theme.textMuted }]}>
          {unavailable
            ? "This log isn't available."
            : "Couldn't load this log. Check your connection."}
        </Text>
      )}
      {error !== null && !unavailable && (
        <TextButton label="Try again" onPress={onRetry} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  text: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
