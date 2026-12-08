/**
 * Sharing your profile link, from every invite button (useShareProfile).
 */

import { router } from "expo-router";
import { Alert, Platform, Share } from "react-native";

import { profileUrl } from "@/constants/links";
import { type ShareSurface, track } from "@/lib/analytics";

/**
 * Opens the share sheet with your profile link, which needs a username. With
 * none, offers to choose one in Edit profile.
 */
export async function shareProfile(
  username: string | null,
  surface: ShareSurface,
): Promise<void> {
  if (username === null) {
    Alert.alert(
      "Choose a username first",
      "Your profile link is made from your username.",
      [
        { text: "Not now", style: "cancel" },
        {
          text: "Choose username",
          onPress: () => router.push("/edit-profile"),
        },
      ],
    );
    return;
  }

  const url = profileUrl(username);
  try {
    // iOS previews a url but shows a message as plain text beside it; Android
    // takes only a message.
    const result = await Share.share(
      Platform.OS === "ios"
        ? { url }
        : { message: `Follow me on Cinebook: ${url}` },
    );
    // Android reports sharedAction whenever the sheet opened, not whether
    // anything was sent.
    if (result.action === Share.sharedAction) {
      track("Profile Shared", { surface });
    }
  } catch {
    // The sheet couldn't open; there's nothing useful to tell them.
  }
}
