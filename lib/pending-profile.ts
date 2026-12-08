/**
 * The username of a profile link opened while signed out, so that signing up
 * or in can open that profile afterward, or, for a new account, suggest
 * following them during onboarding (RootNavigator in app/_layout.tsx). Saved on
 * the device for a day, so closing the app in between doesn't lose it; read
 * back into memory as the app starts, so reading it is synchronous.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "pending-profile";
/** How long a remembered link lasts. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

type Saved = { username: string; savedAt: number };

let pendingUsername: string | null = null;

// Long done by the time anyone finishes signing up.
AsyncStorage.getItem(STORAGE_KEY)
  .then((value) => {
    if (value === null || pendingUsername !== null) return;
    const saved = JSON.parse(value) as Saved;
    if (Date.now() - saved.savedAt < MAX_AGE_MS) {
      pendingUsername = saved.username;
    } else {
      AsyncStorage.removeItem(STORAGE_KEY);
    }
  })
  .catch(() => {
    // Unreadable: nothing is remembered.
  });

export function setPendingProfile(username: string) {
  pendingUsername = username;
  const saved: Saved = { username, savedAt: Date.now() };
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved)).catch(() => {});
}

/** The waiting username, if any, without forgetting it. */
export function peekPendingProfile(): string | null {
  return pendingUsername;
}

/** The waiting username, if any, which it forgets. */
export function takePendingProfile(): string | null {
  const username = pendingUsername;
  if (username !== null) {
    pendingUsername = null;
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }
  return username;
}
