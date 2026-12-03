import { useLocalSearchParams } from "expo-router";
import Bookmark from "lucide-react-native/icons/bookmark";
import Clapperboard from "lucide-react-native/icons/clapperboard";
import Heart from "lucide-react-native/icons/heart";
import Pencil from "lucide-react-native/icons/pencil";
import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import type { JoinAction } from "@/components/require-sign-in";
import { SignUpPrompt } from "@/components/sign-up-prompt";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";

type Copy = { icon: LucideIcon; title: string; message: string };

const COPY: Record<JoinAction, Copy> = {
  log: {
    icon: Pencil,
    title: "Sign up to log movies",
    message: "Keep a diary of the movies you watch, with your ratings.",
  },
  rate: {
    icon: Heart,
    title: "Sign up to rate movies",
    message: "Rate the movies you've seen and see what friends thought.",
  },
  watchlist: {
    icon: Bookmark,
    title: "Sign up to keep a watchlist",
    message: "Save the movies you want to watch, all in one place.",
  },
};

const GENERIC_COPY: Copy = {
  icon: Clapperboard,
  title: "Sign up for Cinebook",
  message: "Log, rate and share your movie taste with friends.",
};

function isJoinAction(value: unknown): value is JoinAction {
  return value === "log" || value === "rate" || value === "watchlist";
}

/**
 * A modal asking a signed-out person to sign up or sign in, opened when they
 * try something that needs an account (openJoin). Create account and Sign in
 * open in its place; once signed in, they're back on the screen underneath.
 * "Not now" closes it.
 */
export default function JoinScreen() {
  const { theme } = useTheme();
  const { action } = useLocalSearchParams<{ action?: string }>();
  const { icon, title, message } = isJoinAction(action)
    ? COPY[action]
    : GENERIC_COPY;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <SignUpPrompt icon={icon} title={title} message={message} replace />
      <View style={styles.footer}>
        <TextButton label="Not now" onPress={goBack} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  footer: {
    paddingBottom: spacing.lg,
  },
});
