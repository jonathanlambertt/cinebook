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
 * Adds a movie to the watchlist, or removes it once it's there. The bookmark is
 * filled while the movie is on the watchlist. Faded, and can't be pressed,
 * until the watchlist has loaded.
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
    >
      <Bookmark
        color={theme.text}
        fill={isOnWatchlist ? theme.text : "none"}
        size={iconSize.md}
      />
      <Text style={[styles.label, { color: theme.text }]}>
        {isOnWatchlist ? "On watchlist" : "Add to watchlist"}
      </Text>
    </MovieActionButton>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
