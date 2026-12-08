import { router } from "expo-router";
import Lock from "lucide-react-native/icons/lock";
import Mail from "lucide-react-native/icons/mail";
import { useRef, useState } from "react";
import { Alert, type TextInputInstance } from "react-native";

import { AppleSignIn } from "@/components/apple-sign-in";
import { AuthForm } from "@/components/auth-form";
import { PrimaryButton, TextButton } from "@/components/button";
import { LegalNotice } from "@/components/legal-notice";
import { TextField } from "@/components/text-field";
import { identify, track } from "@/lib/analytics";
import { supabase } from "@/lib/supabase";

/**
 * Sign in with email and password, or, on iOS, with Apple below an "or"
 * divider. The Sign in screen (app/sign-in.tsx).
 */
export function SignInForm() {
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const canSubmit = email.trim().length > 0 && password.length > 0;

  const handleSignIn = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) {
      Alert.alert("Couldn't sign in", error.message);
      return;
    }
    identify(data.user.id);
    track("Signed In", { method: "email" });
    // On success the session changes, and the root layout's guards move on to
    // the Search tab.
  };

  return (
    <AuthForm
      title="Welcome back"
      fields={
        <>
          <TextField
            icon={Mail}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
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
          <TextButton
            label="No account? Sign up"
            onPress={() => router.replace("/sign-up")}
          />
          <LegalNotice />
        </>
      }
    />
  );
}
