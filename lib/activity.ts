/**
 * The Activity feed, from the `activity_feed` database function: what the
 * people you follow log, rate, add to their watchlists and follow, who follows
 * you, and who joined from your profile link, newest first.
 */

import type { PersonSummary } from "@/lib/profile";
import { supabase } from "@/lib/supabase";
import type { Movie } from "@/lib/tmdb";

/** What a log event's id starts with, before the log's own id. */
const LOG_ID_PREFIX = "log:";

/** How many events each page of the feed has. */
const PAGE_SIZE = 30;

type EventBase = {
  /** Unique in the feed. */
  id: string;
  /** When, as the database's timestamp: read it with parseTimestamp. */
  occurredAt: string;
  /** Who did it. */
  actor: PersonSummary;
};

export type ActivityEvent = EventBase &
  (
    | {
        /** They logged a movie. */
        kind: "log";
        logId: string;
        movie: Movie;
        /** The log's rating, from 1 to 10. */
        rating: number | null;
      }
    | {
        /** They rated a movie without logging it. */
        kind: "rating";
        movie: Movie;
        rating: number;
      }
    | {
        /** They added a movie to their watchlist. */
        kind: "watchlist";
        movie: Movie;
      }
    | {
        /** They followed someone, maybe you. */
        kind: "follow";
        target: PersonSummary;
      }
    | {
        /** They made an account from your profile link (an invite). */
        kind: "joined";
      }
  );

/**
 * Where the next page starts: the last event's time and id. The time stays the
 * database's string, since a `Date` would drop its microseconds and repeat or
 * skip events.
 */
export type ActivityCursor = { at: string; id: string };

export type ActivityPage = {
  events: ActivityEvent[];
  /** Null on the last page. */
  nextCursor: ActivityCursor | null;
};

/** One page of the feed: the newest, or those before `cursor`. */
export async function getActivity(
  cursor: ActivityCursor | null,
  signal: AbortSignal,
): Promise<ActivityPage> {
  const { data, error } = await supabase
    .rpc("activity_feed", {
      before_at: cursor?.at,
      before_id: cursor?.id,
      page_size: PAGE_SIZE,
    })
    .abortSignal(signal);

  if (error) throw error;

  const events: ActivityEvent[] = [];
  for (const row of data) {
    const base: EventBase = {
      id: row.id,
      occurredAt: row.occurred_at,
      actor: {
        id: row.actor_id,
        username: row.actor_username,
        displayName: row.actor_display_name,
      },
    };
    // Only the columns for the row's kind are filled in, whatever the
    // generated types say.
    const movie: Movie = {
      id: row.film_id,
      title: row.film_title,
      posterPath: row.film_poster_path,
      releaseDate: row.film_release_date,
    };
    const rating: number | null = row.rating;

    switch (row.kind) {
      case "log":
        events.push({
          ...base,
          kind: "log",
          logId: row.id.slice(LOG_ID_PREFIX.length),
          movie,
          rating,
        });
        break;
      case "rating":
        if (rating !== null) {
          events.push({ ...base, kind: "rating", movie, rating });
        }
        break;
      case "watchlist":
        events.push({ ...base, kind: "watchlist", movie });
        break;
      case "follow":
        events.push({
          ...base,
          kind: "follow",
          target: {
            id: row.target_id,
            username: row.target_username,
            displayName: row.target_display_name,
          },
        });
        break;
      case "joined":
        events.push({ ...base, kind: "joined" });
        break;
      // Kinds this version of the app doesn't know are left out.
    }
  }

  // The cursor comes from the last row returned, even one left out above.
  const last = data[data.length - 1];
  return {
    events,
    nextCursor:
      data.length === PAGE_SIZE && last
        ? { at: last.occurred_at, id: last.id }
        : null,
  };
}
