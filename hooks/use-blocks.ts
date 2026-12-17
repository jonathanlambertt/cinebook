import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Alert } from "react-native";

import { activityKey } from "@/hooks/use-activity";
import { logsKey } from "@/hooks/use-logs";
import { type BlockSource, track } from "@/lib/analytics";
import { blockUser, getBlockedProfiles, unblockUser } from "@/lib/blocks";

// Signing out clears the query cache, so the key needn't say who's signed in.
const blocksKey = ["blocks"];

/**
 * Refetches what a block or unblock changes: who's blocked, and every list a
 * person shows up in, plus diaries, since blocking someone after reporting
 * their review can go back to theirs. Their watchlist loads again when next
 * opened, since that query is already stale.
 */
function invalidateAfterBlock(queryClient: QueryClient, personId: string) {
  for (const queryKey of [
    blocksKey,
    ["follows"],
    activityKey,
    logsKey,
    ["profile-search"],
    ["profile-by-username"],
    ["profile", personId],
  ]) {
    queryClient.invalidateQueries({ queryKey });
  }
}

/** The people the signed-in user has blocked, most recently blocked first. */
export function useBlockedProfiles() {
  return useQuery({
    queryKey: blocksKey,
    queryFn: ({ signal }) => getBlockedProfiles(signal),
  });
}

type BlockVariables = {
  personId: string;
  /** Where the block happened, for analytics. */
  source: BlockSource;
};

/** Blocks someone. */
export function useBlock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ personId }: BlockVariables) => blockUser(personId),
    onSuccess: (_data, { personId, source }) => {
      track("User Blocked", { source });
      invalidateAfterBlock(queryClient, personId);
    },
  });
}

/** Unblocks someone. */
export function useUnblock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (personId: string) => unblockUser(personId),
    onSuccess: (_data, personId) => {
      track("User Unblocked");
      invalidateAfterBlock(queryClient, personId);
    },
  });
}

type ConfirmBlockOptions = {
  personId: string;
  /** What to call them, e.g. from `nameOf`. */
  name: string;
  source: BlockSource;
  /** After the block is saved, e.g. to leave their profile. */
  onBlocked: () => void;
};

/**
 * Asks whether to block someone, then blocks them. Returns the function that
 * asks.
 */
export function useConfirmBlock() {
  const block = useBlock();

  return ({ personId, name, source, onBlocked }: ConfirmBlockOptions) => {
    const blockNow = () =>
      block.mutate(
        { personId, source },
        {
          onSuccess: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onBlocked();
          },
          onError: () =>
            Alert.alert(
              `Couldn't block ${name}`,
              "Check your connection and try again.",
            ),
        },
      );

    Alert.alert(
      `Block ${name}?`,
      "They won't be able to find you, follow you or see your activity, and you won't see theirs. They won't be told.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Block", style: "destructive", onPress: blockNow },
      ],
    );
  };
}
