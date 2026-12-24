import {
  type QueryClient,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";

import { useGuestRatings } from "@/hooks/use-guest-ratings";
import { useSession } from "@/hooks/use-session";
import { getTaste, guestTaste, type Taste } from "@/lib/taste";

const tasteKey = ["taste"];

/** The signed-in user's taste. Signing out clears the query cache. */
export function tasteQuery(userId: string | undefined) {
  return queryOptions({
    queryKey: [...tasteKey, userId],
    queryFn: ({ signal }) => {
      if (userId === undefined) throw new Error("Not signed in");
      return getTaste(userId, signal);
    },
    enabled: userId !== undefined,
    // Changes made in the app refresh it (invalidateTaste).
    staleTime: 5 * 60 * 1000,
  });
}

/** Call after a change to the user's ratings, logs or watchlist. */
export function invalidateTaste(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: tasteKey });
}

/**
 * What the person's own movies say about their taste: their account's, or,
 * signed out, the ratings on their phone. Null when it couldn't be loaded, and
 * undefined until it loads.
 */
export function useTaste(): Taste | null | undefined {
  const { session } = useSession();
  const { ratings } = useGuestRatings();
  const { data, isError } = useQuery(tasteQuery(session?.user.id));

  if (!session) return guestTaste(ratings);
  return data ?? (isError ? null : undefined);
}
