import UserX from "lucide-react-native/icons/user-x";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { PersonRow } from "@/components/person-row";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import {
  disabledOpacity,
  followButton,
  fontFamily,
  fontSize,
  letterSpacing,
  maxContentWidth,
  radius,
  spacing,
} from "@/constants/theme";
import { useBlockedProfiles, useUnblock } from "@/hooks/use-blocks";
import { useTheme } from "@/hooks/use-theme";
import { nameOf, type PersonSummary } from "@/lib/profile";

/**
 * Blocked accounts, opened from Settings: everyone you've blocked, each with
 * an Unblock button. Their profiles stay hidden, so the rows don't open them.
 */
export default function BlockedScreen() {
  const { theme } = useTheme();
  const blocked = useBlockedProfiles();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Blocked accounts" />
      {blocked.data ? (
        <FlatList
          data={blocked.data}
          keyExtractor={(person) => person.id}
          renderItem={({ item }) => (
            <PersonRow person={item} action={<UnblockButton person={item} />} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={UserX}
              message="You haven't blocked anyone. Block someone from the menu on their profile."
            />
          }
          style={styles.list}
          contentContainerStyle={styles.listContent}
        />
      ) : blocked.isError ? (
        <View style={styles.message}>
          <Text style={[styles.messageText, { color: theme.textMuted }]}>
            Couldn&apos;t load blocked accounts. Check your connection.
          </Text>
          <TextButton label="Try again" onPress={() => blocked.refetch()} />
        </View>
      ) : (
        <View style={styles.message}>
          <ActivityIndicator color={theme.textMuted} />
        </View>
      )}
    </SafeAreaView>
  );
}

type UnblockButtonProps = {
  person: PersonSummary;
};

/**
 * Unblocks someone, who then leaves the list. Outlined like the Follow
 * button's "Following", and faded while it saves.
 */
function UnblockButton({ person }: UnblockButtonProps) {
  const { theme } = useTheme();
  const unblock = useUnblock();
  const name = nameOf(person);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Unblock ${name}`}
      accessibilityState={{ disabled: unblock.isPending }}
      disabled={unblock.isPending}
      onPress={() =>
        unblock.mutate(person.id, {
          onError: () =>
            Alert.alert(
              `Couldn't unblock ${name}`,
              "Check your connection and try again.",
            ),
        })
      }
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? theme.surface : theme.background,
          borderColor: theme.borderStrong,
        },
        unblock.isPending && styles.disabled,
      ]}
    >
      <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>
        Unblock
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    // So the empty state can center itself in the space.
    flexGrow: 1,
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  message: {
    alignSelf: "center",
    width: "100%",
    maxWidth: maxContentWidth,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  messageText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    textAlign: "center",
  },
  // Like FollowButton's small size.
  button: {
    minWidth: followButton.minWidth,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  disabled: {
    opacity: disabledOpacity,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
    textAlign: "center",
  },
});
