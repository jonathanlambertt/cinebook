import { router } from "expo-router";
import Pencil from "lucide-react-native/icons/pencil";

import { PrimaryButton } from "@/components/button";

type LogButtonProps = {
  movieId: number;
};

/**
 * The movie screen's main action: opens the log form for the movie, skipping
 * the log flow's search.
 */
export function LogButton({ movieId }: LogButtonProps) {
  return (
    <PrimaryButton
      icon={Pencil}
      label="Log this movie"
      onPress={() =>
        router.push({ pathname: "/log/[id]", params: { id: movieId } })
      }
    />
  );
}
