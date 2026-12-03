import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { Appearance } from "react-native";

/** Follow the phone's light or dark setting, or always use one of them. */
export type AppearancePreference = "system" | "light" | "dark";

/**
 * Where the choice is saved. It belongs to the device, not the account, so it
 * stays when you sign out.
 */
const STORAGE_KEY = "cinebook.appearance";

type AppearanceState = {
  preference: AppearancePreference;
  /** Whether the saved choice has been read, so the app can wait for it. */
  loaded: boolean;
};

let state: AppearanceState = { preference: "system", loaded: false };
const listeners = new Set<() => void>();

function update(next: Partial<AppearanceState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/**
 * Overrides the color scheme for the whole app, native views included, so
 * `useColorScheme`, and with it `useTheme`, follow the choice.
 */
function apply(preference: AppearancePreference) {
  Appearance.setColorScheme(preference === "system" ? "auto" : preference);
}

function isPreference(value: unknown): value is AppearancePreference {
  return value === "system" || value === "light" || value === "dark";
}

// Read the saved choice as soon as the app starts. If it can't be read, the
// app follows the phone.
AsyncStorage.getItem(STORAGE_KEY)
  .then((saved) => {
    if (isPreference(saved)) {
      apply(saved);
      update({ preference: saved });
    }
  })
  .catch(() => {})
  .finally(() => update({ loaded: true }));

/** Switches the app to the choice at once and saves it for later launches. */
export function setAppearance(preference: AppearancePreference) {
  apply(preference);
  update({ preference });
  AsyncStorage.setItem(STORAGE_KEY, preference).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The light or dark mode choice from Settings. Change it with `setAppearance`.
 * Read colors with `useTheme`, which already follows it.
 */
export function useAppearance(): AppearanceState {
  return useSyncExternalStore(subscribe, () => state);
}
