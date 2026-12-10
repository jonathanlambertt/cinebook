import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Alert } from "react-native";

import { activityKey } from "@/hooks/use-activity";
import { useOnboarded } from "@/hooks/use-onboarding";
import { useSession } from "@/hooks/use-session";
import { type FollowSource, track } from "@/lib/analytics";
import {
  follow,
  getFollowCounts,
  getFollowers,
  getFollowing,
  getFollowingIds,
  unfollow,
} from "@/lib/follows";
import { askForNotifications, takeFirstFollowAsk } from "@/lib/notifications";

// Every query here is under "follows", so following or unfollowing someone
// refreshes them all. Signing out clears the query cache, so the keys needn't
// say who's signed in.
const followsKey = ["follows"];

/** The ids of everyone the signed-in user follows. */
function followingIdsQuery(userId: string | undefined) {
  return queryOptions({
    queryKey: [...followsKey, "following-ids"],
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (userId === undefined) throw new Error("Not signed in");
      return getFollowingIds(userId, signal);
    },
  });
}

/** How many followers someone has, and how many people they follow. */
export function useFollowCounts(personId: string | undefined) {
  return useQuery({
    queryKey: [...followsKey, "counts", personId],
    queryFn: ({ signal }) => {
      if (personId === undefined) throw new Error("Not signed in");
      return getFollowCounts(personId, signal);
    },
  });
}

/** The people following someone, most recent first. */
export function useFollowers(personId: string) {
  return useQuery({
    queryKey: [...followsKey, "followers", personId],
    queryFn: ({ signal }) => getFollowers(personId, signal),
  });
}

/** The people someone follows, most recently followed first. */
export function useFollowing(personId: string) {
  return useQuery({
    queryKey: [...followsKey, "following", personId],
    queryFn: ({ signal }) => getFollowing(personId, signal),
  });
}

/**
 * The ids of everyone the signed-in user follows, including changes still
 * saving. Undefined until they load.
 */
export function useFollowingIds(): string[] | undefined {
  const { session } = useSession();
  return useQuery(followingIdsQuery(session?.user.id)).data;
}

/**
 * Whether the signed-in user follows someone. Undefined until who they follow
 * loads.
 */
export function useIsFollowing(personId: string): boolean | undefined {
  const { session } = useSession();
  const { data } = useQuery({
    ...followingIdsQuery(session?.user.id),
    select: (ids) => ids.includes(personId),
  });
  return data;
}

type ToggleVariables = {
  personId: string;
  /** True to follow them, false to stop. */
  follow: boolean;
  /** Where the button was, for analytics. */
  source: FollowSource;
};

/**
 * After someone's first follow, offers notifications, once per phone, if
 * they've never been asked. (New accounts are asked at the end of onboarding
 * instead.) A note first, since iOS shows its own prompt only once.
 */
async function offerNotifications() {
  if (!(await takeFirstFollowAsk())) return;
  Alert.alert(
    "Turn on notifications?",
    "Hear when someone follows you back.",
    [
      { text: "Not now", style: "cancel" },
      {
        text: "Turn on",
        onPress: () => void askForNotifications("first_follow"),
      },
    ],
  );
}

/**
 * Follows someone or stops following them. The change shows straight away,
 * and goes back if saving fails. The first follow after onboarding may offer
 * notifications.
 */
export function useToggleFollow() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const onboarded = useOnboarded();
  const { queryKey } = followingIdsQuery(session?.user.id);

  return useMutation({
    mutationFn: async ({ personId, follow: add }: ToggleVariables) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      if (add) {
        await follow(session.user.id, personId);
      } else {
        await unfollow(session.user.id, personId);
      }
    },
    onMutate: async ({ personId, follow: add }) => {
      // So a fetch that started before this change can't overwrite it.
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (ids = []) => {
        const others = ids.filter((id) => id !== personId);
        return add ? [personId, ...others] : others;
      });
      return { previous };
    },
    onSuccess: (_data, { follow: add, source }) => {
      if (add) {
        track("User Followed", { source });
        if (onboarded === true) {
          offerNotifications().catch((error: unknown) =>
            console.warn("Couldn't offer notifications:", error),
          );
        }
      }
    },
    onError: (_error, { follow: add }, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      Alert.alert(
        add ? "Couldn't follow" : "Couldn't unfollow",
        "Check your connection and try again.",
      );
    },
    // Counts and lists of followers change too, and so does whose activity
    // the feed shows.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: followsKey });
      queryClient.invalidateQueries({ queryKey: activityKey });
    },
  });
}
