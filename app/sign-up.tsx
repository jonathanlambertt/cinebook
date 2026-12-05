import { router } from "expo-router";
import Lock from "lucide-react-native/icons/lock";
import Mail from "lucide-react-native/icons/mail";
import User from "lucide-react-native/icons/user";
import { useRef, useState } from "react";
import { Alert, StyleSheet, Text, type TextInputInstance } from "react-native";

import { AppleSignIn } from "@/components/apple-sign-in";
import { AuthForm } from "@/components/auth-form";
import { PrimaryButton, TextButton } from "@/components/button";
import { LegalNotice } from "@/components/legal-notice";
import { TextField } from "@/components/text-field";
import { fontFamily, fontSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { identify, track } from "@/lib/analytics";
import { DISPLAY_NAME_MAX_LENGTH } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

/** Supabase's minimum password length (Authentication settings). */
const MIN_PASSWORD_LENGTH = 6;

/** Create an account with a display name, email and password. */
export default function SignUpScreen() {
  const { theme } = useTheme();
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const canSubmit =
    email.trim().length > 0 && password.length >= MIN_PASSWORD_LENGTH;

  const handleSignUp = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // The database copies display_name into the new profile.
      options: { data: { display_name: displayName.trim() || null } },
    });
    setLoading(false);

    if (error) {
      Alert.alert("Couldn't create your account", error.message);
      return;
    }
    // So no one can find out who has an account, Supabase reports success for
    // an email that's already registered, but with no identities.
    if (data.user?.identities?.length === 0) {
      Alert.alert(
        "Email already registered",
        "An account with this email already exists. Try signing in instead.",
      );
      return;
    }
    // Mixpanel joins this to the account at identify: now, or when they first
    // sign in, if the account needs confirming first (below).
    if (data.session) {
      identify(data.session.user.id);
    }
    track("Signed Up", { method: "email" });
    // Only happens if email confirmation is turned on in Supabase: the account
    // exists, but can't sign in until the email's link is opened.
    if (!data.session) {
      Alert.alert(
        "Confirm your email",
        "Open the link we emailed you, then sign in.",
      );
    }
    // Otherwise the session changes, and the root layout moves on to the
    // Search tab.
  };

  return (
    <AuthForm
      title="Create your account"
      fields={
        <>
          <TextField
            icon={User}
            placeholder="Display name"
            value={displayName}
            onChangeText={setDisplayName}
            // The database's limit, which the new profile has to meet.
            maxLength={DISPLAY_NAME_MAX_LENGTH}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <TextField
            ref={emailRef}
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
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={handleSignUp}
          />
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            At least {MIN_PASSWORD_LENGTH} characters.
          </Text>
        </>
      }
      actions={
        <>
          <PrimaryButton
            label="Create account"
            onPress={handleSignUp}
            disabled={!canSubmit}
            loading={loading}
          />
          <AppleSignIn type="sign-up" />
          {/* Replaces this screen, so Back still returns to the landing screen. */}
          <TextButton
            label="Have an account? Sign in"
            onPress={() => router.replace("/sign-in")}
          />
          <LegalNotice />
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  hint: {
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
});
