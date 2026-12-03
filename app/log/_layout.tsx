import { Stack } from "expo-router";

import { useTheme } from "@/hooks/use-theme";

/**
 * Logging a movie, as one modal (see the root layout): pick a movie (`index`),
 * then rate it and save the log (`[id]`). The movie screen opens the second
 * step on its own.
 */
export default function LogLayout() {
  const { theme } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    />
  );
}
