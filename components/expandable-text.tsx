import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import { useState } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextLayoutEvent,
  type TextStyle,
  View,
} from "react-native";

import { fontFamily, fontSize, iconSize, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type ExpandableTextProps = {
  text: string;
  /** How many lines show until it's expanded. */
  lines: number;
  /** The text's style, colors included. */
  style: StyleProp<TextStyle>;
};

/**
 * Text cut off after a few lines, with "More" under it when there's more to
 * read. Tapping the text or "More" shows all of it, and "Less" cuts it off
 * again. Screen readers always read all of it.
 */
export function ExpandableText({ text, lines, style }: ExpandableTextProps) {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  // How many lines the whole text takes. Null until it's been laid out.
  const [fullLines, setFullLines] = useState<number | null>(null);
  const truncated = fullLines !== null && fullLines > lines;
  const toggle = () => setExpanded(!expanded);

  const handleFullLayout = (event: TextLayoutEvent) =>
    setFullLines(event.nativeEvent.lines.length);

  return (
    <View style={styles.container}>
      <View>
        {/* Screen readers read the text itself, so it isn't a button to them. */}
        <Pressable accessible={false} disabled={!truncated} onPress={toggle}>
          <Text numberOfLines={expanded ? 0 : lines} style={style}>
            {text}
          </Text>
        </Pressable>
        {/*
         * An invisible copy with no line limit, to count the whole text's
         * lines: a cut-off Text doesn't report the lines it hides the same
         * way on iOS and Android.
         */}
        <Text
          aria-hidden
          onTextLayout={handleFullLayout}
          style={[style, styles.measure]}
        >
          {text}
        </Text>
      </View>
      {truncated && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? "Show less" : "Show more"}
          accessibilityState={{ expanded }}
          hitSlop={spacing.sm}
          onPress={toggle}
          style={styles.toggle}
        >
          {({ pressed }) => {
            const color = pressed ? theme.textSubtle : theme.textMuted;
            const Chevron = expanded ? ChevronUp : ChevronDown;
            return (
              <>
                <Text style={[styles.toggleText, { color }]}>
                  {expanded ? "Less" : "More"}
                </Text>
                <Chevron color={color} size={iconSize.sm} />
              </>
            );
          }}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  measure: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    opacity: 0,
    pointerEvents: "none",
  },
  // Only as wide as its label, so the space beside it isn't a button.
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
  },
  toggleText: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
});
