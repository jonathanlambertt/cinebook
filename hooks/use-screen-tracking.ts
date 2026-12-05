import { useSegments } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

import { track } from "@/lib/analytics";

/**
 * Tracks App Opened at launch and on each return from the background, and
 * Screen Viewed whenever the focused screen changes. For the root layout, with
 * `ready` true once the splash screen is gone, so the session is known.
 *
 * Opening the app signed in can show the landing screen's route ("/") for a
 * moment, before the guards move on to the tabs. Signed-in people can never be
 * on the landing screen, so "/" isn't tracked while signed in. Keyed on the
 * screen to track rather than on `signedIn`, so signing in or out never sends
 * the screen you're already on again.
 */
export function useScreenTracking(ready: boolean, signedIn: boolean) {
  const screen = screenName(useSegments());
  const tracked = signedIn && screen === "/" ? null : screen;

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
    if (ready && tracked !== null) {
      track("Screen Viewed", { screen: tracked });
    }
  }, [ready, tracked]);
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
