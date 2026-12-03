import Bookmark from "lucide-react-native/icons/bookmark";
import { StyleSheet, Text } from "react-native";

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
import { useIsOnWatchlist, useToggleWatchlist } from "@/hooks/use-watchlist";
import type { Movie } from "@/lib/tmdb";

type WatchlistButtonProps = {
  movie: Movie;
};

/**
 * Adds a movie to the watchlist, or removes it once it's there. Reads
 * "Watchlist", then "On watchlist" with the bookmark filled in. Faded, and
 * can't be pressed, until the watchlist has loaded. Signed out, it reads
 * "Watchlist" and asks them to sign up first.
 */
export function WatchlistButton({ movie }: WatchlistButtonProps) {
  const { session } = useSession();
  return session ? (
    <SignedInWatchlistButton movie={movie} />
  ) : (
    <SignedOutWatchlistButton />
  );
}

/** "Watchlist", which opens the join sheet. Loads nothing, since there's none. */
function SignedOutWatchlistButton() {
  const { theme } = useTheme();

  return (
    <MovieActionButton
      onPress={() => openJoin("watchlist")}
      accessibilityLabel="Add to watchlist"
    >
      <Bookmark color={theme.text} size={iconSize.md} />
      <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>
        Watchlist
      </Text>
    </MovieActionButton>
  );
}

function SignedInWatchlistButton({ movie }: WatchlistButtonProps) {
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
