import { router } from "expo-router";
import Pencil from "lucide-react-native/icons/pencil";
import { StyleSheet, Text } from "react-native";

import { PrimaryButton } from "@/components/button";
import { MovieActionButton } from "@/components/movie-action-button";
import { openJoin } from "@/components/require-sign-in";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
} from "@/constants/theme";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";

type LogButtonProps = {
  movieId: number;
};

/**
 * The movie screen's main action: opens the log form for the movie, skipping
 * the log flow's search. Signed out, rating is the main one, so this is a
 * smaller "Log" beside Watchlist, which asks them to sign up first.
 */
export function LogButton({ movieId }: LogButtonProps) {
  const { theme } = useTheme();
  const { session } = useSession();

  if (!session) {
    return (
      <MovieActionButton
        onPress={() => openJoin("log")}
        accessibilityLabel="Log this movie"
      >
        <Pencil color={theme.text} size={iconSize.md} />
        <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>
          Log
        </Text>
      </MovieActionButton>
    );
  }

  return (
    <PrimaryButton
      icon={Pencil}
      label="Log this movie"
      onPress={() =>
        router.push({ pathname: "/log/[id]", params: { id: movieId } })
      }
    />
  );
}

const styles = StyleSheet.create({
  // Like the watchlist button's, beside it.
  label: {
    flexShrink: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
