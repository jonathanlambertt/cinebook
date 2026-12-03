import { useInfiniteQuery } from "@tanstack/react-query";

import {
  type ActivityCursor,
  type ActivityEvent,
  getActivity,
} from "@/lib/activity";

/**
 * The query key of the Activity feed. Signing out clears the query cache, so it
 * needs no user id.
 */
export const activityKey = ["activity"];

/**
 * The signed-in user's Activity feed, newest first, a page at a time: `data`
 * is every event loaded so far, and fetchNextPage loads older ones.
 */
export function useActivityFeed() {
  return useInfiniteQuery({
    queryKey: activityKey,
    queryFn: ({ pageParam, signal }) => getActivity(pageParam, signal),
    initialPageParam: null as ActivityCursor | null,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    select: (data) => uniqueById(data.pages.flatMap((page) => page.events)),
  });
}

/**
 * The events without repeats. Pages start where the last one ended, so there
 * shouldn't be any, but a repeat would break the list's keys.
 */
function uniqueById(events: ActivityEvent[]): ActivityEvent[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    if (seen.has(event.id)) return false;
    seen.add(event.id);
    return true;
  });
}
