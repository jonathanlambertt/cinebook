import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import {
  type BottomTabBarProps,
  BottomTabBarHeightCallbackContext,
} from "expo-router/js-tabs";
import Plus from "lucide-react-native/icons/plus";
import { Fragment, use, useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { openJoin } from "@/components/require-sign-in";
import {
  fontFamily,
  fontSize,
  iconSize,
  radius,
  spacing,
  tabBar,
} from "@/constants/theme";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";

/**
 * The tab bar: a tab for each screen, and a round button in the middle that
 * opens the log flow. The stock tab bar has no room for a button that isn't a
 * tab, hence this one. Each tab's title and icon come from its screen's
 * options.
 */
export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { theme } = useTheme();
  const onHeightChange = use(BottomTabBarHeightCallbackContext);
  const keyboardShown = useAndroidKeyboardShown();
  // Before this tab, so half the tabs sit on each side of the button.
  const logSlotIndex = Math.ceil(state.routes.length / 2);

  // On Android the window shrinks for the keyboard, which would push the bar
  // up on top of it, so the bar hides instead, as the stock one did.
  if (keyboardShown) {
    return null;
  }

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => onHeightChange?.(event.nativeEvent.layout.height)}
      style={[
        styles.bar,
        {
          height: tabBar.height + insets.bottom,
          paddingBottom: insets.bottom,
          paddingHorizontal: Math.max(insets.left, insets.right),
          backgroundColor: theme.background,
          borderTopColor: theme.border,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = index === state.index;
        const title = options.title ?? route.name;
        const color = focused
          ? (theme.accent ?? theme.text)
          : theme.textSubtle;

        const handlePress = () => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const handleLongPress = () => {
          emitter.emit({ type: "tabLongPress", target: route.key });
        };

        return (
          <Fragment key={route.key}>
            {index === logSlotIndex && <LogButton />}
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={options.tabBarAccessibilityLabel ?? title}
              accessibilityState={{ selected: focused }}
              onPress={handlePress}
              onLongPress={handleLongPress}
              style={styles.tab}
            >
              {options.tabBarIcon?.({ focused, color, size: iconSize.lg })}
              {/* The bar has a fixed height, so the label can't grow with the
                  system text size. */}
              <Text allowFontScaling={false} style={[styles.label, { color }]}>
                {title}
              </Text>
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}

/**
 * Opens the log flow, or signed out, asks them to sign up first. The opposite
 * of the theme, dark in light mode and light in dark mode, like the primary
 * button, until there's a brand accent.
 */
function LogButton() {
  const { theme } = useTheme();
  const { session } = useSession();
  const background = theme.accent ?? theme.text;
  const backgroundPressed = theme.accentPressed ?? theme.textMuted;
  const iconColor = theme.onAccent ?? theme.background;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (session) {
      router.push("/log");
    } else {
      openJoin("log");
    }
  };

  return (
    <View style={styles.logSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log a movie"
        onPress={handlePress}
        style={({ pressed }) => [
          styles.logButton,
          { backgroundColor: pressed ? backgroundPressed : background },
        ]}
      >
        <Plus color={iconColor} size={iconSize.lg} />
      </Pressable>
    </View>
  );
}

/** Whether the keyboard is up, on Android. Always false on iOS. */
function useAndroidKeyboardShown(): boolean {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const showListener = Keyboard.addListener("keyboardDidShow", () =>
      setShown(true),
    );
    const hideListener = Keyboard.addListener("keyboardDidHide", () =>
      setShown(false),
    );
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  return shown;
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.medium,
  },
  logSlot: {
    width: tabBar.logSlotWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  logButton: {
    width: tabBar.logButtonSize,
    height: tabBar.logButtonSize,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
