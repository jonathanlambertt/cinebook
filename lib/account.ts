/**
 * The signed-in user's account itself, as opposed to what's in it.
 */

import { supabase } from "@/lib/supabase";

/**
 * Deletes the signed-in user's account for good, with everything in it: their
 * profile, diary, ratings, watchlist and follows. Then signs out on this
 * device, which clears the query cache and returns to the landing screen.
 *
 * Only the `delete-account` edge function can delete a user, since it takes
 * the secret key.
 */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke("delete-account", {
    method: "POST",
  });
  if (error) throw error;

  // Only on this device: the session is already gone from the server.
  const { error: signOutError } = await supabase.auth.signOut({
    scope: "local",
  });
  if (signOutError) throw signOutError;
}
