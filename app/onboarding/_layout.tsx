import { Stack } from "expo-router";

import { useTheme } from "@/hooks/use-theme";

/**
 * Onboarding, the steps after sign-up: set up your profile (`index`), then
 * invite friends or find them in your contacts (`friends`), then, if the
 * phone hasn't been asked yet, turn on notifications (`notifications`). Each
 * can be skipped. The root layout's guards open
 * it in place of everything else for an account that hasn't finished it, and
 * open Search once it's done.
 */
export default function OnboardingLayout() {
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
