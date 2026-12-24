/**
 * Product analytics, sent to Mixpanel. Everything the app tracks goes through
 * here, and every event and its properties are listed in `AnalyticsEvents`, so
 * a misspelled one fails the type check. docs/analytics.md explains each event
 * and the reports built on them.
 *
 * People are known to Mixpanel only by their user id: never send an email,
 * name, search text or review.
 */

import { isRunningInExpoGo } from "expo";
import { Mixpanel } from "mixpanel-react-native";

import type { ReportReason } from "@/lib/reports";

/** Every event the app sends, and its properties. */
export type AnalyticsEvents = {
  /** The app launched, or came back from the background. */
  "App Opened": undefined;
  /** The focused screen changed. `screen` is its route, such as "/movie/[id]". */
  "Screen Viewed": { screen: string };
  "Signed Up": {
    method: AuthMethod;
    /** Whether they'd opened someone's profile link first (an invite). */
    invited: boolean;
    /** Whether they'd tried the app without an account first, on this phone. */
    from_guest: boolean;
    /** How many movies they'd rated without one. */
    guest_rating_count: number;
  };
  "Signed In": { method: SignInMethod };
  /** Once per search, after typing pauses. Never the search text itself. */
  "Movie Searched": { source: SearchSource; result_count: number };
  /** A movie's screen opened and loaded. */
  "Movie Viewed": { movie_id: number; movie_title: string };
  "Movie Logged": {
    movie_id: number;
    /** Null when logged without a rating. */
    rating: number | null;
    is_rewatch: boolean;
    has_review: boolean;
  };
  "Log Edited": {
    movie_id: number;
    /** After the edit. Null when the log has none. */
    rating: number | null;
    has_review: boolean;
  };
  "Log Deleted": { movie_id: number };
  /** Rated from the rate screen. Logging rates too, but sends only Movie Logged. */
  "Movie Rated": { movie_id: number; rating: number };
  /** "Try without an account" was tapped on the landing screen. */
  "Guest Session Started": undefined;
  /** Rated without an account, so it's saved only on the phone. */
  "Guest Rating Made": {
    movie_id: number;
    rating: number;
    /** How many movies they've rated by now, this one included. */
    guest_rating_count: number;
    /** Whether it replaced their rating of the same movie. */
    is_change: boolean;
  };
  /**
   * Ratings made without an account reached the one they signed in to. Never
   * counted as Movie Rated too.
   */
  "Guest Ratings Saved": {
    saved_count: number;
    /** Left alone, since the account had already rated those movies. */
    already_rated_count: number;
  };
  /** A movie was opened from Search's "You might like". */
  "Recommendation Opened": {
    movie_id: number;
    /** Its place among the picks, across both rows, from 1. */
    position: number;
  };
  "Movie Added to Watchlist": { movie_id: number };
  "User Followed": { source: FollowSource };
  /**
   * Someone reported someone, or a review of theirs. Never the details they
   * wrote, or the review.
   */
  "User Reported": { reason: ReportReason; content: "profile" | "review" };
  "User Blocked": { source: BlockSource };
  "User Unblocked": undefined;
  /** Someone signed out tried something that needs an account. */
  "Join Prompt Viewed": {
    /**
     * `rate`: tried to rate one movie more than a guest can. `save_ratings`:
     * it opened after their last rating, or they tapped Save on Search.
     */
    action: "log" | "rate" | "save_ratings" | "watchlist" | "profile";
  };
  /** The share sheet reported their profile link was shared. */
  "Profile Shared": { surface: ShareSurface };
  /** A profile link (cinebook.app/@username) opened the app and loaded. */
  "Profile Link Opened": { found: boolean };
  "Onboarding Step Viewed": { step: OnboardingStep };
  "Onboarding Step Skipped": { step: OnboardingStep };
  /** Onboarding finished, by Done or by skipping its last step. */
  "Onboarding Completed": {
    /** How many people they follow at the end. */
    followed_count: number;
    chose_username: boolean;
    skipped: boolean;
  };
  /** The system's notification prompt was answered. */
  "Notification Permission Answered": {
    granted: boolean;
    source: "onboarding" | "first_follow" | "settings";
  };
  /** A push notification was tapped. `kind` is what it was about. */
  "Notification Opened": { kind: string };
  /**
   * The system's contacts prompt was answered. `limited` when they allowed
   * only some contacts (iOS 18).
   */
  "Contacts Permission Answered": {
    granted: boolean;
    limited: boolean;
    source: ContactsSource;
  };
  /**
   * Their contacts were checked for people on Cinebook. Only counts: never a
   * contact's name, email or number.
   */
  "Contacts Matched": {
    contact_count: number;
    match_count: number;
    source: ContactsSource;
  };
  /** A text inviting a contact was sent (or, on Android, opened). */
  "Contact Invited": { source: ContactsSource };
};

export type AuthMethod = "email" | "apple";

/** Signing in can also take a username in place of the email. */
export type SignInMethod = AuthMethod | "username";

/**
 * Where a follow happened: a profile's button (`onboarding` when the profile
 * was opened during onboarding), a row in a list of people, a contact on the
 * contacts screen, or the inviter onboarding suggests.
 */
export type FollowSource =
  | "profile"
  | "list"
  | "onboarding"
  | "contacts"
  | "invite";

/** Where the contacts screen was opened from. */
export type ContactsSource = "onboarding" | "find_people";

/**
 * Where a block happened: a profile's menu, or the button shown after
 * reporting someone.
 */
export type BlockSource = "profile" | "report";

/** Which button shared a profile link. */
export type ShareSurface =
  | "profile"
  | "onboarding"
  | "contacts"
  | "activity_empty"
  | "find_people"
  | "followers_empty";

/** The steps after sign-up (app/onboarding). */
export type OnboardingStep = "profile" | "friends" | "notifications";

/** Where a movie search happened: the Search tab or the log flow's picker. */
export type SearchSource = "search_tab" | "log";

type EventName = keyof AnalyticsEvents;

/** The properties argument, left out for events that have none. */
type PropsArg<E extends EventName> = AnalyticsEvents[E] extends undefined
  ? []
  : [properties: AnalyticsEvents[E]];

// Mixpanel project tokens are public by design, like the Supabase publishable
// key: each build sends to the project whose token it was built with. Without
// one, as in a fresh clone, nothing is tracked.
const token = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN;

// Not Mixpanel's own "automatic events", which it calls legacy: the app tracks
// App Opened itself.
//
// Never from Expo Go, which lacks Mixpanel's native code. There the library
// falls back to a JavaScript version whose reset finishes too late, so the
// screen after signing out is sent as the user who signed out, and which
// reports the OS and app version differently. Test analytics in a local build
// (`pnpm ios`), which behaves like TestFlight.
//
// Local switch: set to false to send nothing to Mixpanel (no init, no events),
// then back to true. Commit it as true.
const ANALYTICS_ENABLED = true;
const mixpanel =
  ANALYTICS_ENABLED && token && !isRunningInExpoGo()
    ? new Mixpanel(token, false)
    : null;

// Every call waits its turn behind init, which is async, so none is lost or
// sent before it, and they run in order: identify always finishes before the
// event that follows it. A failure is logged and never reaches the app.
let queue: Promise<void> = mixpanel
  ? mixpanel.init().catch((error: unknown) => warn("init", error))
  : Promise.resolve();

function enqueue(name: string, call: (client: Mixpanel) => unknown) {
  if (!mixpanel) return;
  queue = queue
    .then(() => call(mixpanel))
    .then(
      () => undefined,
      (error: unknown) => warn(name, error),
    );
}

function warn(name: string, error: unknown) {
  console.warn(`Analytics: ${name} failed:`, error);
}

// Sent with every event, so reports can split people with an account from
// people browsing without one. Kept here rather than as a Mixpanel super
// property, which reset() would clear.
let signedIn = false;

/** Sends an event, with whether the person is signed in. */
export function track<E extends EventName>(
  event: E,
  ...[properties]: PropsArg<E>
) {
  // Now, not when the queue gets to it, which may be after signing out.
  const withSignedIn = { ...properties, signed_in: signedIn };
  enqueue(`track "${event}"`, (client) => client.track(event, withSignedIn));
}

// The user id last given to identify, so token refreshes don't repeat it.
let identifiedUserId: string | null = null;

/**
 * Tells Mixpanel who's using the app. It joins the events this device sent
 * before, while signed out, to them: that's what connects the landing screen
 * to signing up in a funnel. Call it before tracking Signed Up or Signed In.
 */
export function identify(userId: string) {
  signedIn = true;
  if (userId === identifiedUserId) return;
  identifiedUserId = userId;
  enqueue("identify", (client) => client.identify(userId));
}

/**
 * After signing out: starts a new anonymous id, so the next person to use
 * this phone isn't joined to the last one.
 */
export function reset() {
  signedIn = false;
  identifiedUserId = null;
  enqueue("reset", (client) => client.reset());
}
