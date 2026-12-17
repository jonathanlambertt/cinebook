import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { ActionSheetIOS, Alert, Platform } from "react-native";

import { useDeleteLog } from "@/hooks/use-logs";
import { goBack } from "@/lib/go-back";

type LogMenuOptions = {
  logId: string;
  movieId: number;
  movieTitle: string;
  ownerId: string;
  /** Whether it's the signed-in user's log. */
  isYours: boolean;
};

/**
 * The menu behind the "more" button on a log's page. On your own log: Edit,
 * which opens the form, and Delete, which asks first and then leaves the page.
 * On someone else's: Report, for its review. An action sheet on iOS, an alert
 * on Android. Returns the function that opens it.
 */
export function useLogMenu({
  logId,
  movieId,
  movieTitle,
  ownerId,
  isYours,
}: LogMenuOptions) {
  const deleteLog = useDeleteLog({ logId, movieId });

  const edit = () =>
    router.push({ pathname: "/edit-log/[id]", params: { id: logId } });

  const report = () =>
    router.push({ pathname: "/report/[id]", params: { id: ownerId, logId } });

  const deleteNow = () => {
    if (deleteLog.isPending) return;
    deleteLog.mutate(undefined, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        goBack();
      },
      onError: () =>
        Alert.alert(
          "Couldn't delete this log",
          "Check your connection and try again.",
        ),
    });
  };

  const confirmDelete = () =>
    Alert.alert(
      "Delete this log?",
      `This removes this watch of ${movieTitle} from your diary, along with its rating and review. You can't undo it.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: deleteNow },
      ],
    );

  return () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        isYours
          ? {
              options: ["Edit log", "Delete log", "Cancel"],
              destructiveButtonIndex: 1,
              cancelButtonIndex: 2,
            }
          : { options: ["Report review", "Cancel"], cancelButtonIndex: 1 },
        (index) => {
          if (!isYours) {
            if (index === 0) report();
          } else if (index === 0) {
            edit();
          } else if (index === 1) {
            confirmDelete();
          }
        },
      );
    } else {
      Alert.alert(
        movieTitle,
        undefined,
        isYours
          ? [
              { text: "Cancel", style: "cancel" },
              { text: "Delete log", onPress: confirmDelete },
              { text: "Edit log", onPress: edit },
            ]
          : [
              { text: "Cancel", style: "cancel" },
              { text: "Report review", onPress: report },
            ],
        { cancelable: true },
      );
    }
  };
}
