import { Pressable, StyleSheet, Text, View } from "react-native";

import { Avatar } from "@/components/avatar";
import {
  followButton,
  fontFamily,
  fontSize,
  letterSpacing,
  radius,
  spacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { ContactToInvite } from "@/lib/contacts";

type ContactRowProps = {
  contact: ContactToInvite;
  onInvite: () => void;
};

/**
 * A contact who isn't on Cinebook, on the contacts screen: their initials,
 * name and number, and Invite, which opens a text to them. Laid out like
 * PersonRow, so the two lists line up.
 */
export function ContactRow({ contact, onInvite }: ContactRowProps) {
  const { theme } = useTheme();
  // Their number is the name when the contact has none.
  const showPhone = contact.name !== contact.phone;

  return (
    <View style={styles.row}>
      <View style={styles.person}>
        <Avatar displayName={contact.name} username={null} size="sm" />
        <View style={styles.text}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {contact.name}
          </Text>
          {showPhone && (
            <Text
              numberOfLines={1}
              style={[styles.phone, { color: theme.textMuted }]}
            >
              {contact.phone}
            </Text>
          )}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Invite ${contact.name}`}
        onPress={onInvite}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: pressed ? theme.surface : theme.background,
            borderColor: theme.borderStrong,
          },
        ]}
      >
        <Text style={[styles.label, { color: theme.text }]}>Invite</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  // Like PersonRow's, without the pressed background.
  person: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    marginLeft: -spacing.sm,
    gap: spacing.lg,
  },
  text: {
    flex: 1,
    gap: spacing.xs,
  },
  name: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
  },
  phone: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  // Like FollowButton's small size, outlined.
  button: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: followButton.minWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
    textAlign: "center",
  },
});
