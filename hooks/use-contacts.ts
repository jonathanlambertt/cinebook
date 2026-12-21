import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert, AppState } from "react-native";

import { useSession } from "@/hooks/use-session";
import type { ContactsSource } from "@/lib/analytics";
import {
  type ContactsAccess,
  getContactsAccess,
  getFindableByEmail,
  matchContacts,
  requestContactsAccess,
  setFindableByEmail,
} from "@/lib/contacts";

// Signing out clears the query cache, so the keys needn't say who's signed
// in.
const contactMatchesKey = ["contacts", "matches"];
const findableByEmailKey = (userId: string | undefined) => [
  "contacts",
  "findable-by-email",
  userId,
];

/**
 * Whether the app can read contacts, null until known, and `request`, which
 * shows the system's prompt. Checked again on coming back to the app, e.g.
 * from the phone's Settings.
 */
export function useContactsAccess(source: ContactsSource) {
  const [access, setAccess] = useState<ContactsAccess | null>(null);

  useEffect(() => {
    const refresh = () => {
      getContactsAccess().then(setAccess, () => setAccess("denied"));
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, []);

  const request = async () => {
    try {
      setAccess(await requestContactsAccess(source));
    } catch {
      setAccess("denied");
    }
  };

  return { access, request };
}

/**
 * Which of the phone's contacts are on Cinebook, and the rest to invite. Off
 * until `enabled` (contacts access is given).
 */
export function useContactMatches(source: ContactsSource, enabled: boolean) {
  return useQuery({
    queryKey: contactMatchesKey,
    queryFn: ({ signal }) => matchContacts(source, signal),
    enabled,
    // Contacts rarely change while the screen is open; "Choose more
    // contacts" refetches.
    staleTime: 5 * 60 * 1000,
  });
}

/** Whether people with your email in their contacts can find you. */
export function useFindableByEmail() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: findableByEmailKey(userId),
    queryFn: ({ signal }) => {
      // Only signed-in screens can reach this.
      if (userId === undefined) throw new Error("Not signed in");
      return getFindableByEmail(userId, signal);
    },
  });
}

/**
 * Turns "Let contacts find me" on or off. The switch moves at once, and back
 * if saving fails.
 */
export function useSetFindableByEmail() {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const queryKey = findableByEmailKey(session?.user.id);

  return useMutation({
    mutationFn: (findable: boolean) => {
      if (!session) throw new Error("Not signed in");
      return setFindableByEmail(session.user.id, findable);
    },
    onMutate: async (findable) => {
      // So a fetch that started before this change can't overwrite it.
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<boolean>(queryKey);
      queryClient.setQueryData(queryKey, findable);
      return { previous };
    },
    onError: (_error, _findable, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      Alert.alert(
        "Couldn't save that",
        "Check your connection and try again.",
      );
    },
  });
}
