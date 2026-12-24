/**
 * The ratings someone makes before they have an account, up to
 * MAX_GUEST_RATINGS movies. Kept only on the device, across launches, until
 * they sign up or in, when useSaveGuestRatings (hooks/use-save-guest-ratings.ts)
 * moves them to their account. Screens read them with `useGuestRatings`
 * (hooks/use-guest-ratings.ts).
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { MAX_RATING, MIN_RATING } from "@/lib/rating-scale";

const STORAGE_KEY = "guest-ratings";

/** How many movies someone can rate without an account. */
export const MAX_GUEST_RATINGS = 3;

export type GuestRating = {
  movieId: number;
  /** From 1 to 10. */
  rating: number;
};

export type GuestState = {
  /** Whether what's saved has been read, so the app can wait for it. */
  loaded: boolean;
  /** Whether they've tapped "Try without an account" on this phone. */
  started: boolean;
  /** Whether the join sheet has opened by itself, after their last rating. */
  prompted: boolean;
  /** In the order they were first rated. */
  ratings: readonly GuestRating[];
};

const EMPTY = { started: false, prompted: false, ratings: [] } as const;

let state: GuestState = { loaded: false, ...EMPTY };
const listeners = new Set<() => void>();

function update(next: Partial<GuestState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** Changes the state and saves it. A failed save lasts until the app closes. */
function save(next: Partial<GuestState>) {
  update(next);
  const { started, prompted, ratings } = state;
  AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ started, prompted, ratings }),
  ).catch(() => {});
}

function isGuestRating(value: unknown): value is GuestRating {
  if (typeof value !== "object" || value === null) return false;
  const { movieId, rating } = value as Partial<GuestRating>;
  return (
    Number.isInteger(movieId) &&
    Number.isInteger(rating) &&
    rating! >= MIN_RATING &&
    rating! <= MAX_RATING
  );
}

/**
 * Resolves once what's saved has been read (`loaded`), which starts as soon as
 * the app does. The root layout keeps the splash screen up until then, so
 * nothing can be rated first. Unreadable counts as empty.
 */
export const guestRatingsRead: Promise<void> = AsyncStorage.getItem(STORAGE_KEY)
  .then((value) => {
    if (value === null) return;
    const saved = JSON.parse(value) as Partial<GuestState> | null;
    const ratings = Array.isArray(saved?.ratings) ? saved.ratings : [];
    update({
      started: saved?.started === true,
      prompted: saved?.prompted === true,
      ratings: ratings.filter(isGuestRating).slice(0, MAX_GUEST_RATINGS),
    });
  })
  .catch(() => {})
  .finally(() => update({ loaded: true }));

/** For useSyncExternalStore, and for reading it outside a component. */
export function getGuestState(): GuestState {
  return state;
}

/** For useSyncExternalStore. */
export function subscribeToGuestState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Remembers that they chose to try the app without an account. */
export function startGuestSession() {
  save({ started: true });
}

/** Remembers that the join sheet has opened by itself, so it does so once. */
export function markGuestPrompted() {
  save({ prompted: true });
}

/** Whether a guest can rate this movie: they already have, or have some left. */
export function canGuestRate(guest: GuestState, movieId: number): boolean {
  return (
    guest.ratings.length < MAX_GUEST_RATINGS ||
    guest.ratings.some((rated) => rated.movieId === movieId)
  );
}

/**
 * Rates a movie, or changes its rating. Returns false, saving nothing, when
 * it would be one movie too many.
 */
export function setGuestRating(movieId: number, rating: number): boolean {
  if (!canGuestRate(state, movieId)) return false;
  const isChange = state.ratings.some((rated) => rated.movieId === movieId);
  save({
    ratings: isChange
      ? state.ratings.map((rated) =>
          rated.movieId === movieId ? { movieId, rating } : rated,
        )
      : [...state.ratings, { movieId, rating }],
  });
  return true;
}

/** Forgets a movie's rating: they removed it, or their account has it now. */
export function removeGuestRating(movieId: number) {
  save({ ratings: state.ratings.filter((rated) => rated.movieId !== movieId) });
}

/** Forgets everything, once it's in an account or that account signs out. */
export function clearGuestState() {
  update(EMPTY);
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
}
