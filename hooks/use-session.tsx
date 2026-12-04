import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react";

import { identify, reset } from "@/lib/analytics";
import { queryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";

type SessionState = {
  /** Null when signed out. */
  session: Session | null;
  /** True until the saved session, if any, has been read from storage. */
  loading: boolean;
};

const SessionContext = createContext<SessionState>({
  session: null,
  loading: true,
});

/** Provides the signed-in session to `useSession`. Wraps the whole app. */
export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({
    session: null,
    loading: true,
  });

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setState({ session: data.session, loading: false }))
      // Couldn't read the saved session: carry on signed out rather than
      // leaving the splash screen up for good.
      .catch(() => setState({ session: null, loading: false }));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // So the next account never sees the last one's data.
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        reset();
      }
      // Also at launch, when the saved session arrives, as Mixpanel asks.
      if (session) {
        identify(session.user.id);
      }
      setState({ session, loading: false });
    });

    return () => subscription.unsubscribe();
  }, []);

  return <SessionContext value={state}>{children}</SessionContext>;
}

/** The signed-in session (null when signed out), and whether it's still loading. */
export function useSession() {
  return useContext(SessionContext);
}
