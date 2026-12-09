import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import { PosterWall } from "@/components/poster-wall";
import { Wordmark } from "@/components/wordmark";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  posterWall,
  spacing,
} from "@/constants/theme";
import { useTrendingMovies } from "@/hooks/use-movies";
import { useTheme } from "@/hooks/use-theme";

/**
 * The first screen: this week's trending posters drifting across the top,
 * fading into the background just above the wordmark and tagline, with the
 * buttons along the bottom within reach of a thumb. Until the posters arrive,
 * or if they can't, a vignette that darkens toward the edges. Get started
 * opens sign-up, Sign in opens sign-in, and "Just looking? Browse movies"
 * opens the tabs without an account. Only shown when signed out.
 */
export default function LandingScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const trending = useTrendingMovies();
  const movies =
    trending.data?.filter((movie) => movie.posterPath !== null) ?? [];
  const showWall = movies.length > 0;

  // The wall reaches down to the wordmark, wherever the text and buttons put
  // it, but never less than this. With large text, everything starts below
  // it and scrolls, so no text sits on the posters.
  const minWallHeight = window.height * posterWall.minHeightRatio;
  const [textTop, setTextTop] = useState(minWallHeight);
  const wallHeight = Math.max(minWallHeight, textTop);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {!showWall && (
        <Animated.View
          exiting={FadeOut.duration(posterWall.fadeInMs)}
          style={[styles.fill, { backgroundImage: theme.vignette }]}
        />
      )}
      {/* Scrolls only if large text makes it too tall for the screen. */}
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: minWallHeight,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {showWall && (
          <Animated.View
            entering={FadeIn.duration(posterWall.fadeInMs)}
            style={[styles.wall, { height: wallHeight }]}
          >
            <PosterWall movies={movies} height={wallHeight} />
            {/* Behind the status bar, so it stays readable. */}
            <View
              style={[
                styles.fadeTop,
                {
                  height: insets.top + spacing.xl,
                  backgroundImage: theme.wallFadeTop,
                },
              ]}
            />
            <View
              style={[styles.fadeBottom, { backgroundImage: theme.wallFade }]}
            />
          </Animated.View>
        )}
        <View
          // From the top of the scroll view's content, padding included.
          onLayout={(event) => setTextTop(event.nativeEvent.layout.y)}
          style={styles.content}
        >
          <View style={styles.hero}>
            <Wordmark />
            <Text style={[styles.tagline, { color: theme.textMuted }]}>
              Rate, log, and share your movie taste with friends.
            </Text>
          </View>
          <View style={styles.actions}>
            <PrimaryButton
              label="Get started"
              onPress={() => router.push("/sign-up")}
            />
            <SecondaryButton
              label="Sign in"
              onPress={() => router.push("/sign-in")}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Browse movies"
              // In place of this screen, so the tabs are the first screen and
              // there's nothing to go back to.
              onPress={() => router.replace("/search")}
              style={styles.browse}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.browseText,
                    { color: pressed ? theme.textSubtle : theme.textMuted },
                  ]}
                >
                  Just looking?{" "}
                  <Text
                    style={[
                      styles.browseLink,
                      { color: pressed ? theme.textSubtle : theme.text },
                    ]}
                  >
                    Browse movies
                  </Text>
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  wall: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  fadeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  // The wall's lower half, clear at the top and solid by the bottom.
  fadeBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  // At the bottom of the screen, below the posters.
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.xl,
  },
  hero: {
    alignItems: "center",
    gap: spacing.md,
  },
  tagline: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  actions: {
    gap: spacing.md,
  },
  browse: {
    alignSelf: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  browseText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  browseLink: {
    fontFamily: fontFamily.semibold,
  },
});
