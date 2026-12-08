import { router } from "expo-router";
import Mail from "lucide-react-native/icons/mail";
import { StyleSheet, View } from "react-native";

import { AppleSignIn } from "@/components/apple-sign-in";
import { AuthForm } from "@/components/auth-form";
import { SecondaryButton, TextButton } from "@/components/button";
import { LegalNotice } from "@/components/legal-notice";
import { spacing } from "@/constants/theme";

/**
 * Get started on iOS: Continue with email, which opens the sign-up form
 * (app/sign-up/email.tsx), then Continue with Apple, and a link to Sign in.
 * Android has no Apple button, so it shows the form straight away instead
 * (app/sign-up/index.tsx).
 */
export function SignUpChoices() {
  return (
    <AuthForm
      title="Create your account"
      actions={
        <>
          <View style={styles.choices}>
            <SecondaryButton
              icon={Mail}
              label="Continue with email"
              onPress={() => router.push("/sign-up/email")}
            />
            <AppleSignIn />
          </View>
          {/* Replaces this screen, so Back still returns to the landing
              screen. */}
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
  // Apart from each other and from the link below, unlike a form's buttons.
  choices: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
});
