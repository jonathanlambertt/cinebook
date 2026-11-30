import { useEffect, useState } from "react";

/**
 * Follows `value` once it has stopped changing for `delayMs`. Until that first
 * happens, returns `initialValue`.
 */
export function useDebouncedValue<T>(
  value: T,
  delayMs: number,
  initialValue: T,
): T {
  const [debounced, setDebounced] = useState(initialValue);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);

  return debounced;
}
