import { router } from "expo-router";
import AtSign from "lucide-react-native/icons/at-sign";
import Lock from "lucide-react-native/icons/lock";
import { useRef, useState } from "react";
import { Alert, type TextInputInstance } from "react-native";

import { AppleSignIn } from "@/components/apple-sign-in";
import { AuthForm } from "@/components/auth-form";
import { PrimaryButton, PromptButton } from "@/components/button";
import { LegalNotice } from "@/components/legal-notice";
import { TextField } from "@/components/text-field";
import { identify, track } from "@/lib/analytics";
import { signInWithPassword } from "@/lib/auth";

/**
 * Sign in with an email or username and a password, or, on iOS, with Apple
 * below an "or" divider. The Sign in screen (app/sign-in.tsx).
 */
export function SignInForm() {
  const passwordRef = useRef<TextInputInstance>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const canSubmit = identifier.trim().length > 0 && password.length > 0;

  const handleSignIn = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    let result: Awaited<ReturnType<typeof signInWithPassword>>;
    try {
      result = await signInWithPassword(identifier, password);
    } catch (error) {
      Alert.alert(
        "Couldn't sign in",
        error instanceof Error ? error.message : String(error),
      );
      return;
    } finally {
      setLoading(false);
    }
    identify(result.user.id);
    track("Signed In", { method: result.method });
    // On success the session changes, and the root layout's guards move on to
    // the Search tab.
  };

  return (
    <AuthForm
      title="Welcome back"
      fields={
        <>
          <TextField
            icon={AtSign}
            placeholder="Email or username"
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            // "username" so password managers fill in the email or username
            // saved with the password.
            autoComplete="username"
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <TextField
            ref={passwordRef}
            icon={Lock}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secure
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleSignIn}
          />
        </>
      }
      actions={
        <>
          <PrimaryButton
            label="Sign in"
            onPress={handleSignIn}
            disabled={!canSubmit}
            loading={loading}
          />
          <AppleSignIn divider />
          {/* Replaces this screen, so Back still returns to the landing screen. */}
          <PromptButton
            prompt="No account?"
            label="Sign up"
            onPress={() => router.replace("/sign-up")}
          />
          <LegalNotice />
        </>
      }
    />
  );
}
