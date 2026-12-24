/**
 * The Activity feed, from the `activity_feed` database function: what the
 * people you follow log (with the start of any review), rate, add to their
 * watchlists and follow, who follows you, and who joined from your profile
 * link, newest first. Movies someone adds to their watchlist less than an hour
 * apart are one event, and so are people who follow you less than a day apart.
 */

import type { Json } from "@/lib/database.types";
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
        /** The first 300 characters of its review, if it has one. */
        review: string | null;
      }
    | {
        /** They rated a movie without logging it. */
        kind: "rating";
        movie: Movie;
        rating: number;
      }
    | {
        /** They added one or more movies to their watchlist in a sitting. */
        kind: "watchlist";
        /** The newest of them. */
        movie: Movie;
        /** How many there are. */
        movieCount: number;
        /** The posters of the newest few (3 at most), newest first. */
        posterPaths: (string | null)[];
      }
    | {
        /** They followed someone, maybe you. */
        kind: "follow";
        target: PersonSummary;
        /**
         * How many people followed you, when it was you: the actor is the
         * newest of them. Otherwise 1.
         */
        followerCount: number;
        /** The newest few besides the actor (3 at most), newest first. */
        otherFollowers: PersonSummary[];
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

/** The people in the function's `other_actors`, which is JSON, or null. */
function toPeople(json: Json): PersonSummary[] {
  if (!Array.isArray(json)) return [];
  const people = json as {
    id: string;
    username: string | null;
    display_name: string | null;
  }[];
  return people.map((person) => ({
    id: person.id,
    username: person.username,
    displayName: person.display_name,
  }));
}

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
    const review: string | null = row.review ?? null;

    switch (row.kind) {
      case "log":
        events.push({
          ...base,
          kind: "log",
          logId: row.id.slice(LOG_ID_PREFIX.length),
          movie,
          rating,
          review,
        });
        break;
      case "rating":
        if (rating !== null) {
          events.push({ ...base, kind: "rating", movie, rating });
        }
        break;
      case "watchlist":
        events.push({
          ...base,
          kind: "watchlist",
          movie,
          movieCount: row.film_count,
          posterPaths: row.film_poster_paths,
        });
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
          followerCount: row.actor_count ?? 1,
          otherFollowers: toPeople(row.other_actors),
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
