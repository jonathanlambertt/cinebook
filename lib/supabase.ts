import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

import type { Database } from "@/lib/database.types";

// Expo only fills these in when they're written out exactly like this.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set. Add them to .env.local, as the README explains, then restart the dev server.",
  );
}

/**
 * The Supabase client: accounts, the database, and the tmdb edge function. The
 * publishable key is meant to be in the app; row level security and grants
 * decide what it can reach.
 */
export const supabase = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      // Keeps people signed in between launches.
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      // Sessions never arrive in a URL in a native app.
      detectSessionInUrl: false,
    },
  },
);

// The session refreshes on a timer that doesn't run while the app is in the
// background, so stop it there and start it again on return.
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
