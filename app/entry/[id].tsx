import { router, useLocalSearchParams } from "expo-router";
import Ellipsis from "lucide-react-native/icons/ellipsis";
import Repeat from "lucide-react-native/icons/repeat";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { TextButton } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { LogMessage } from "@/components/log-message";
import { Poster } from "@/components/poster";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  iconSize,
  lineHeight,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import { useLogMenu } from "@/hooks/use-log-menu";
import { useLog } from "@/hooks/use-logs";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { formatWatchedOn, parseISODate } from "@/lib/dates";
import { type LogEntry, LogUnavailableError } from "@/lib/logs";
import { nameOf } from "@/lib/profile";
import { MAX_RATING, RATING_WORDS } from "@/lib/rating-scale";

/**
 * One log, yours or anyone's: the movie, its rating, the day it was watched,
 * whether it was a rewatch, and the whole review. Opened from a diary, or from
 * Activity when someone you follow logs a movie. Its "more" button edits or
 * deletes your own, or reports someone else's review.
 */
export default function EntryScreen() {
  const { id } = useLocalSearchParams<"/entry/[id]">();
  const { theme } = useTheme();
  const log = useLog(id);

  return (
    // Covers the tab bar, so it keeps the bottom inset too.
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      {/* The error is checked before the data, which a refetch that fails
          keeps. */}
      {log.data && !(log.error instanceof LogUnavailableError) ? (
        <Entry entry={log.data} />
      ) : (
        <>
          <TopBar />
          <LogMessage error={log.error} onRetry={() => log.refetch()} />
        </>
      )}
    </SafeAreaView>
  );
}

/** "Watched today", or e.g. "Watched Mon, Jul 21". */
function watchedSentence(watchedOn: string): string {
  const day = formatWatchedOn(parseISODate(watchedOn));
  return day === "Today" || day === "Yesterday"
    ? `Watched ${day.toLowerCase()}`
    : `Watched ${day}`;
}

function Entry({ entry }: { entry: LogEntry }) {
  const { theme } = useTheme();
  const { session } = useSession();
  const { movie, owner, rating, isRewatch, review } = entry;
  const isYours = owner.id === session?.user.id;
  const year = movie.releaseDate?.slice(0, 4) ?? "Release date unknown";
  const openMenu = useLogMenu({
    logId: entry.id,
    movieId: movie.id,
    movieTitle: movie.title,
    ownerId: owner.id,
    isYours,
  });

  return (
    <>
      <TopBar
        action={
          // Someone else's log with no review has nothing to report.
          (isYours || review !== null) && (
            <IconButton icon={Ellipsis} label="More options" onPress={openMenu} />
          )
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {!isYours && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${nameOf(owner)}'s profile`}
            onPress={() =>
              router.push({ pathname: "/user/[id]", params: { id: owner.id } })
            }
            style={({ pressed }) => [
              styles.link,
              pressed && { backgroundColor: theme.surface },
            ]}
          >
            <Avatar
              displayName={owner.displayName}
              username={owner.username}
              size="sm"
            />
            <Text
              numberOfLines={1}
              style={[styles.owner, { color: theme.text }]}
            >
              {nameOf(owner)}
            </Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${movie.title}, ${year}`}
          accessibilityHint="Opens the movie"
          onPress={() =>
            router.push({ pathname: "/movie/[id]", params: { id: movie.id } })
          }
          style={({ pressed }) => [
            styles.link,
            pressed && { backgroundColor: theme.surface },
          ]}
        >
          <Poster posterPath={movie.posterPath} />
          <View style={styles.movieText}>
            <Text style={[styles.title, { color: theme.text }]}>
              {movie.title}
            </Text>
            <Text style={[styles.detail, { color: theme.textMuted }]}>
              {year}
            </Text>
          </View>
        </Pressable>

        <View style={styles.details}>
          {(rating !== null || isRewatch) && (
            <View style={styles.ratingRow}>
              {rating !== null && (
                <Text
                  accessibilityLabel={`Rated ${rating} out of ${MAX_RATING}, ${RATING_WORDS[rating]}`}
                  style={[styles.rating, { color: theme.text }]}
                >
                  {rating}
                  <Text
                    style={[styles.ratingScale, { color: theme.textSubtle }]}
                  >
                    {`/${MAX_RATING}`}
                  </Text>
                </Text>
              )}
              {isRewatch && (
                <View style={styles.rewatch}>
                  <Repeat color={theme.textMuted} size={iconSize.sm} />
                  <Text style={[styles.detail, { color: theme.textMuted }]}>
                    Rewatch
                  </Text>
                </View>
              )}
            </View>
          )}
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            {watchedSentence(entry.watchedOn)}
          </Text>
        </View>

        {review !== null ? (
          <Text style={[styles.review, { color: theme.text }]}>{review}</Text>
        ) : (
          isYours && (
            <TextButton
              label="Add a review"
              onPress={() =>
                router.push({
                  pathname: "/edit-log/[id]",
                  params: { id: entry.id },
                })
              }
            />
          )
        )}
      </ScrollView>
    </>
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  // The owner and the movie, which open their own screens. The pressed
  // background reaches past them, so they stay lined up with the text.
  link: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    margin: -spacing.sm,
    borderRadius: radius.md,
    gap: spacing.md,
  },
  owner: {
    flex: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  movieText: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.bold,
  },
  detail: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  details: {
    gap: spacing.xs,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  rating: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  ratingScale: {
    fontFamily: fontFamily.regular,
  },
  rewatch: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  review: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    lineHeight: lineHeight.md,
  },
});
