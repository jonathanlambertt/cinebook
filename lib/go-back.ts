import { router } from "expo-router";

/**
 * Goes back a screen. When there's nothing to go back to (e.g. the screen was
 * opened from a deep link), goes to the landing screen, which sends someone
 * signed in on to Search.
 */
export function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}
