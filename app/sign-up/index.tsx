import { Platform } from "react-native";

import { SignUpChoices } from "@/components/sign-up-choices";
import { SignUpForm } from "@/components/sign-up-form";

/**
 * Get started: on iOS, Continue with email or Continue with Apple; on Android,
 * which has no Apple button, the email form straight away.
 */
export default function SignUpScreen() {
  return Platform.OS === "ios" ? (
    <SignUpChoices />
  ) : (
    <SignUpForm />
  );
}
