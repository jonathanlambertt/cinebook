import { TmdbError } from "@/lib/tmdb";

/** What to tell someone when `what` (e.g. "movies") didn't load from TMDB. */
export function loadErrorMessage(error: Error | null, what: string): string {
  // Only developers can fix the backend setup, so only they're told about it.
  if (__DEV__ && error instanceof TmdbError && error.isSetupProblem) {
    return error.code === "not_configured"
      ? "The tmdb edge function has no working TMDB token. Set TMDB_API_KEY to your API Read Access Token with supabase secrets set, as the README explains."
      : "The tmdb edge function isn't deployed. Run pnpm functions:deploy, as the README explains.";
  }
  if (error instanceof TmdbError) {
    return `Couldn't load ${what} right now.`;
  }
  return `Couldn't load ${what}. Check your connection.`;
}
