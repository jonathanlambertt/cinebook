import Search from "lucide-react-native/icons/search";
import X from "lucide-react-native/icons/x";
import { useRef } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";

import {
  fontFamily,
  fontSize,
  iconSize,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type SearchBarProps = {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Focuses it when it appears, bringing up the keyboard. */
  autoFocus?: boolean;
};

/**
 * A full-width, filled search field with a button to clear it once there's
 * text.
 */
export function SearchBar({
  placeholder,
  value,
  onChangeText,
  autoFocus = false,
}: SearchBarProps) {
  const { theme } = useTheme();
  const inputRef = useRef<TextInputInstance>(null);
  const cursorColor = theme.accent ?? theme.text;

  // Keeps focus, so the keyboard stays up for typing something else.
  const handleClear = () => {
    onChangeText("");
    inputRef.current?.focus();
  };

  return (
    <View style={styles.container}>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        cursorColor={cursorColor}
        placeholder={placeholder}
        placeholderTextColor={theme.fieldPlaceholder}
        returnKeyType="search"
        selectionColor={cursorColor}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.field },
        ]}
      />
      {/* Over the input, so tapping the icon focuses it too. */}
      <View aria-hidden style={styles.icon}>
        <Search color={theme.fieldPlaceholder} size={iconSize.md} />
      </View>
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={spacing.md}
          onPress={handleClear}
          style={[styles.clear, { backgroundColor: theme.fieldButton }]}
        >
          {({ pressed }) => (
            <X
              color={pressed ? theme.text : theme.textMuted}
              size={iconSize.sm}
            />
          )}
        </Pressable>
      )}
    </View>
  );
}

const CLEAR_SIZE = iconSize.sm + spacing.xs * 2;

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
  },
  // Padded on both sides so text stays clear of the icon and the clear button.
  input: {
    paddingVertical: spacing.lg,
    paddingLeft: spacing.lg + iconSize.md + spacing.md,
    paddingRight: spacing.lg + CLEAR_SIZE + spacing.md,
    borderRadius: radius.lg,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  icon: {
    position: "absolute",
    left: spacing.lg,
    pointerEvents: "none",
  },
  clear: {
    position: "absolute",
    right: spacing.lg,
    padding: spacing.xs,
    borderRadius: radius.full,
  },
});
