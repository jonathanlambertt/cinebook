import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenTitle } from "@/components/screen-title";
import { SignUpPrompt } from "@/components/sign-up-prompt";
import { useTheme } from "@/hooks/use-theme";

type SignedOutTabProps = {
  /** The tab's screen title, e.g. "Diary". */
  title: string;
  /** Drawn at the end of the title's row, e.g. the gear to Settings. */
  action?: ReactNode;
  /** The prompt's icon, title and message. */
  icon: LucideIcon;
  promptTitle: string;
  message: string;
};

/**
 * A tab that needs an account, as a signed-out person sees it: its title, then
 * a prompt to sign up or sign in in place of its content.
 */
export function SignedOutTab({
  title,
  action,
  icon,
  promptTitle,
  message,
}: SignedOutTabProps) {
  const { theme } = useTheme();

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <ScreenTitle title={title} action={action} />
      <SignUpPrompt icon={icon} title={promptTitle} message={message} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
