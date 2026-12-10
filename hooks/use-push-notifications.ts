import * as Notifications from "expo-notifications";
import { router, type Href } from "expo-router";
import { useEffect, useRef } from "react";

import { track } from "@/lib/analytics";
import {
  notificationsSupported,
  onDevicePushToken,
  registerPushToken,
  resumePushRegistration,
} from "@/lib/notifications";

/**
 * Push notifications for the signed-in user, from the root layout: saves this
 * phone's token (on each launch and sign-in, and when it changes), and opens
 * the screen a tapped notification points at (its `data.url`), whether the
 * tap launched the app or brought it back.
 *
 * `ready` is whether the app can show signed-in screens: signed in, past
 * onboarding and with the navigator mounted. A tap waits for it.
 */
export function usePushNotifications(ready: boolean, userId: string | undefined) {
  useEffect(() => {
    if (!notificationsSupported || userId === undefined) return;
    // Signed in: tokens may be saved again (signing out paused it).
    resumePushRegistration();
    registerPushToken().catch((error: unknown) =>
      console.warn("Couldn't save the push token:", error),
    );
    // The phone's own token can change while the app is open (rarely). The
    // listener also hears every fetch of an unchanged one, which
    // onDevicePushToken ignores.
    const subscription = Notifications.addPushTokenListener(onDevicePushToken);
    return () => subscription.remove();
  }, [userId]);

  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!notificationsSupported || !ready || !response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      return;
    }
    const id = response.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;

    const data = response.notification.request.content.data;
    const url = typeof data?.url === "string" ? data.url : null;
    const kind = typeof data?.kind === "string" ? data.kind : "unknown";
    track("Notification Opened", { kind });
    if (url) {
      router.push(url as Href);
    }
    // So it isn't opened again on the next launch.
    Notifications.clearLastNotificationResponseAsync();
  }, [ready, response]);
}
