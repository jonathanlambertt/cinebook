import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TopBar } from "@/components/top-bar";
import { Wordmark } from "@/components/wordmark";
import {
  fontFamily,
  fontSize,
  maxContentWidth,
  spacing,
  wordmarkHeight,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type AuthFormProps = {
  title: string;
  /** The text fields, stacked close together. None on the choice screens. */
  fields?: ReactNode;
  /** The buttons below the fields. */
  actions: ReactNode;
};

/**
 * The layout of the sign-in and sign-up screens, and of their choice screens
 * (SignUpChoices): a back button, the wordmark and a title, then the fields and
 * buttons. It scrolls, and moves up out of the
 * keyboard's way on iOS, so a small screen can always reach the buttons.
 */
export function AuthForm({ title, fields, actions }: AuthFormProps) {
  const { theme } = useTheme();

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <TopBar />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.screen}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.heading}>
              <Wordmark height={wordmarkHeight.lg} />
              <Text
                accessibilityRole="header"
                style={[styles.title, { color: theme.textMuted }]}
              >
                {title}
              </Text>
            </View>
            {fields && <View style={styles.fields}>{fields}</View>}
            <View style={styles.actions}>{actions}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  // Centers the form when it's shorter than the screen.
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
  },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  heading: {
    alignItems: "center",
    gap: spacing.md,
  },
  title: {
    fontSize: fontSize.lg,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  fields: {
    gap: spacing.sm,
  },
  actions: {
    gap: spacing.xs,
  },
});
