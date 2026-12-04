import { router } from "expo-router";

import { track } from "@/lib/analytics";

/** Something a signed-out person tried that needs an account. */
export type JoinAction = "log" | "rate" | "watchlist";

/**
 * Opens the join sheet, which asks a signed-out person to sign up or sign in
 * to do `action`. Once they do, they're back where they were.
 */
export function openJoin(action: JoinAction) {
  track("Join Prompt Viewed", { action });
  router.push({ pathname: "/join", params: { action } });
}
