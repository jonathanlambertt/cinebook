import type { LucideIcon } from "lucide-react-native";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { type Ref, useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from "react-native";

import { fontFamily, fontSize, iconSize, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type TextFieldProps = Pick<
  TextInputProps,
  | "value"
  | "onChangeText"
  | "placeholder"
  | "autoCapitalize"
  | "autoComplete"
  | "keyboardType"
  | "maxLength"
  | "textContentType"
  | "returnKeyType"
  | "onSubmitEditing"
  | "submitBehavior"
> & {
  /** Shown at the start of the field. */
  icon: LucideIcon;
  /** Hides what's typed, for passwords, with an eye button to show it. */
  secure?: boolean;
  ref?: Ref<TextInputInstance>;
};

/**
 * A full-width, filled text field with an icon, styled like the search bar. The
 * placeholder doubles as its accessibility label. A secure field has an eye
 * button at its end that shows or hides what's typed.
 */
export function TextField({
  icon: Icon,
  secure = false,
  placeholder,
  ref,
  ...inputProps
}: TextFieldProps) {
  const { theme } = useTheme();
  const cursorColor = theme.accent ?? theme.text;
  const [revealed, setRevealed] = useState(false);
  const RevealIcon = revealed ? EyeOff : Eye;

  return (
    <View style={styles.container}>
      <TextInput
        ref={ref}
        {...inputProps}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        cursorColor={cursorColor}
        placeholder={placeholder}
        placeholderTextColor={theme.fieldPlaceholder}
        secureTextEntry={secure && !revealed}
        selectionColor={cursorColor}
        style={[
          styles.input,
          secure && styles.inputWithButton,
          { color: theme.text, backgroundColor: theme.field },
        ]}
      />
      {/* Over the input, so tapping the icon focuses it too. */}
      <View aria-hidden style={styles.icon}>
        <Icon color={theme.fieldPlaceholder} size={iconSize.md} />
      </View>
      {secure && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={revealed ? "Hide password" : "Show password"}
          hitSlop={spacing.sm}
          onPress={() => setRevealed(!revealed)}
          style={styles.revealButton}
        >
          {({ pressed }) => (
            <RevealIcon
              color={pressed ? theme.text : theme.fieldPlaceholder}
              size={iconSize.md}
            />
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
  },
  // Padded on the left so text stays clear of the icon.
  input: {
    paddingVertical: spacing.lg,
    paddingLeft: spacing.lg + iconSize.md + spacing.md,
    paddingRight: spacing.lg,
    borderRadius: radius.lg,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  // Padded on the right too, so text stays clear of the eye button.
  inputWithButton: {
    paddingRight: spacing.lg + iconSize.md + spacing.md,
  },
  icon: {
    position: "absolute",
    left: spacing.lg,
    pointerEvents: "none",
  },
  // Its icon lines up with the field's edge as the left icon does, the padding
  // only making it easier to tap.
  revealButton: {
    position: "absolute",
    right: spacing.lg - spacing.xs,
    padding: spacing.xs,
  },
});
