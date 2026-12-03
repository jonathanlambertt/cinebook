import Bookmark from "lucide-react-native/icons/bookmark";
import { StyleSheet, Text } from "react-native";

import { MovieActionButton } from "@/components/movie-action-button";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useIsOnWatchlist, useToggleWatchlist } from "@/hooks/use-watchlist";
import type { Movie } from "@/lib/tmdb";

type WatchlistButtonProps = {
  movie: Movie;
};

/**
 * Adds a movie to the watchlist, or removes it once it's there. Reads
 * "Watchlist", then "On watchlist" with the bookmark filled in. Faded, and
 * can't be pressed, until the watchlist has loaded.
 */
export function WatchlistButton({ movie }: WatchlistButtonProps) {
  const { theme } = useTheme();
  const isOnWatchlist = useIsOnWatchlist(movie.id);
  const toggle = useToggleWatchlist();

  return (
    <MovieActionButton
      selected={isOnWatchlist === true}
      disabled={isOnWatchlist === undefined}
      onPress={() => toggle.mutate({ movie, add: !isOnWatchlist })}
      // "Watchlist" alone doesn't say what pressing it does.
      accessibilityLabel={isOnWatchlist ? "On watchlist" : "Add to watchlist"}
      accessibilityHint={
        isOnWatchlist ? "Removes it from your watchlist" : undefined
      }
    >
      <Bookmark
        color={theme.text}
        fill={isOnWatchlist ? theme.text : "none"}
        size={iconSize.md}
      />
      <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>
        {isOnWatchlist ? "On watchlist" : "Watchlist"}
      </Text>
    </MovieActionButton>
  );
}

const styles = StyleSheet.create({
  // Shrinks to fit a narrow button, ending in "…", rather than overflowing it.
  label: {
    flexShrink: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
