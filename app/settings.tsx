import type { LucideIcon } from "lucide-react-native";
import Bell from "lucide-react-native/icons/bell";
import Check from "lucide-react-native/icons/check";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ContactIcon from "lucide-react-native/icons/contact";
import Mail from "lucide-react-native/icons/mail";
import Moon from "lucide-react-native/icons/moon";
import Smartphone from "lucide-react-native/icons/smartphone";
import Sun from "lucide-react-native/icons/sun";
import UserX from "lucide-react-native/icons/user-x";
import { router } from "expo-router";
import {
  Children,
  Fragment,
  isValidElement,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import {
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import { ScreenTitle } from "@/components/screen-title";
import { TmdbLogo } from "@/components/tmdb-logo";
import { TopBar } from "@/components/top-bar";
import { PRIVACY_URL, TERMS_URL } from "@/constants/legal";
import { SUPPORT_EMAIL } from "@/constants/links";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import {
  type AppearancePreference,
  setAppearance,
  useAppearance,
} from "@/hooks/use-appearance";
import {
  useFindableByEmail,
  useSetFindableByEmail,
} from "@/hooks/use-contacts";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { AppleAccountMismatchError, deleteAccount } from "@/lib/account";
import { confirmWithApple, usesAppleSignIn } from "@/lib/apple-auth";
import {
  askForNotifications,
  getNotificationPermission,
  type NotificationPermission,
  notificationsSupported,
  registerPushToken,
  resumePushRegistration,
  unregisterPushToken,
} from "@/lib/notifications";
import { supabase } from "@/lib/supabase";

type AppearanceOptionValue = {
  value: AppearancePreference;
  label: string;
  icon: LucideIcon;
};

const APPEARANCE_OPTIONS: readonly AppearanceOptionValue[] = [
  { value: "system", label: "System", icon: Smartphone },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/**
 * Settings, opened from the gear on your profile: light or dark mode,
 * notifications (signed in), your account (Let contacts find me, Blocked
 * accounts), Contact us, then
 * Sign out and Delete account, and, at the bottom, TMDB's credit above small
 * links to the terms and privacy policy. Signed out, the account section
 * offers sign-up and sign-in instead.
 */
export default function SettingsScreen() {
  const { theme } = useTheme();
  const { preference } = useAppearance();
  const { session } = useSession();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <SettingsSection title="Appearance">
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Appearance"
            style={[
              styles.options,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            {APPEARANCE_OPTIONS.map((option, index) => (
              <View key={option.value}>
                {index > 0 && (
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                )}
                <AppearanceOption
                  {...option}
                  selected={option.value === preference}
                />
              </View>
            ))}
          </View>
        </SettingsSection>
        {session && notificationsSupported && (
          <SettingsSection title="Notifications">
            <SettingsCard>
              <NotificationsRow />
            </SettingsCard>
          </SettingsSection>
        )}
        <SettingsSection title="Account">
          {session ? (
            <SettingsCard>
              <FindableByEmailRow />
              <SettingsRow
                icon={UserX}
                label="Blocked accounts"
                onPress={() => router.push("/blocked")}
                chevron
              />
            </SettingsCard>
          ) : (
            <SignedOutAccountActions />
          )}
        </SettingsSection>
        <SettingsSection title="Support">
          <SettingsCard>
            <SettingsRow icon={Mail} label="Contact us" onPress={contactUs} />
          </SettingsCard>
        </SettingsSection>
        {session && <AccountActions />}
        <View style={styles.footer}>
          <TmdbCredit />
          <LegalLinks />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Sign out, and Delete account, which asks first, at the bottom of the screen.
 * Either way the session ends, and the root layout returns to the landing
 * screen, so neither navigates.
 */
function AccountActions() {
  const { session } = useSession();
  const [deleting, setDeleting] = useState(false);

  const handleSignOut = async () => {
    // While still signed in: stop this account's notifications on this phone.
    // (Deleting the account deletes its tokens with it.)
    await unregisterPushToken();
    const { error } = await supabase.auth.signOut();
    if (error) {
      // Still signed in, so notifications should be too.
      resumePushRegistration();
      registerPushToken().catch(() => undefined);
      Alert.alert("Couldn't sign out", error.message);
    }
  };

  const deleteForGood = async () => {
    setDeleting(true);
    try {
      // An Apple account confirms with Apple once more, so the deletion can
      // disconnect Cinebook from their Apple ID. Android can't show Apple's
      // sheet, so there the account is deleted without it.
      let appleCode: string | undefined;
      if (Platform.OS === "ios" && session && usesAppleSignIn(session.user)) {
        const code = await confirmWithApple();
        if (code === null) {
          setDeleting(false);
          return;
        }
        appleCode = code;
      }
      await deleteAccount(appleCode);
    } catch (error) {
      setDeleting(false);
      if (error instanceof AppleAccountMismatchError) {
        Alert.alert(
          "Use your Cinebook Apple ID",
          "That Apple ID isn't the one you sign in to Cinebook with. Nothing was deleted.",
        );
      } else {
        Alert.alert(
          "Couldn't delete your account",
          "Check your connection and try again.",
        );
      }
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete your account?",
      "Your profile, diary, ratings, watchlist and follows will be deleted for good. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: deleteForGood },
      ],
    );
  };

  return (
    <View style={styles.section}>
      <SecondaryButton label="Sign out" onPress={handleSignOut} />
      <SecondaryButton
        destructive
        label="Delete account"
        loading={deleting}
        onPress={handleDelete}
      />
    </View>
  );
}

/** Signed out: the way in. */
function SignedOutAccountActions() {
  return (
    <>
      <PrimaryButton
        label="Create account"
        onPress={() => router.push("/sign-up")}
      />
      <SecondaryButton
        label="Sign in"
        onPress={() => router.push("/sign-in")}
      />
    </>
  );
}

type AppearanceOptionProps = AppearanceOptionValue & { selected: boolean };

/** A row in the appearance list: its icon and name, and a check when chosen. */
function AppearanceOption({
  value,
  label,
  icon: Icon,
  selected,
}: AppearanceOptionProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={() => setAppearance(value)}
      style={({ pressed }) => [
        styles.option,
        pressed && { backgroundColor: theme.fieldButton },
      ]}
    >
      <Icon color={theme.textMuted} size={iconSize.md} />
      <Text style={[styles.optionLabel, { color: theme.text }]}>{label}</Text>
      {selected && <Check color={theme.text} size={iconSize.md} />}
    </Pressable>
  );
}

const PERMISSION_LABELS: Record<NotificationPermission, string> = {
  granted: "On",
  denied: "Off",
  undetermined: "Turn on",
};

/**
 * Whether push notifications are on. Tapping asks if they've never been asked
 * (iOS asks only once); after that only the phone's Settings can change it, so
 * it opens them.
 */
function NotificationsRow() {
  const [permission, setPermission] = useState<NotificationPermission | null>(
    null,
  );

  // Again on coming back to the app, e.g. from the phone's Settings.
  useEffect(() => {
    const refresh = () => {
      getNotificationPermission().then(setPermission, () => undefined);
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, []);

  const handlePress = async () => {
    if (permission === "undetermined") {
      const granted = await askForNotifications("settings");
      setPermission(granted ? "granted" : "denied");
    } else {
      await Linking.openSettings();
    }
  };

  return (
    <SettingsRow
      icon={Bell}
      label="Push notifications"
      value={permission ? PERMISSION_LABELS[permission] : undefined}
      disabled={permission === null}
      onPress={handlePress}
    />
  );
}

/**
 * Whether people who have your email in their contacts can find you on the
 * contacts screen (`profiles.findable_by_email`): a row in the Account card.
 * Its accessibility hint explains it; the Privacy Policy and Support page say
 * more. Can't be changed until it loads.
 */
function FindableByEmailRow() {
  const { theme } = useTheme();
  const findable = useFindableByEmail();
  const setFindable = useSetFindableByEmail();
  const switchOnColor = theme.accent ?? theme.text;

  return (
    <View style={styles.option}>
      <ContactIcon color={theme.textMuted} size={iconSize.md} />
      <Text style={[styles.optionLabel, { color: theme.text }]}>
        Let contacts find me
      </Text>
      {/* No taller than the icon, so the row is the same height as the
          others; the switch overflows into the row's padding. */}
      <View style={styles.switchSlot}>
        <Switch
          accessibilityLabel="Let contacts find me"
          accessibilityHint="People who have your email in their contacts can find you."
          value={findable.data ?? false}
          disabled={findable.data === undefined}
          onValueChange={(value) => setFindable.mutate(value)}
          trackColor={{ false: theme.borderStrong, true: switchOnColor }}
          ios_backgroundColor={theme.borderStrong}
          // Stands out on the track whichever color it is, as in the log
          // form.
          thumbColor={
            findable.data ? (theme.onAccent ?? theme.background) : undefined
          }
        />
      </View>
    </View>
  );
}

/**
 * Opens an email to support. Without a mail app (e.g. the Simulator), says
 * where to write instead.
 */
async function contactUs() {
  try {
    await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
  } catch {
    Alert.alert("Contact us", `Email us at ${SUPPORT_EMAIL}.`);
  }
}

type SettingsRowProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** Shown at the end, e.g. "On". */
  value?: string;
  /** A chevron at the end, for a row that opens a screen. */
  chevron?: boolean;
  /** Can't be pressed, e.g. until its value loads. */
  disabled?: boolean;
};

/** A row in a SettingsCard: an icon and label that do something. */
function SettingsRow({
  icon: Icon,
  label,
  onPress,
  value,
  chevron = false,
  disabled = false,
}: SettingsRowProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={value === undefined ? undefined : { text: value }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        pressed && { backgroundColor: theme.fieldButton },
      ]}
    >
      <Icon color={theme.textMuted} size={iconSize.md} />
      <Text style={[styles.optionLabel, { color: theme.text }]}>{label}</Text>
      {value !== undefined && (
        <Text style={[styles.optionValue, { color: theme.textMuted }]}>
          {value}
        </Text>
      )}
      {chevron && <ChevronRight color={theme.textMuted} size={iconSize.md} />}
    </Pressable>
  );
}

/**
 * The credit TMDB's API terms require: its logo and their notice, smaller than
 * Cinebook's own branding.
 */
function TmdbCredit() {
  const { theme } = useTheme();

  return (
    <View style={styles.credit}>
      <TmdbLogo />
      <Text style={[styles.legal, { color: theme.textSubtle }]}>
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </Text>
    </View>
  );
}

/** The privacy policy and terms, as a quiet line of links at the bottom. */
function LegalLinks() {
  const { theme } = useTheme();

  return (
    <Text style={[styles.legal, { color: theme.textSubtle }]}>
      <LegalLink label="Privacy Policy" url={PRIVACY_URL} />
      {"  ·  "}
      <LegalLink label="Terms of Service" url={TERMS_URL} />
    </Text>
  );
}

type LegalLinkProps = {
  label: string;
  url: string;
};

/** One link in `LegalLinks`, darker while pressed. */
function LegalLink({ label, url }: LegalLinkProps) {
  const { theme } = useTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Text
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      suppressHighlighting
      style={{ color: pressed ? theme.text : theme.textMuted }}
    >
      {label}
    </Text>
  );
}

type SettingsSectionProps = {
  title: string;
  children: ReactNode;
};

/** A group of settings under a small uppercase heading. */
function SettingsSection({ title, children }: SettingsSectionProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: theme.textMuted }]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/**
 * Rows grouped in one card, with dividers between them, like the Appearance
 * list. Every SettingsRow goes in one, even alone.
 */
function SettingsCard({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const rows = Children.toArray(children);

  return (
    <View
      style={[
        styles.options,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      {rows.map((row, index) => (
        <Fragment key={isValidElement(row) ? row.key : index}>
          {index > 0 && (
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
          )}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  // Lines up with the title.
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing["2xl"],
  },
  section: {
    gap: spacing.md,
  },
  options: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  optionLabel: {
    flex: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
  },
  optionValue: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  // As tall as the row's icon, with the switch centered in it.
  switchSlot: {
    height: iconSize.md,
    justifyContent: "center",
  },
  // Starts after the icon, lined up with the labels.
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.md * 2 + iconSize.md,
  },
  footer: {
    gap: spacing.lg,
  },
  credit: {
    alignItems: "center",
    gap: spacing.sm,
  },
  legal: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.caps,
    textTransform: "uppercase",
  },
});
