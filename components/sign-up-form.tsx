import { router } from "expo-router";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Lock from "lucide-react-native/icons/lock";
import Mail from "lucide-react-native/icons/mail";
import { useRef, useState } from "react";
import { Alert, StyleSheet, Text, type TextInputInstance } from "react-native";

import { AppleSignIn } from "@/components/apple-sign-in";
import { AuthForm } from "@/components/auth-form";
import { PrimaryButton, PromptButton } from "@/components/button";
import { LegalNotice } from "@/components/legal-notice";
import { TextField } from "@/components/text-field";
import { fontFamily, fontSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { identify, track } from "@/lib/analytics";
import { getGuestState } from "@/lib/guest-ratings";
import { peekPendingProfile } from "@/lib/pending-profile";
import { supabase } from "@/lib/supabase";

/** Supabase's minimum password length (Authentication settings). */
const MIN_PASSWORD_LENGTH = 6;

/**
 * Get started (app/sign-up/index.tsx): create an account with an email and
 * password, or, on iOS, with Apple below an "or" divider. Their name comes
 * next, in onboarding.
 */
export function SignUpForm() {
  const { theme } = useTheme();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const canSubmit =
    email.trim().length > 0 && password.length >= MIN_PASSWORD_LENGTH;

  const handleSignUp = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    // Before signing up, which starts moving them to the account.
    const guest = getGuestState();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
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
    track("Signed Up", {
      method: "email",
      invited: peekPendingProfile() !== null,
      from_guest: guest.started || guest.ratings.length > 0,
      guest_rating_count: guest.ratings.length,
    });
    // Only happens if email confirmation is turned on in Supabase: the account
    // exists, but can't sign in until the email's link is opened.
    if (!data.session) {
      Alert.alert(
        "Confirm your email",
        "Open the link we emailed you, then sign in.",
      );
    }
    // Otherwise the session changes, and the root layout moves on to
    // onboarding.
  };

  return (
    <AuthForm
      title="Create your account"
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
            label="Continue"
            icon={ArrowRight}
            iconPosition="end"
            onPress={handleSignUp}
            disabled={!canSubmit}
            loading={loading}
          />
          <AppleSignIn divider />
          {/* Replaces this screen, so Back returns to where it did. */}
          <PromptButton
            prompt="Have an account?"
            label="Sign in"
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
