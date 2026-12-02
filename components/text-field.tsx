import type { LucideIcon } from "lucide-react-native";
import type { Ref } from "react";
import {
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
  | "textContentType"
  | "returnKeyType"
  | "onSubmitEditing"
  | "submitBehavior"
> & {
  /** Shown at the start of the field. */
  icon: LucideIcon;
  /** Hides what's typed, for passwords. */
  secure?: boolean;
  ref?: Ref<TextInputInstance>;
};

/**
 * A full-width, filled text field with an icon, styled like the search bar. The
 * placeholder doubles as its accessibility label.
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
        secureTextEntry={secure}
        selectionColor={cursorColor}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.field },
        ]}
      />
      {/* Over the input, so tapping the icon focuses it too. */}
      <View aria-hidden style={styles.icon}>
        <Icon color={theme.fieldPlaceholder} size={iconSize.md} />
      </View>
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
  icon: {
    position: "absolute",
    left: spacing.lg,
    pointerEvents: "none",
  },
});
