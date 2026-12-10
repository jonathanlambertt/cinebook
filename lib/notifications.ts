/**
 * Push notifications: asking for permission, and telling the server which
 * phone to send the signed-in user's notifications to.
 *
 * The server sends them: a database trigger asks the `push` edge function,
 * which sends through Expo's push service to every token saved for the person
 * (`push_tokens`, written only through the RPCs here). Each notification's
 * `data.url` is the screen a tap opens (usePushNotifications).
 *
 * Nothing here runs in Expo Go, which can't receive push notifications on
 * Android, so they're tested in a local build (`pnpm ios`) on a real phone.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { track } from "@/lib/analytics";
import { supabase } from "@/lib/supabase";

/** Where the app asked for permission, for analytics. */
export type NotificationAskSource = "onboarding" | "first_follow" | "settings";

/** The one Android channel. The `push` function sends to it by this id. */
const ANDROID_CHANNEL = "default";

/** Set once the first follow has offered notifications, so it does only once. */
const FIRST_FOLLOW_ASKED_KEY = "notifications.firstFollowAsked";

/** Whether this build can receive push notifications at all. */
export const notificationsSupported =
  !isRunningInExpoGo() && (Platform.OS === "ios" || Platform.OS === "android");

if (notificationsSupported) {
  // Show notifications that arrive while the app is open, quietly.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Whether notifications are allowed, refused, or not asked about yet. */
export type NotificationPermission = "granted" | "denied" | "undetermined";

export async function getNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported) return "denied";
  const { status } = await Notifications.getPermissionsAsync();
  return status as NotificationPermission;
}

/**
 * Android shows the permission prompt only once a channel exists, and sends
 * nothing without one.
 */
async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
    name: "Notifications",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

// Fetching the token makes iOS register the phone again, which reports the
// device token to addPushTokenListener as if it had changed, even when it
// hasn't. So the listener (onDevicePushToken) acts only on a token unlike the
// last one fetched, or saving it would fetch it again, and so on, for ever.
let lastDeviceToken: string | null = null;
let lastExpoToken: string | null = null;

/** The registration under way, so calls at the same time share it. */
let registering: Promise<void> | null = null;

/** Set while signing out, so nothing saves the token again meanwhile. */
let paused = false;

function deviceTokenString(token: Notifications.DevicePushToken): string {
  return typeof token.data === "string"
    ? token.data
    : JSON.stringify(token.data);
}

/** This install's Expo push token. */
async function getPushToken(): Promise<string> {
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  const devicePushToken = await Notifications.getDevicePushTokenAsync();
  lastDeviceToken = deviceTokenString(devicePushToken);
  const { data } = await Notifications.getExpoPushTokenAsync({
    projectId,
    devicePushToken,
  });
  lastExpoToken = data;
  return data;
}

/** Saves a push token for the signed-in user. */
async function savePushToken(token: string): Promise<void> {
  const { error } = await supabase.rpc("register_push_token", {
    token,
    platform: Platform.OS === "ios" ? "ios" : "android",
  });
  if (error) throw error;
}

/**
 * Saves this phone's push token for the signed-in user, if notifications are
 * allowed. Run on every launch and sign-in: a reinstall gets a new token, and
 * a phone that signs in to another account moves its token there. Calls made
 * while one is under way share it.
 */
export function registerPushToken(): Promise<void> {
  if (!notificationsSupported || paused) return Promise.resolve();
  registering ??= (async () => {
    await ensureChannel();
    if ((await getNotificationPermission()) !== "granted") return;
    const token = await getPushToken();
    // Signing out started meanwhile: don't save it for the account leaving.
    if (paused) return;
    await savePushToken(token);
  })().finally(() => {
    registering = null;
  });
  return registering;
}

/**
 * For addPushTokenListener: saves the token again only if the phone's own
 * token really changed.
 */
export function onDevicePushToken(token: Notifications.DevicePushToken) {
  if (deviceTokenString(token) === lastDeviceToken) return;
  registerPushToken().catch((error: unknown) =>
    console.warn("Couldn't save the push token:", error),
  );
}

/**
 * Lets registerPushToken save tokens again, for the next account to sign in,
 * or the same one if signing out failed.
 */
export function resumePushRegistration() {
  paused = false;
}

/**
 * Shows the system's permission prompt (iOS shows it only once), and saves
 * the token if allowed. Returns whether they were.
 */
export async function askForNotifications(
  source: NotificationAskSource,
): Promise<boolean> {
  if (!notificationsSupported) return false;
  await ensureChannel();
  const { status } = await Notifications.requestPermissionsAsync();
  const granted = status === "granted";
  track("Notification Permission Answered", { granted, source });
  if (granted) {
    try {
      await registerPushToken();
    } catch (error) {
      // The next launch tries again.
      console.warn("Couldn't save the push token:", error);
    }
  }
  return granted;
}

/**
 * Forgets this phone's token, so the account signing out gets no more
 * notifications here, and saves no token again until resumePushRegistration
 * (the next sign-in does). Call it while still signed in; a failure is only
 * logged.
 */
export async function unregisterPushToken(): Promise<void> {
  if (!notificationsSupported) return;
  paused = true;
  try {
    // A save under way would otherwise land after the delete.
    await registering?.catch(() => undefined);
    if ((await getNotificationPermission()) !== "granted") return;
    const { error } = await supabase.rpc("unregister_push_token", {
      token: lastExpoToken ?? (await getPushToken()),
    });
    if (error) throw error;
  } catch (error) {
    console.warn("Couldn't forget the push token:", error);
  }
}

/**
 * Whether following someone should offer notifications: not decided yet, and
 * not offered before. Marks it offered, so it's offered once.
 */
export async function takeFirstFollowAsk(): Promise<boolean> {
  if ((await getNotificationPermission()) !== "undetermined") return false;
  if ((await AsyncStorage.getItem(FIRST_FOLLOW_ASKED_KEY)) !== null) {
    return false;
  }
  await AsyncStorage.setItem(FIRST_FOLLOW_ASKED_KEY, "1");
  return true;
}
