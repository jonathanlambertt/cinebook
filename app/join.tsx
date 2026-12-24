import { useLocalSearchParams } from "expo-router";
import Bookmark from "lucide-react-native/icons/bookmark";
import Clapperboard from "lucide-react-native/icons/clapperboard";
import Pencil from "lucide-react-native/icons/pencil";
import Star from "lucide-react-native/icons/star";
import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import type { JoinAction } from "@/components/require-sign-in";
import { SignUpPrompt } from "@/components/sign-up-prompt";
import { spacing } from "@/constants/theme";
import { useGuestRatings } from "@/hooks/use-guest-ratings";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";

type Copy = { icon: LucideIcon; title: string; message: string };

const SAVE_RATINGS_COPY: Copy = {
  icon: Star,
  title: "Save your ratings",
  message: "Create an account to keep them and rate as many as you like.",
};

const COPY: Record<JoinAction, Copy> = {
  log: {
    icon: Pencil,
    title: "Sign up to log movies",
    message: "Keep a diary of the movies you watch, with your ratings.",
  },
  rate: SAVE_RATINGS_COPY,
  save_ratings: SAVE_RATINGS_COPY,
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
  return typeof value === "string" && Object.hasOwn(COPY, value);
}

/**
 * A modal asking a signed-out person to sign up or sign in, opened when they
 * try something that needs an account (openJoin). Create account and Sign in
 * open in its place; once signed in, they're back on the screen underneath.
 * "Not now" closes it. Opens too after a guest's last rating, to save them.
 */
export default function JoinScreen() {
  const { theme } = useTheme();
  const { action } = useLocalSearchParams<{ action?: string }>();
  const copy = isJoinAction(action) ? COPY[action] : GENERIC_COPY;
  const { ratings } = useGuestRatings();
  // Whatever brought them here, their ratings come with them.
  const rated =
    ratings.length === 1 ? "1 movie" : `${ratings.length} movies`;
  const message =
    ratings.length === 0
      ? copy.message
      : copy === SAVE_RATINGS_COPY
        ? `You've rated ${rated}. ${copy.message}`
        : `${copy.message} We'll save the ${rated} you've rated too.`;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <SignUpPrompt
        icon={copy.icon}
        title={copy.title}
        message={message}
        replace
      />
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
