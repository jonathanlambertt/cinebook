import Bookmark from "lucide-react-native/icons/bookmark";
import { Pressable, StyleSheet, Text } from "react-native";

import {
  disabledOpacity,
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useIsOnWatchlist, useToggleWatchlist } from "@/hooks/use-watchlist";
import type { Movie } from "@/lib/tmdb";

type WatchlistButtonProps = {
  movie: Movie;
};

/**
 * Adds a movie to the watchlist, or removes it once it's there. The bookmark is
 * filled while the movie is on the watchlist. Faded, and can't be pressed,
 * until the watchlist has loaded.
 */
export function WatchlistButton({ movie }: WatchlistButtonProps) {
  const { theme } = useTheme();
  const isOnWatchlist = useIsOnWatchlist(movie.id);
  const toggle = useToggleWatchlist();
  const disabled = isOnWatchlist === undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: isOnWatchlist === true }}
      disabled={disabled}
      onPress={() => toggle.mutate({ movie, add: !isOnWatchlist })}
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: theme.borderStrong,
          backgroundColor:
            pressed || isOnWatchlist ? theme.surface : theme.background,
        },
        disabled && styles.disabled,
      ]}
    >
      <Bookmark
        color={theme.text}
        fill={isOnWatchlist ? theme.text : "none"}
        size={iconSize.md}
      />
      <Text style={[styles.label, { color: theme.text }]}>
        {isOnWatchlist ? "On watchlist" : "Add to watchlist"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.lg,
  },
  disabled: {
    opacity: disabledOpacity,
  },
  label: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
