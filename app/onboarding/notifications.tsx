import Bell from "lucide-react-native/icons/bell";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, TextButton } from "@/components/button";
import {
  fontFamily,
  fontSize,
  iconSize,
  iconStrokeWidth,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useFinishOnboarding } from "@/hooks/use-onboarding";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { askForNotifications } from "@/lib/notifications";

/**
 * Onboarding's last step, after Find your friends, and only when the phone
 * hasn't been asked about notifications yet: what they're for, then the
 * system's prompt, which iOS shows only once. Either button finishes
 * onboarding, and the root layout moves on to Search. No way back, since the
 * friends step is already done.
 */
export default function NotificationsStep() {
  const { theme } = useTheme();
  const finishOnboarding = useFinishOnboarding();
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    track("Onboarding Step Viewed", { step: "notifications" });
  }, []);

  const turnOn = async () => {
    if (asking) return;
    setAsking(true);
    try {
      await askForNotifications("onboarding");
    } catch (error) {
      // Onboarding goes on either way; Settings can try again.
      console.warn("Couldn't ask for notifications:", error);
    }
    finishOnboarding.mutate();
  };

  const skip = () => {
    track("Onboarding Step Skipped", { step: "notifications" });
    finishOnboarding.mutate();
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Bell
            color={theme.textSubtle}
            size={iconSize["2xl"]}
            strokeWidth={iconStrokeWidth.thin}
          />
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: theme.text }]}
          >
            Know when friends follow you
          </Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            Turn on notifications to hear when someone follows you, so you can
            follow them back.
          </Text>
        </View>
        <View style={styles.actions}>
          <PrimaryButton
            label="Turn on notifications"
            loading={asking}
            onPress={turnOn}
          />
          <TextButton label="Not now" onPress={skip} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.lg * 2,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    justifyContent: "space-between",
  },
  header: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  title: {
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
    textAlign: "center",
  },
  body: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  actions: {
    gap: spacing.xs,
  },
});
