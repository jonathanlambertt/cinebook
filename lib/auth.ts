/**
 * Signing in with a password, by email or by username.
 */

import { FunctionsHttpError, type User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

/** What the `sign-in` edge function answers with. */
type SignInResponse = { access_token: string; refresh_token: string };

/**
 * Whether what was typed into "Email or username" is an email. Usernames
 * can't contain an @, but people may type one in front of theirs.
 */
export function isEmail(identifier: string): boolean {
  return identifier.trim().indexOf("@") > 0;
}

/**
 * Signs in with an email or a username, and a password. On success the
 * session changes, and the root layout's guards move on by themselves.
 *
 * Supabase Auth signs in only by email, so a username goes to the `sign-in`
 * edge function, which looks up its email (that takes the secret key, and the
 * email never reaches the app), signs in and sends back the session.
 */
export async function signInWithPassword(
  identifier: string,
  password: string,
): Promise<{ user: User; method: "email" | "username" }> {
  if (isEmail(identifier)) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: identifier.trim(),
      password,
    });
    if (error) throw error;
    return { user: data.user, method: "email" };
  }

  const { data, error } = await supabase.functions.invoke<SignInResponse>(
    "sign-in",
    { method: "POST", body: { username: identifier, password } },
  );
  if (error) throw await signInError(error);
  if (!data) throw new Error("Couldn't sign in");

  const { data: session, error: sessionError } =
    await supabase.auth.setSession(data);
  if (sessionError) throw sessionError;
  if (!session.user) throw new Error("Couldn't sign in");
  return { user: session.user, method: "username" };
}

/** The function's own error message, such as "Invalid login credentials". */
async function signInError(error: Error): Promise<Error> {
  if (error instanceof FunctionsHttpError) {
    const response: Response = error.context;
    try {
      const body = (await response.json()) as { error?: unknown };
      if (typeof body.error === "string") return new Error(body.error);
    } catch {
      // Not the function's JSON, e.g. the platform's own error page.
    }
  }
  return new Error("Couldn't sign in. Check your connection and try again.");
}
