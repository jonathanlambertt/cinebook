// One import per weight: importing from the package root bundles every weight.
import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useAppearance } from "@/hooks/use-appearance";
import { useScreenTracking } from "@/hooks/use-screen-tracking";
import { SessionProvider, useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { queryClient } from "@/lib/query-client";

// Keep the splash screen up until Figtree has loaded, so text never flashes in
// the system font, and until the saved session is read, so someone signed in
// never glimpses the landing screen, and until the saved light or dark mode
// choice is read, so the app doesn't open in the wrong one.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    // Gesture handler's gestures only work inside this.
    <GestureHandlerRootView style={styles.root}>
      <SessionProvider>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            {/* First, so a screen's own StatusBar mounts after it and wins. */}
            <StatusBar style="auto" />
            <RootNavigator />
          </SafeAreaProvider>
        </QueryClientProvider>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Every screen, split by who can see it: the landing and sign-in screens only
 * when signed out; the tabs, movie screen and Settings by everyone, so people
 * can browse movies without an account; the rest only when signed in.
 *
 * Signing in flips the guards, which close the sign-in screens, and the effect
 * below then opens the Search tab. Signing out (or deleting your account) goes
 * back to the landing screen, from the same effect.
 */
function RootNavigator() {
  const { theme } = useTheme();
  const { session, loading: sessionLoading } = useSession();
  const { loaded: appearanceLoaded } = useAppearance();
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  // On a font error, render anyway and let text fall back to the system font.
  const ready =
    (fontsLoaded || fontError) && !sessionLoading && appearanceLoaded;
  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);
  useScreenTracking(Boolean(ready));

  const signedIn = session !== null;

  // Signing in or out starts again from a known screen, with nothing to go
  // back to. After signing out that's the landing screen: the guards alone
  // would leave you on whatever screen you were on that's open to everyone,
  // such as Settings. After signing in it's the Search tab, even if you signed
  // in from a prompt on another tab, or from the join sheet on a movie. An
  // effect, so it runs once the guards have closed the screens that need (or
  // lack) an account. Only when the session changes, not when the saved one is
  // read at launch.
  const wasSignedIn = useRef(signedIn);
  useEffect(() => {
    if (wasSignedIn.current !== signedIn) {
      if (router.canDismiss()) {
        router.dismissAll();
      }
      if (signedIn) {
        router.navigate("/search");
      } else {
        router.replace("/");
      }
    }
    wasSignedIn.current = signedIn;
  }, [signedIn]);

  if (!ready) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="about" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="join" options={{ presentation: "modal" }} />
      </Stack.Protected>
      {/* Open to everyone. The tabs come first, so signing in from the landing
          screen goes to Search. */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="movie/[id]" />
      <Stack.Screen name="settings" />
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="rate/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="log" options={{ presentation: "modal" }} />
        <Stack.Screen name="find-people" />
        <Stack.Screen name="user/[id]/index" />
        <Stack.Screen name="user/[id]/followers" />
        <Stack.Screen name="user/[id]/following" />
        <Stack.Screen name="user/[id]/watchlist" />
        <Stack.Screen
          name="edit-profile"
          options={{ presentation: "modal" }}
        />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
