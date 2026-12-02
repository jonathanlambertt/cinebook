import { Tabs } from "expo-router/js-tabs";
import Bookmark from "lucide-react-native/icons/bookmark";
import House from "lucide-react-native/icons/house";
import User from "lucide-react-native/icons/user";
import { StyleSheet, Text } from "react-native";

import { fontFamily, fontSize, iconSize } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/** The signed-in part of the app: one screen per tab. */
export default function TabsLayout() {
  const { theme } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent ?? theme.text,
        tabBarInactiveTintColor: theme.textSubtle,
        tabBarStyle: {
          backgroundColor: theme.background,
          borderColor: theme.border,
        },
        tabBarIconStyle: styles.icon,
        // Wide screens would put the label beside the icon.
        tabBarLabelPosition: "below-icon",
        // Keeps the bar from sitting on top of the keyboard on Android.
        tabBarHideOnKeyboard: true,
        // A custom label, because the default one sets fontWeight. The bar has
        // a fixed height, so the label doesn't scale with the system text size.
        tabBarLabel: ({ color, children }) => (
          <Text allowFontScaling={false} style={[styles.label, { color }]}>
            {children}
          </Text>
        ),
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <House color={color} size={iconSize.lg} />,
        }}
      />
      <Tabs.Screen
        name="watchlist"
        options={{
          title: "Watchlist",
          tabBarIcon: ({ color }) => (
            <Bookmark color={color} size={iconSize.lg} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => <User color={color} size={iconSize.lg} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  // Shorter than the default icon box, to leave room for the label.
  icon: {
    height: iconSize.lg,
  },
  label: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.medium,
  },
});
