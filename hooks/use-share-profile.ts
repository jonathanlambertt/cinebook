import { useMyProfile } from "@/hooks/use-profile";
import type { ShareSurface } from "@/lib/analytics";
import { shareProfile } from "@/lib/share-profile";

/**
 * A function that shares the signed-in user's profile link (shareProfile),
 * from the button at `surface`. Does nothing until their profile has loaded.
 * Signed in only.
 */
export function useShareProfile(surface: ShareSurface): () => void {
  const profile = useMyProfile();

  return () => {
    if (profile.data) {
      shareProfile(profile.data.username, surface);
    }
  };
}
