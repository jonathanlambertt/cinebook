import { useSegments } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

import { track } from "@/lib/analytics";

/**
 * Tracks App Opened at launch and on each return from the background, and
 * Screen Viewed whenever the focused screen changes. For the root layout, with
 * `ready` true once the splash screen is gone, so the session is known.
 */
export function useScreenTracking(ready: boolean) {
  const screen = screenName(useSegments());

  useEffect(() => {
    if (!ready) return;
    track("App Opened");
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active" && previous !== "active") {
        track("App Opened");
      }
      previous = next;
    });
    return () => subscription.remove();
  }, [ready]);

  useEffect(() => {
    if (ready) {
      track("Screen Viewed", { screen });
    }
  }, [ready, screen]);
}

/**
 * The route of the focused screen, as in its file name: "/" for the landing
 * screen, "/search", "/movie/[id]". Groups such as "(tabs)" aren't part of it,
 * so every movie is the same screen.
 */
function screenName(segments: readonly string[]): string {
  const parts = segments.filter(
    (segment) => !segment.startsWith("(") && segment !== "index",
  );
  return `/${parts.join("/")}`;
}
