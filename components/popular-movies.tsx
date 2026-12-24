import { router } from "expo-router";
import { Fragment } from "react";
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TextButton } from "@/components/button";
import { GuestRatingsCard } from "@/components/guest-ratings-card";
import { GridPoster } from "@/components/poster-grid";
import { PosterStrip } from "@/components/poster-strip";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  posterAspectRatio,
  posterGrid,
  posterWidth,
  radius,
  recommendations,
  spacing,
} from "@/constants/theme";
import { shuffledForLaunch, useTrendingMovies } from "@/hooks/use-movies";
import { useRecommendations } from "@/hooks/use-recommendations";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { loadErrorMessage } from "@/lib/error-message";
import type { Movie } from "@/lib/tmdb";

const { columns, gap } = posterGrid.lg;
const { strips, stripLength, minStripLength, popularRowsBetween } =
  recommendations;

/** Splits a list into lists of `size`. The last can be shorter. */
function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );
}

/**
 * Search until you type: this week's most popular movies, as a grid of posters
 * in a different order each time the app launches, with two "You might like"
 * strips between its rows once there's something to base them on. Signed out,
 * it starts with the ratings they can make without an account.
 */
export function PopularMovies() {
  const { theme } = useTheme();
  const { session } = useSession();
  const trending = useTrendingMovies();
  // TMDB sends 20. Only whole rows are shown, so the grid doesn't end on a
  // half-empty one.
  const rows = chunk(shuffledForLaunch(trending.data ?? []), columns).filter(
    (row) => row.length === columns,
  );
  const { picks, loading } = useRecommendations(
    rows.flat().map((movie) => movie.id),
  );
  const pickStrips = chunk(picks, stripLength)
    .slice(0, strips)
    .filter((strip) => strip.length >= minStripLength);
  // While they load for the first time, blank strips hold their place.
  const stripCount = loading ? strips : pickStrips.length;

  // With no strips, one grid under one heading.
  const sections =
    stripCount > 0 ? chunk(rows, popularRowsBetween) : [rows];

  return (
    <ScrollView
      // The search bar above can be focused.
      keyboardDismissMode="on-drag"
      // Otherwise the first tap on a poster only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      style={styles.list}
      contentContainerStyle={styles.content}
    >
      {!session && <GuestRatingsCard />}
      {rows.length > 0 ? (
        sections.map((sectionRows, index) => (
          <Fragment key={index}>
            <View style={styles.section}>
              <Heading
                title={
                  index === 0 ? "Popular this week" : "More popular this week"
                }
              />
              <View style={styles.grid}>
                {sectionRows.map((row) => (
                  <View key={row[0].id} style={styles.row}>
                    {row.map((movie) => (
                      <GridPoster key={movie.id} movie={movie} />
                    ))}
                  </View>
                ))}
              </View>
            </View>
            {index < stripCount && (
              <View style={styles.section}>
                <Heading title="You might like" />
                {loading ? (
                  <BlankStrip />
                ) : (
                  <PosterStrip
                    movies={pickStrips[index]}
                    onSelect={(movie, place) =>
                      openPick(movie, index * stripLength + place + 1)
                    }
                  />
                )}
              </View>
            )}
          </Fragment>
        ))
      ) : trending.isError ? (
        <View style={styles.message}>
          <Text style={[styles.messageText, { color: theme.textMuted }]}>
            {loadErrorMessage(trending.error, "popular movies")}
          </Text>
          <TextButton label="Try again" onPress={() => trending.refetch()} />
        </View>
      ) : trending.isPending ? (
        <View style={styles.message}>
          <ActivityIndicator color={theme.textMuted} />
        </View>
      ) : null}
    </ScrollView>
  );
}

function openPick(movie: Movie, position: number) {
  // So the search bar doesn't keep focus behind the movie's screen.
  Keyboard.dismiss();
  track("Recommendation Opened", { movie_id: movie.id, position });
  router.push({ pathname: "/movie/[id]", params: { id: movie.id } });
}

function Heading({ title }: { title: string }) {
  const { theme } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={[styles.heading, { color: theme.text }]}
    >
      {title}
    </Text>
  );
}

/** As tall as a PosterStrip, so nothing moves when its posters arrive. */
function BlankStrip() {
  const { theme } = useTheme();
  return (
    <View aria-hidden style={styles.blankStrip}>
      {Array.from({ length: stripLength }, (_, i) => (
        <View
          key={i}
          style={[styles.blankPoster, { backgroundColor: theme.poster }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width, so the posters
    // line up with the screen's header.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  heading: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  grid: {
    gap,
  },
  row: {
    flexDirection: "row",
    gap,
  },
  blankStrip: {
    flexDirection: "row",
    gap: spacing.sm,
    // Out to the screen's edge, like the strip.
    marginRight: -spacing.md,
    overflow: "hidden",
  },
  blankPoster: {
    width: posterWidth.sm,
    aspectRatio: posterAspectRatio,
    borderRadius: radius.sm,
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
