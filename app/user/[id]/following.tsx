import { useLocalSearchParams } from "expo-router";

import { PeopleScreen } from "@/components/people-screen";
import { useFollowing } from "@/hooks/use-follows";
import { useSession } from "@/hooks/use-session";

/** The people someone follows, most recently followed first. */
export default function FollowingScreen() {
  const { id } = useLocalSearchParams<"/user/[id]/following">();
  const { session } = useSession();
  const following = useFollowing(id);

  return (
    <PeopleScreen
      title="Following"
      people={following}
      emptyMessage={
        id === session?.user.id
          ? "People you follow will show up here."
          : "Not following anyone yet."
      }
    />
  );
}
