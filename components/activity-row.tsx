import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { Poster } from "@/components/poster";
import {
  fontFamily,
  fontSize,
  posterAspectRatio,
  posterWidth,
  pressedOpacity,
  spacing,
} from "@/constants/theme";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import type { ActivityEvent } from "@/lib/activity";
import { formatTimeAgo, parseTimestamp } from "@/lib/dates";
import { nameOf } from "@/lib/profile";
import { MAX_RATING, RATING_WORDS } from "@/lib/rating-scale";

type ActivityRowProps = {
  event: ActivityEvent;
};

/**
 * One sentence's parts: plain words (the verbs, in a softer color), and names
 * or titles in bold.
 */
type Part = { text: string; bold?: boolean };

/** What happened, as a sentence, e.g. "Alex watched Dune". */
function sentenceOf(event: ActivityEvent, yourId: string | undefined): Part[] {
  const actor = { text: nameOf(event.actor), bold: true };
  switch (event.kind) {
    case "log":
    case "rating": {
      const verb = event.kind === "log" ? " watched " : " rated ";
      return [actor, { text: verb }, { text: event.movie.title, bold: true }];
    }
    // Added it to their watchlist, said shortly.
    case "watchlist":
      return [
        actor,
        { text: " saved " },
        { text: event.movie.title, bold: true },
      ];
    case "joined":
      return [actor, { text: " joined Cinebook from your link" }];
    case "follow":
      if (event.target.id === yourId) {
        return [actor, { text: " followed you" }];
      }
      return [
        actor,
        { text: " followed " },
        { text: nameOf(event.target), bold: true },
      ];
  }
}

/** Opens someone's profile. */
function openProfile(id: string) {
  router.push({ pathname: "/user/[id]", params: { id } });
}

/**
 * Something in the Activity feed: who did it, what they did as a sentence, how
 * long ago, the rating for a log or a rating (e.g. "8/10"), and the movie's
 * poster. Tapping it opens the movie, or for a log its page, with any review,
 * or for a follow the person followed (or
 * the follower, when it was you), or for someone who joined from your link,
 * them. Tapping the avatar opens the profile of whoever did it.
 */
export function ActivityRow({ event }: ActivityRowProps) {
  const { theme } = useTheme();
  const { session } = useSession();
  const yourId = session?.user.id;
  const parts = sentenceOf(event, yourId);
  const timeAgo = formatTimeAgo(parseTimestamp(event.occurredAt));
  const movie =
    event.kind === "follow" || event.kind === "joined" ? null : event.movie;
  const rating =
    event.kind === "log" || event.kind === "rating" ? event.rating : null;

  const handlePress = () => {
    if (event.kind === "joined") {
      openProfile(event.actor.id);
    } else if (event.kind === "log") {
      router.push({ pathname: "/entry/[id]", params: { id: event.logId } });
    } else if (event.kind !== "follow") {
      router.push({ pathname: "/movie/[id]", params: { id: event.movie.id } });
    } else if (event.target.id === yourId) {
      openProfile(event.actor.id);
    } else {
      openProfile(event.target.id);
    }
  };

  const accessibilityLabel = [
    parts.map((part) => part.text).join(""),
    rating !== null &&
      `rated ${rating} out of ${MAX_RATING}, ${RATING_WORDS[rating]}`,
    timeAgo === "now" ? "just now" : timeAgo,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${nameOf(event.actor)}'s profile`}
        hitSlop={spacing.xs}
        onPress={() => openProfile(event.actor.id)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Avatar
          displayName={event.actor.displayName}
          username={event.actor.username}
          size="sm"
        />
      </Pressable>
      <View style={styles.text}>
        <Text style={[styles.sentence, { color: theme.text }]}>
          {parts.map((part, index) => (
            <Text
              // The parts never change order.
              key={index}
              style={
                part.bold
                  ? styles.bold
                  : [styles.plain, { color: theme.textMuted }]
              }
            >
              {part.text}
            </Text>
          ))}
        </Text>
        <View style={styles.meta}>
          <Text style={[styles.time, { color: theme.textMuted }]}>
            {timeAgo}
          </Text>
          {rating !== null && (
            <Text style={[styles.rating, { color: theme.text }]}>
              {rating}
              <Text style={[styles.ratingScale, { color: theme.textSubtle }]}>
                {`/${MAX_RATING}`}
              </Text>
            </Text>
          )}
        </View>
      </View>
      {movie && <Poster posterPath={movie.posterPath} size="xs" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Like a diary row: padded to line up with the screen title, while the
  // pressed background and the dividers between rows run the full width.
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    // As tall as with a poster, so events without one (follows) match.
    minHeight: posterWidth.xs / posterAspectRatio + spacing.md * 2,
    gap: spacing.md,
  },
  pressed: {
    opacity: pressedOpacity,
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  sentence: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  plain: {
    fontFamily: fontFamily.regular,
  },
  bold: {
    fontFamily: fontFamily.semibold,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  time: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  rating: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.bold,
    fontVariant: ["tabular-nums"],
  },
  ratingScale: {
    fontFamily: fontFamily.regular,
  },
});
