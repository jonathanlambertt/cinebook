import { Tabs } from "expo-router/js-tabs";
import BookOpen from "lucide-react-native/icons/book-open";
import Search from "lucide-react-native/icons/search";
import User from "lucide-react-native/icons/user";

import { ActivityIcon } from "@/components/activity-icon";
import { TabBar } from "@/components/tab-bar";

/**
 * The signed-in part of the app: one screen per tab, and the log button in the
 * middle of the tab bar (`TabBar`), which draws each tab from its options here.
 */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: ({ color, size }) => <Search color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="diary"
        options={{
          title: "Diary",
          tabBarIcon: ({ color, size }) => (
            <BookOpen color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Activity",
          tabBarIcon: ({ color, size }) => (
            <ActivityIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
