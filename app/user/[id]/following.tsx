import { useLocalSearchParams } from "expo-router";

import { PeopleScreen } from "@/components/people-screen";
import { useFollowing } from "@/hooks/use-follows";
import { useSession } from "@/hooks/use-session";
import { useShareProfile } from "@/hooks/use-share-profile";

/** The people someone follows, most recently followed first. */
export default function FollowingScreen() {
  const { id } = useLocalSearchParams<"/user/[id]/following">();
  const { session } = useSession();
  const isYou = id === session?.user.id;
  // Your own empty lists invite friends.
  const invite = useShareProfile("followers_empty");
  const following = useFollowing(id);

  return (
    <PeopleScreen
      title="Following"
      people={following}
      emptyAction={
        isYou ? { label: "Invite friends", onPress: invite } : undefined
      }
      emptyMessage={
        isYou
          ? "People you follow will show up here."
          : "Not following anyone yet."
      }
    />
  );
}
