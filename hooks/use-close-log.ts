import { router, useNavigation } from "expo-router";

/**
 * Closes the whole log flow, whichever of its screens is open. `router.back()`
 * would only go back a screen within it, e.g. from the form to the search.
 */
export function useCloseLog(): () => void {
  // The root stack, where the log flow is one modal screen.
  const rootNavigation = useNavigation("/");

  return () => {
    if (rootNavigation.canGoBack()) {
      rootNavigation.goBack();
    } else {
      // Opened from a link with nothing behind it. The landing screen sends
      // someone signed in on to Search.
      router.replace("/");
    }
  };
}
