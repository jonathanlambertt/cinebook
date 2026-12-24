// One import per weight: importing from the package root bundles every weight.
import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { router, Stack, useRootNavigationState } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Toast } from "@/components/toast";
import { splashFadeMs, statusBarStyle } from "@/constants/theme";
import { useAppearance } from "@/hooks/use-appearance";
import { useGuestRatings } from "@/hooks/use-guest-ratings";
import { prefetchPopularMovies } from "@/hooks/use-movies";
import { useOnboarded } from "@/hooks/use-onboarding";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { useSaveGuestRatings } from "@/hooks/use-save-guest-ratings";
import { useScreenTracking } from "@/hooks/use-screen-tracking";
import { SessionProvider, useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { clearGuestState } from "@/lib/guest-ratings";
import { isNewAccount } from "@/lib/new-account";
import { takePendingProfile } from "@/lib/pending-profile";
import { queryClient } from "@/lib/query-client";

// Keep the splash screen (the wordmark, in the phone's light or dark mode: it
// shows before the app can read its own setting) up until Figtree has loaded,
// so text never flashes in the system font, and until the saved session is
// read, so someone signed in never glimpses the landing screen, and until the
// saved light or dark mode choice is read, so the app doesn't open in the
// wrong one, and until any ratings made without an account are. It also waits,
// a few seconds at most, for this week's popular movies, their first screen of
// posters and the "You might like" picks, so Search (or the landing screen's
// wall) opens with them already there. The screens render behind it meanwhile.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: splashFadeMs });
const popularMoviesPrefetched = prefetchPopularMovies();

export default function RootLayout() {
  return (
    // Gesture handler's gestures only work inside this.
    <GestureHandlerRootView style={styles.root}>
      <SessionProvider>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <RootNavigator />
            {/* After the screens, so it's drawn over them. */}
            <Toast />
          </SafeAreaProvider>
        </QueryClientProvider>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Every screen, split by who can see it: the landing and sign-in screens only
 * when signed out; the tabs, movie screen, rate screen and Settings by
 * everyone, so people can try the app without an account; the rest only when
 * signed in. While a
 * signed-in account still needs onboarding, the screens for everyone are
 * closed and onboarding is open instead, so it's where the app goes, and
 * finishing it opens the rest, starting with Search.
 *
 * Signing in flips the guards, which close the sign-in screens, and the effect
 * below then opens the Search tab (unless onboarding comes first), and over it
 * any profile link opened while signed out. Signing out (or deleting your
 * account) goes back to the landing screen, from the same effect.
 */
function RootNavigator() {
  const { scheme, theme } = useTheme();
  const { session, loading: sessionLoading } = useSession();
  const { loaded: appearanceLoaded } = useAppearance();
  const { loaded: guestRatingsLoaded } = useGuestRatings();
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  // On a font error, render anyway and let text fall back to the system font.
  const ready =
    (fontsLoaded || fontError) &&
    !sessionLoading &&
    appearanceLoaded &&
    guestRatingsLoaded;
  const [popularMoviesLoaded, setPopularMoviesLoaded] = useState(false);
  useEffect(() => {
    popularMoviesPrefetched.then(() => setPopularMoviesLoaded(true));
  }, []);
  useEffect(() => {
    if (ready && popularMoviesLoaded) {
      SplashScreen.hideAsync();
    }
  }, [ready, popularMoviesLoaded]);
  const signedIn = session !== null;
  useScreenTracking(Boolean(ready), signedIn);

  // Whether this account still needs onboarding. A sign-in that just made the
  // account needs it before its profile has loaded to say so, so the guards
  // can send it there in the same render, without showing Search first. Worked
  // out as the session changes (not at launch), during render.
  const userId = session?.user.id;
  const onboarded = useOnboarded();
  useSaveGuestRatings(guestRatingsLoaded ? userId : undefined);
  const [lastUserId, setLastUserId] = useState(userId);
  const [newAccountId, setNewAccountId] = useState<string | null>(null);
  if (userId !== lastUserId) {
    setLastUserId(userId);
    setNewAccountId(
      session !== null && isNewAccount(session.user) ? session.user.id : null,
    );
  }
  const needsOnboarding =
    signedIn &&
    (onboarded === false ||
      (onboarded === undefined && newAccountId === userId));

  // Signing in or out starts again from a known screen, with nothing to go
  // back to. After signing out that's the landing screen: the guards alone
  // would leave you on whatever screen you were on that's open to everyone,
  // such as Settings. After signing in it's onboarding for a new account,
  // which the guards open by themselves, or else the Search tab, even if you
  // signed in from a prompt on another tab, or from the join sheet on a movie.
  // An effect, so it runs once the guards have closed the screens that need
  // (or lack) an account. Only when the session changes, not when the saved
  // one is read at launch.
  const wasSignedIn = useRef(signedIn);
  useEffect(() => {
    if (wasSignedIn.current !== signedIn) {
      if (!signedIn) {
        // Any that never reached this account mustn't go to the next one.
        clearGuestState();
        if (router.canDismiss()) {
          router.dismissAll();
        }
        router.replace("/");
      } else if (!needsOnboarding) {
        if (router.canDismiss()) {
          router.dismissAll();
        }
        router.navigate("/search");
        // A profile link opened while signed out (app/u/[username].tsx). A
        // new account's onboarding suggests following them instead.
        const pendingProfile = takePendingProfile();
        if (pendingProfile) {
          router.push({
            pathname: "/u/[username]",
            params: { username: pendingProfile },
          });
        }
      }
    }
    wasSignedIn.current = signedIn;
  }, [signedIn, needsOnboarding]);

  // After the effect above, so a notification tapped before signing in opens
  // over Search rather than under it.
  const navigationReady = Boolean(useRootNavigationState()?.key);
  usePushNotifications(
    Boolean(ready) && navigationReady && signedIn && onboarded === true,
    userId,
  );

  if (!ready) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
        // Set on every screen: left unset, iOS follows the phone's light or
        // dark setting rather than the app's, and re-checks it on every
        // navigation, so it could flip back to the wrong one.
        statusBarStyle: statusBarStyle[scheme],
      }}
    >
      {/* Each group says where its screens go once closed. Otherwise Expo
          Router picks the first open route in file order, which during
          onboarding is the log modal. */}
      <Stack.Protected
        guard={!signedIn}
        redirectTo={needsOnboarding ? "/onboarding" : "/search"}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up/index" />
        <Stack.Screen name="join" options={{ presentation: "modal" }} />
      </Stack.Protected>
      {/* Before everything else, so it's where a new account lands. */}
      <Stack.Protected guard={needsOnboarding} redirectTo="/search">
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      {/* Open to everyone, except during onboarding. The tabs come first, so
          signing in from the landing screen, or finishing onboarding, goes to
          Search. */}
      <Stack.Protected guard={!needsOnboarding} redirectTo="/onboarding">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="movie/[id]" />
        {/* Guests can rate a few movies too (lib/guest-ratings.ts). */}
        <Stack.Screen name="rate/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="settings" />
        {/* Profile links: it opens the profile itself once signed in. */}
        <Stack.Screen name="u/[username]" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn} redirectTo="/">
        <Stack.Screen name="log" options={{ presentation: "modal" }} />
        <Stack.Screen name="entry/[id]" />
        <Stack.Screen
          name="edit-log/[id]"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="find-people" />
        <Stack.Screen name="contacts" />
        <Stack.Screen name="user/[id]/index" />
        <Stack.Screen name="user/[id]/followers" />
        <Stack.Screen name="user/[id]/following" />
        <Stack.Screen name="user/[id]/watchlist" />
        <Stack.Screen name="user/[id]/diary" />
        <Stack.Screen
          name="edit-profile"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="report/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="blocked" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
