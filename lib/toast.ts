/**
 * The app's toast: a short message at the top of the screen that goes away
 * by itself, to say something worked. `Toast` (components/toast.tsx) draws it,
 * once, over every screen but the modals, so close a modal before showing one.
 */

export type ToastMessage = {
  /** Different for each toast, even two with the same text. */
  id: number;
  text: string;
};

let current: ToastMessage | null = null;
let lastId = 0;
const listeners = new Set<() => void>();

function set(toast: ToastMessage | null) {
  current = toast;
  listeners.forEach((listener) => listener());
}

/** Shows a toast, in place of any that's still up. */
export function showToast(text: string) {
  lastId += 1;
  set({ id: lastId, text });
}

/** Takes a toast down, unless another has replaced it. */
export function hideToast(id: number) {
  if (current?.id === id) set(null);
}

/** For useSyncExternalStore. */
export function getToast(): ToastMessage | null {
  return current;
}

/** For useSyncExternalStore. */
export function subscribeToToast(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
