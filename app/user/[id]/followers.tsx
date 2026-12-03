import { useLocalSearchParams } from "expo-router";

import { PeopleScreen } from "@/components/people-screen";
import { useFollowers } from "@/hooks/use-follows";
import { useSession } from "@/hooks/use-session";

/** The people following someone, most recent first. */
export default function FollowersScreen() {
  const { id } = useLocalSearchParams<"/user/[id]/followers">();
  const { session } = useSession();
  const followers = useFollowers(id);

  return (
    <PeopleScreen
      title="Followers"
      people={followers}
      emptyMessage={
        id === session?.user.id
          ? "People who follow you will show up here."
          : "No followers yet."
      }
    />
  );
}
