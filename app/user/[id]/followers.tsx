import { useLocalSearchParams } from "expo-router";

import { PeopleScreen } from "@/components/people-screen";
import { useFollowers } from "@/hooks/use-follows";
import { useSession } from "@/hooks/use-session";
import { useShareProfile } from "@/hooks/use-share-profile";

/** The people following someone, most recent first. */
export default function FollowersScreen() {
  const { id } = useLocalSearchParams<"/user/[id]/followers">();
  const { session } = useSession();
  const isYou = id === session?.user.id;
  // Your own empty lists invite friends.
  const invite = useShareProfile("followers_empty");
  const followers = useFollowers(id);

  return (
    <PeopleScreen
      title="Followers"
      people={followers}
      emptyAction={
        isYou ? { label: "Invite friends", onPress: invite } : undefined
      }
      emptyMessage={
        isYou
          ? "People who follow you will show up here."
          : "No followers yet."
      }
    />
  );
}
