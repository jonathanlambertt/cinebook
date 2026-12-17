import { QueryClient } from "@tanstack/react-query";

import { LogUnavailableError } from "@/lib/logs";
import { ProfileUnavailableError } from "@/lib/profile";
import { TmdbError } from "@/lib/tmdb";

const MAX_RETRIES = 2;

/** Fetches and caches the app's data. Provided to every screen by the root layout. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Network failures are worth retrying. Errors such as a missing movie, a
      // profile or log you can't see or an undeployed edge function would only fail
      // again.
      retry: (failureCount, error) =>
        failureCount < MAX_RETRIES &&
        !(error instanceof TmdbError && !error.isTemporary) &&
        !(error instanceof ProfileUnavailableError) &&
        !(error instanceof LogUnavailableError),
    },
  },
});
