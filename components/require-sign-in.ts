import { router } from "expo-router";

import { track } from "@/lib/analytics";

/**
 * Something a signed-out person tried that needs an account. `rate` is rating
 * more movies than a guest can, and `save_ratings` keeping the ones they've
 * rated.
 */
export type JoinAction = "log" | "rate" | "save_ratings" | "watchlist";

/**
 * Opens the join sheet, which asks a signed-out person to sign up or sign in
 * to do `action`. From another modal, `replace` opens it in that one's place.
 */
export function openJoin(action: JoinAction, { replace = false } = {}) {
  track("Join Prompt Viewed", { action });
  const href = { pathname: "/join", params: { action } } as const;
  if (replace) {
    router.replace(href);
  } else {
    router.push(href);
  }
}
