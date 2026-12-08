import { router } from "expo-router";
import Bookmark from "lucide-react-native/icons/bookmark";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TextButton } from "@/components/button";
import { Poster } from "@/components/poster";
import {
  fontFamily,
  fontSize,
  iconSize,
  posterAspectRatio,
  posterWidth,
  pressedOpacity,
  radius,
  spacing,
  watchlistStripLength,
} from "@/constants/theme";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { useWatchlist } from "@/hooks/use-watchlist";

type WatchlistStripProps = {
  /** Whose watchlist: the signed-in user's when left out. */
  userId?: string;
  /**
   * Whether the posters and "See all" open anything. False leaves only the
   * posters, to look at (a profile opened during onboarding).
   */
  browsable?: boolean;
};

/**
 * A profile's watchlist: its newest posters in a row that scrolls sideways,
 * how many movies it has, and "See all", which opens the whole watchlist.
 */
export function WatchlistStrip({
  userId,
  browsable = true,
}: WatchlistStripProps) {
  const { theme } = useTheme();
  const { session } = useSession();
  const ownerId = userId ?? session?.user.id;
  const isYours = ownerId === session?.user.id;
  const watchlist = useWatchlist(ownerId);
  const movies = watchlist.data ?? [];
  const whose = isYours ? "your" : "their";

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <View style={styles.title}>
          <Text
            accessibilityRole="header"
            style={[styles.titleText, { color: theme.text }]}
          >
            Watchlist
          </Text>
          {watchlist.data && (
            <Text
              accessibilityLabel={`${movies.length} movies`}
              style={[styles.count, { color: theme.textMuted }]}
            >
              {movies.length.toLocaleString("en-US")}
            </Text>
          )}
        </View>
        {browsable && movies.length > 0 && ownerId !== undefined && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`See all of ${whose} watchlist`}
            hitSlop={spacing.sm}
            onPress={() =>
              router.push({
                pathname: "/user/[id]/watchlist",
                params: { id: ownerId },
              })
            }
            style={styles.seeAll}
          >
            {({ pressed }) => {
              const color = pressed ? theme.textSubtle : theme.textMuted;
              return (
                <>
                  <Text style={[styles.seeAllText, { color }]}>See all</Text>
                  <ChevronRight color={color} size={iconSize.sm} />
                </>
              );
            }}
          </Pressable>
        )}
      </View>

      {movies.length > 0 ? (
        <FlatList
          horizontal
          data={movies.slice(0, watchlistStripLength)}
          keyExtractor={(movie) => String(movie.id)}
          renderItem={({ item: movie }) => (
            <Pressable
              accessibilityRole={browsable ? "button" : "image"}
              accessibilityLabel={movie.title}
              disabled={!browsable}
              onPress={() =>
                router.push({
                  pathname: "/movie/[id]",
                  params: { id: movie.id },
                })
              }
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Poster posterPath={movie.posterPath} />
            </Pressable>
          )}
          showsHorizontalScrollIndicator={false}
          // Posters scroll out to the screen's edges, but start lined up with
          // the rest of the profile.
          style={styles.strip}
          contentContainerStyle={styles.stripContent}
        />
      ) : watchlist.isError ? (
        <View style={styles.message}>
          <Text style={[styles.messageText, { color: theme.textMuted }]}>
            {`Couldn't load ${whose} watchlist.`}
          </Text>
          <TextButton label="Try again" onPress={() => watchlist.refetch()} />
        </View>
      ) : watchlist.isPending ? (
        <View style={styles.message}>
          <ActivityIndicator color={theme.textMuted} />
        </View>
      ) : !isYours ? (
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          Nothing on their watchlist yet.
        </Text>
      ) : (
        // An empty poster slot, where the first movie will go, with a note
        // beside it. Poster-sized, so the profile doesn't move when it fills.
        <View style={styles.empty}>
          <View
            aria-hidden
            style={[styles.emptySlot, { borderColor: theme.borderStrong }]}
          >
            <Bookmark color={theme.textSubtle} size={iconSize.lg} />
          </View>
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            Movies you add to your watchlist will show up here.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm,
  },
  titleText: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.semibold,
  },
  count: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
    fontVariant: ["tabular-nums"],
  },
  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  seeAllText: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
  // Reaches past the profile's side padding (spacing.md), out to the screen's
  // edges.
  strip: {
    marginHorizontal: -spacing.md,
  },
  stripContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  pressed: {
    opacity: pressedOpacity,
  },
  // As tall as the strip, so the profile doesn't jump when the posters load.
  message: {
    minHeight: posterWidth.sm / posterAspectRatio,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  empty: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  emptySlot: {
    width: posterWidth.sm,
    aspectRatio: posterAspectRatio,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderStyle: "dashed",
    borderRadius: radius.sm,
  },
  emptyText: {
    flex: 1,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
