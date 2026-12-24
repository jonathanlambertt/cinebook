import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { profileKey } from "@/hooks/use-profile";
import { ratingKey } from "@/hooks/use-ratings";
import { useSession } from "@/hooks/use-session";
import { invalidateTaste } from "@/hooks/use-taste";
import { watchlistKey } from "@/hooks/use-watchlist";
import { track } from "@/lib/analytics";
import {
  deleteLog,
  type DiaryEntry,
  getDiary,
  getLog,
  hasLogged,
  type LogDetails,
  type LogEntry,
  logMovie,
  updateLog,
} from "@/lib/logs";
import type { Profile } from "@/lib/profile";

// Signing out clears the query cache, so the keys for your own logs need no
// user id. Keys for anyone's include theirs.
export const logsKey = ["logs"];
const diariesKey = [...logsKey, "diary"];
const logKey = (logId: string) => [...logsKey, "log", logId];

/** Someone's diary, yours or anyone's, most recently watched first. */
export function useDiary(userId: string) {
  return useQuery({
    queryKey: [...diariesKey, userId],
    queryFn: ({ signal }) => getDiary(userId, signal),
  });
}

/**
 * One log, anyone's, and whose it is. Opened from a diary, it shows what the
 * diary already loaded until it loads itself.
 */
export function useLog(logId: string) {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const yourId = session?.user.id;

  return useQuery<LogEntry>({
    queryKey: logKey(logId),
    queryFn: ({ signal }) => getLog(logId, signal),
    placeholderData: () => findInDiaries(queryClient, logId, yourId),
  });
}

/**
 * A log from a diary that's already loaded. Undefined when there's none, or
 * when it's someone else's and their name hasn't loaded.
 */
function findInDiaries(
  queryClient: QueryClient,
  logId: string,
  yourId: string | undefined,
): LogEntry | undefined {
  const diaries = queryClient.getQueriesData<DiaryEntry[]>({
    queryKey: diariesKey,
  });
  for (const [queryKey, entries] of diaries) {
    const entry = entries?.find(({ id }) => id === logId);
    if (!entry) continue;

    const ownerId = String(queryKey.at(-1));
    const profile = queryClient.getQueryData<Profile>(profileKey(ownerId));
    if (!profile && ownerId !== yourId) return undefined;
    return {
      ...entry,
      owner: {
        id: ownerId,
        username: profile?.username ?? null,
        displayName: profile?.displayName ?? null,
      },
    };
  }
  return undefined;
}

/** Whether the signed-in user has logged a movie. Undefined until it loads. */
export function useHasLogged(movieId: number) {
  const { session } = useSession();

  return useQuery({
    queryKey: [...logsKey, "has-logged", movieId],
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return hasLogged(session.user.id, movieId, signal);
    },
  });
}

/**
 * Logs a watch of a movie. Once saved, the diary updates, the log's rating
 * shows everywhere as the user's rating of the movie, and the movie leaves the
 * user's watchlist.
 */
export function useLogMovie(movieId: number) {
  const queryClient = useQueryClient();
  const { session } = useSession();

  return useMutation({
    mutationFn: async (log: LogDetails) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      await logMovie({ ...log, movieId });
    },
    onSuccess: (_data, { rating, isRewatch, review }) => {
      // A log with no rating leaves the user's rating as it was.
      if (rating !== null) queryClient.setQueryData(ratingKey(movieId), rating);
      track("Movie Logged", {
        movie_id: movieId,
        rating,
        is_rewatch: isRewatch,
        has_review: review !== null,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: logsKey });
      queryClient.invalidateQueries({ queryKey: ratingKey(movieId) });
      invalidateTaste(queryClient);
      // log_movie takes the movie off the watchlist.
      queryClient.invalidateQueries({ queryKey: watchlistKey });
    },
  });
}

type LogIds = {
  logId: string;
  movieId: number;
};

/**
 * Changes one of the signed-in user's logs. Its page shows the change straight
 * away, and the diary and the user's rating of the movie load again.
 */
export function useUpdateLog({ logId, movieId }: LogIds) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (details: LogDetails) => updateLog(logId, details),
    onSuccess: (_data, details) => {
      queryClient.setQueryData<LogEntry>(
        logKey(logId),
        (entry) => entry && { ...entry, ...details },
      );
      track("Log Edited", {
        movie_id: movieId,
        rating: details.rating,
        has_review: details.review !== null,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: logsKey });
      queryClient.invalidateQueries({ queryKey: ratingKey(movieId) });
      invalidateTaste(queryClient);
    },
  });
}

/**
 * Deletes one of the signed-in user's logs. The diary, the logged movie count
 * and the user's rating of the movie load again.
 */
export function useDeleteLog({ logId, movieId }: LogIds) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteLog(logId),
    onSuccess: () => {
      track("Log Deleted", { movie_id: movieId });
      queryClient.invalidateQueries({
        queryKey: logsKey,
        // Not the log itself: its page is still closing, and would say it
        // isn't available.
        predicate: ({ queryKey }) =>
          !(queryKey[1] === "log" && queryKey[2] === logId),
      });
      queryClient.invalidateQueries({ queryKey: ratingKey(movieId) });
      invalidateTaste(queryClient);
    },
  });
}
