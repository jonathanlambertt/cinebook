import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Backdrop } from "@/components/backdrop";
import { BackdropBackButton } from "@/components/backdrop-back-button";
import { TextButton } from "@/components/button";
import { ExpandableText } from "@/components/expandable-text";
import { LogButton } from "@/components/log-button";
import { Poster } from "@/components/poster";
import { RatingButton } from "@/components/rating-button";
import { SectionHeading } from "@/components/section-heading";
import { WatchlistButton } from "@/components/watchlist-button";
import {
  descriptionLines,
  fontFamily,
  fontSize,
  lineHeight,
  maxContentWidth,
  posterOverlap,
  radius,
  spacing,
  statusBarStyle,
} from "@/constants/theme";
import { useMovieDetails } from "@/hooks/use-movies";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { loadErrorMessage } from "@/lib/error-message";
import { formatYearAndRuntime } from "@/lib/format";
import type { MovieDetails } from "@/lib/tmdb";

const MAX_GENRES = 2;

/**
 * A movie's details, opened from a search result or a poster grid: its backdrop
 * along the top, with the poster overlapping it, then its description, cut off
 * after a few lines until expanded. Below that are the actions: logging the
 * movie, the main one, then rating it and adding it to the watchlist, side by
 * side. Signed out, rating is the main one instead, since it works without an
 * account. Then the cast's names, in a row that scrolls sideways.
 */
export default function MovieScreen() {
  const { scheme, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<"/movie/[id]">();
  const { data: movie, error, isError, refetch } = useMovieDetails(Number(id));

  // Once per opening, when the movie has loaded: coming back from the rate
  // screen doesn't count again.
  const movieId = movie?.id;
  const movieTitle = movie?.title;
  useEffect(() => {
    if (movieId !== undefined && movieTitle !== undefined) {
      track("Movie Viewed", { movie_id: movieId, movie_title: movieTitle });
    }
  }, [movieId, movieTitle]);

  // The status bar is light over the backdrop, and follows the theme once the
  // backdrop has scrolled out from behind it.
  const [backdropHeight, setBackdropHeight] = useState(Infinity);
  const [isPastBackdrop, setIsPastBackdrop] = useState(false);

  const handleBackdropLayout = (event: LayoutChangeEvent) =>
    setBackdropHeight(event.nativeEvent.layout.height);
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIsPastBackdrop(
      event.nativeEvent.contentOffset.y > backdropHeight - insets.top,
    );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          statusBarStyle: isPastBackdrop ? statusBarStyle[scheme] : "light",
        }}
      />
      {/* Before the content, so screen readers reach it first. */}
      <BackdropBackButton />
      <ScrollView
        // Overscrolling would show a gap above the backdrop.
        bounces={false}
        overScrollMode="never"
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      >
        <View onLayout={handleBackdropLayout}>
          <Backdrop backdropPath={movie?.backdropPath ?? null} />
        </View>
        {movie ? (
          <Details movie={movie} />
        ) : isError ? (
          <View style={styles.message}>
            <Text style={[styles.messageText, { color: theme.textMuted }]}>
              {loadErrorMessage(error, "this movie")}
            </Text>
            <TextButton label="Try again" onPress={() => refetch()} />
          </View>
        ) : (
          <View style={styles.message}>
            <ActivityIndicator color={theme.textMuted} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Details({ movie }: { movie: MovieDetails }) {
  const { theme } = useTheme();
  const { session } = useSession();
  const genres = movie.genres.slice(0, MAX_GENRES).join(", ");

  return (
    <View style={styles.content}>
      <View style={styles.header}>
        <View style={styles.poster}>
          <Poster posterPath={movie.posterPath} size="lg" />
        </View>
        <View style={styles.heading}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: theme.text }]}
          >
            {movie.title}
          </Text>
          <Text style={[styles.info, { color: theme.textMuted }]}>
            {formatYearAndRuntime(movie.releaseDate, movie.runtime)}
          </Text>
          {genres.length > 0 && (
            <Text style={[styles.info, { color: theme.textSubtle }]}>
              {genres}
            </Text>
          )}
        </View>
      </View>
      {movie.description ? (
        <ExpandableText
          text={movie.description}
          lines={descriptionLines}
          style={[styles.description, { color: theme.text }]}
        />
      ) : (
        <Text style={[styles.description, { color: theme.textMuted }]}>
          No description available.
        </Text>
      )}
      {session ? (
        <View style={styles.actions}>
          <LogButton movieId={movie.id} />
          <View style={styles.actionRow}>
            <RatingButton movieId={movie.id} />
            <WatchlistButton movie={movie} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <RatingButton movieId={movie.id} />
          <View style={styles.actionRow}>
            <LogButton movieId={movie.id} />
            <WatchlistButton movie={movie} />
          </View>
        </View>
      )}
      {/* Set further apart than the parts above, as a section. */}
      {movie.cast.length > 0 && (
        <View style={styles.section}>
          <SectionHeading title="Cast" />
          <ScrollView
            horizontal
            accessibilityRole="list"
            showsHorizontalScrollIndicator={false}
            // Names scroll out to the screen's edges, but start lined up
            // with the rest of the screen.
            style={styles.castStrip}
            contentContainerStyle={styles.castContent}
          >
            {movie.cast.map((name, index) => (
              <View
                // Two cast members can share a name.
                key={`${index}-${name}`}
                style={[styles.castMember, { backgroundColor: theme.surface }]}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.castName, { color: theme.text }]}
                >
                  {name}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.lg * 2,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  poster: {
    marginTop: -posterOverlap,
  },
  // Starts below the backdrop, so a long title grows down, not over the image.
  heading: {
    flex: 1,
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.bold,
  },
  info: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
  },
  description: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    lineHeight: lineHeight.md,
  },
  actions: {
    gap: spacing.md,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  section: {
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  // Reaches past the screen's side padding (spacing.lg), out to its edges.
  castStrip: {
    marginHorizontal: -spacing.lg,
  },
  castContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  castMember: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
  },
  castName: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.medium,
  },
  message: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
});
