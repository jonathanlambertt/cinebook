import { router } from "expo-router";
import Pencil from "lucide-react-native/icons/pencil";

import { PrimaryButton } from "@/components/button";
import { openJoin } from "@/components/require-sign-in";
import { useSession } from "@/hooks/use-session";

type LogButtonProps = {
  movieId: number;
};

/**
 * The movie screen's main action: opens the log form for the movie, skipping
 * the log flow's search. Signed out, it asks them to sign up first.
 */
export function LogButton({ movieId }: LogButtonProps) {
  const { session } = useSession();

  return (
    <PrimaryButton
      icon={Pencil}
      label="Log this movie"
      onPress={() =>
        session
          ? router.push({ pathname: "/log/[id]", params: { id: movieId } })
          : openJoin("log")
      }
    />
  );
}
