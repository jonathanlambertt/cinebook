import { router } from "expo-router";
import { ActionSheetIOS, Alert, Platform } from "react-native";

import { useConfirmBlock } from "@/hooks/use-blocks";
import { goBack } from "@/lib/go-back";

type ProfileMenuOptions = {
  personId: string;
  /** What to call them, e.g. from `nameOf`. */
  name: string;
};

/**
 * The menu behind the "more" button on someone else's profile: Report, which
 * opens the report screen, and Block, which asks first and then leaves their
 * profile. An action sheet on iOS, an alert on Android. Returns the function
 * that opens it.
 */
export function useProfileMenu({ personId, name }: ProfileMenuOptions) {
  const confirmBlock = useConfirmBlock();

  const report = () =>
    router.push({ pathname: "/report/[id]", params: { id: personId } });
  const block = () =>
    confirmBlock({ personId, name, source: "profile", onBlocked: goBack });

  return () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: name,
          options: ["Report", "Block", "Cancel"],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 2,
        },
        (index) => {
          if (index === 0) report();
          if (index === 1) block();
        },
      );
    } else {
      Alert.alert(
        name,
        undefined,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Block", onPress: block },
          { text: "Report", onPress: report },
        ],
        { cancelable: true },
      );
    }
  };
}
