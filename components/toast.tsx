import Check from "lucide-react-native/icons/check";
import { useEffect, useSyncExternalStore } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  ReduceMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  fontFamily,
  fontSize,
  iconSize,
  maxContentWidth,
  radius,
  spacing,
  toast as toastTiming,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { getToast, hideToast, subscribeToToast } from "@/lib/toast";

/**
 * Draws the toast that `showToast` (lib/toast.ts) asks for: a dark pill (light
 * in dark mode) with a checkmark, at the top of the screen under the status
 * bar, that fades away after a few seconds. Touches go through it. The root layout has the only one.
 */
export function Toast() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useSyncExternalStore(subscribeToToast, getToast);

  useEffect(() => {
    if (!toast) return;
    // Android reads it out as a live region instead.
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(toast.text);
    }
    const timeout = setTimeout(
      () => hideToast(toast.id),
      toastTiming.visibleMs,
    );
    return () => clearTimeout(timeout);
  }, [toast]);

  return (
    <View
      style={[styles.container, { top: insets.top + spacing.sm }]}
    >
      {toast && (
        <Animated.View
          key={toast.id}
          accessibilityLiveRegion="polite"
          entering={FadeInUp.duration(toastTiming.fadeMs).reduceMotion(
            ReduceMotion.System,
          )}
          exiting={FadeOutUp.duration(toastTiming.fadeMs).reduceMotion(
            ReduceMotion.System,
          )}
          style={[styles.toast, { backgroundColor: theme.text }]}
        >
          <Check color={theme.background} size={iconSize.md} />
          <Text
            numberOfLines={2}
            style={[styles.text, { color: theme.background }]}
          >
            {toast.text}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    pointerEvents: "none",
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: maxContentWidth,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    gap: spacing.sm,
  },
  text: {
    flexShrink: 1,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
});
