import { router } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import Bookmark from "lucide-react-native/icons/bookmark";
import NotebookPen from "lucide-react-native/icons/notebook-pen";
import Star from "lucide-react-native/icons/star";
import Users from "lucide-react-native/icons/users";
import { useEffect, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, TextButton } from "@/components/button";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  iconSize,
  iconStrokeWidth,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type Slide = {
  title: string;
  body: string;
  Icon: LucideIcon;
};

const SLIDES: readonly Slide[] = [
  {
    title: "Log what you watch",
    body: "Keep a diary of every movie you see.",
    Icon: NotebookPen,
  },
  {
    title: "Rate and review",
    body: "Rate each movie and say what you thought.",
    Icon: Star,
  },
  {
    title: "See what friends watch",
    body: "Follow friends, see their ratings and find your next movie.",
    Icon: Users,
  },
  {
    title: "Save movies for later",
    body: "Build a watchlist, and make lists to share.",
    Icon: Bookmark,
  },
];

const LAST_PAGE = SLIDES.length - 1;

/**
 * What Cinebook is, opened from "What is Cinebook?" on the landing screen:
 * slides to swipe or tap through.
 *
 * Account creation isn't built, so "Get started" on the last slide goes
 * straight to Home.
 */
export default function AboutScreen() {
  const { theme } = useTheme();
  const pagerRef = useRef<ScrollViewInstance>(null);
  // Slides are as wide as the pager. Start from the window width so the first
  // frame is right, then follow the pager's measured width.
  const { width: windowWidth } = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState(windowWidth);
  const [page, setPage] = useState(0);
  // The page as of the last scroll event, for the resize effect below.
  const pageRef = useRef(0);
  const isLastPage = page === LAST_PAGE;

  // Keep the current slide in view when the pager is resized (e.g. iPad
  // split view); the scroll offset doesn't follow the new width on its own.
  useEffect(() => {
    pagerRef.current?.scrollTo({
      x: pageRef.current * pageWidth,
      animated: false,
    });
  }, [pageWidth]);

  const handleLayout = (event: LayoutChangeEvent) =>
    setPageWidth(event.nativeEvent.layout.width);

  // The dots follow the slide that fills most of the screen, mid-swipe too.
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    if (layoutMeasurement.width === 0) return;
    const next = Math.round(contentOffset.x / layoutMeasurement.width);
    pageRef.current = Math.min(Math.max(next, 0), LAST_PAGE);
    setPage(pageRef.current);
  };

  const goToPage = (target: number) =>
    pagerRef.current?.scrollTo({ x: target * pageWidth, animated: true });

  // Close back to the landing screen, then replace it, so Back from Home doesn't
  // return to either.
  const handleGetStarted = () => {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace("/home");
  };

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <TopBar />

      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onLayout={handleLayout}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.screen}
      >
        {SLIDES.map(({ title, body, Icon }) => (
          // Each slide scrolls on its own if large text makes it too tall.
          <ScrollView
            key={title}
            style={{ width: pageWidth }}
            contentContainerStyle={styles.slideScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.slide}>
              <View
                aria-hidden
                style={[
                  styles.icon,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Icon
                  color={theme.accent ?? theme.text}
                  size={iconSize["2xl"]}
                  strokeWidth={iconStrokeWidth.thin}
                />
              </View>
              <View style={styles.slideText}>
                <Text
                  accessibilityRole="header"
                  style={[styles.title, { color: theme.text }]}
                >
                  {title}
                </Text>
                <Text style={[styles.body, { color: theme.textMuted }]}>
                  {body}
                </Text>
              </View>
            </View>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View
          accessible
          accessibilityLabel={`Slide ${page + 1} of ${SLIDES.length}`}
          style={styles.dots}
        >
          {SLIDES.map(({ title }, index) => (
            <View
              key={title}
              style={[
                styles.dot,
                index === page && styles.dotCurrent,
                {
                  backgroundColor:
                    index === page
                      ? (theme.accent ?? theme.text)
                      : theme.borderStrong,
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label={isLastPage ? "Get started" : "Next"}
            onPress={isLastPage ? handleGetStarted : () => goToPage(page + 1)}
          />
          {/* Hidden, not removed, on the last slide so nothing above it moves. */}
          <View aria-hidden={isLastPage} style={isLastPage && styles.hidden}>
            <TextButton label="Skip" onPress={() => goToPage(LAST_PAGE)} />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  slideScroll: {
    flexGrow: 1,
    justifyContent: "center",
  },
  slide: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing["2xl"],
  },
  icon: {
    alignSelf: "center",
    padding: spacing["2xl"],
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  slideText: {
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
    textAlign: "center",
  },
  body: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  footer: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  dots: {
    flexDirection: "row",
    alignSelf: "center",
    gap: spacing.sm,
  },
  dot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radius.full,
  },
  dotCurrent: {
    width: spacing.xl,
  },
  actions: {
    gap: spacing.xs,
  },
  hidden: {
    opacity: 0,
    pointerEvents: "none",
  },
});
