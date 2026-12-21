import { useLocalSearchParams } from "expo-router";
import ContactIcon from "lucide-react-native/icons/contact";
import UserPlus from "lucide-react-native/icons/user-plus";
import { type ReactNode, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Linking,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { TextButton } from "@/components/button";
import { ContactRow } from "@/components/contact-row";
import { EmptyState } from "@/components/empty-state";
import { PersonRow } from "@/components/person-row";
import { ScreenTitle } from "@/components/screen-title";
import { TopBar } from "@/components/top-bar";
import {
  fontFamily,
  fontSize,
  letterSpacing,
  maxContentWidth,
  spacing,
} from "@/constants/theme";
import { useContactMatches, useContactsAccess } from "@/hooks/use-contacts";
import { useMyProfile } from "@/hooks/use-profile";
import { useShareProfile } from "@/hooks/use-share-profile";
import { useTheme } from "@/hooks/use-theme";
import type { ContactsSource } from "@/lib/analytics";
import {
  canChooseMoreContacts,
  chooseMoreContacts,
  type ContactToInvite,
  inviteByText,
} from "@/lib/contacts";
import type { PersonSummary } from "@/lib/profile";

type Item =
  | { kind: "person"; person: PersonSummary }
  | { kind: "contact"; contact: ContactToInvite };

type Section = { title: string; data: Item[] };

/**
 * Friends from the phone's contacts, opened from onboarding's invite step and
 * from Find people (`source`). Asks for contacts access on opening, if the
 * phone never has. Then contacts on Cinebook, with Follow, and the others
 * with a phone number, with Invite, which texts them your profile link. Only
 * hashed emails leave the phone (lib/contacts.ts).
 */
export default function ContactsScreen() {
  const { theme } = useTheme();
  const params = useLocalSearchParams<{ source?: string }>();
  const source: ContactsSource =
    params.source === "onboarding" ? "onboarding" : "find_people";
  const { access, request } = useContactsAccess(source);
  const allowed = access === "all" || access === "limited";
  const matches = useContactMatches(source, allowed);
  const profile = useMyProfile();
  const shareInvite = useShareProfile("contacts");

  // They've just tapped a button asking for this, so ask straight away.
  const asked = useRef(false);
  useEffect(() => {
    if (access === "undetermined" && !asked.current) {
      asked.current = true;
      void request();
    }
  }, [access, request]);

  const invite = (contact: ContactToInvite) => {
    // Until it loads, the username isn't known to be missing.
    if (!profile.data) return;
    inviteByText(contact.phone, profile.data.username, source).catch(
      () => undefined,
    );
  };

  const chooseMore = async () => {
    try {
      await chooseMoreContacts();
    } finally {
      void matches.refetch();
    }
  };

  const message = (content: ReactNode) => (
    <View style={styles.message}>{content}</View>
  );

  let content;
  if (access === "denied") {
    content = (
      <EmptyState
        icon={ContactIcon}
        message="Allow Cinebook to see your contacts to find friends who are already here."
        action={{
          label: "Open Settings",
          onPress: () => void Linking.openSettings(),
        }}
      />
    );
  } else if (!allowed || matches.isPending) {
    content = message(<ActivityIndicator color={theme.textMuted} />);
  } else if (!matches.data) {
    content = message(
      <>
        <Text style={[styles.messageText, { color: theme.textMuted }]}>
          Couldn&apos;t check your contacts. Check your connection.
        </Text>
        <TextButton label="Try again" onPress={() => matches.refetch()} />
      </>,
    );
  } else {
    const { onCinebook, toInvite } = matches.data;
    const sections: Section[] = [];
    if (onCinebook.length > 0) {
      sections.push({
        title: "On Cinebook",
        data: onCinebook.map((person) => ({ kind: "person", person })),
      });
    }
    if (toInvite.length > 0) {
      sections.push({
        title: "Invite to Cinebook",
        data: toInvite.map((contact) => ({ kind: "contact", contact })),
      });
    }

    content = (
      <SectionList
        sections={sections}
        keyExtractor={(item) =>
          item.kind === "person"
            ? `person-${item.person.id}`
            : `contact-${item.contact.id}`
        }
        renderItem={({ item }) =>
          item.kind === "person" ? (
            <PersonRow person={item.person} followSource="contacts" />
          ) : (
            <ContactRow
              contact={item.contact}
              onInvite={() => invite(item.contact)}
            />
          )
        }
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            style={[styles.sectionTitle, { color: theme.textMuted }]}
          >
            {section.title}
          </Text>
        )}
        ListHeaderComponent={
          access === "limited" && canChooseMoreContacts ? (
            <View style={styles.chooseMore}>
              <TextButton label="Choose more contacts" onPress={chooseMore} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            icon={UserPlus}
            message="None of your contacts are on Cinebook yet."
            action={{ label: "Share invite link", onPress: shareInvite }}
          />
        }
        stickySectionHeadersEnabled={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <TopBar />
      <ScreenTitle title="Contacts" />
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  // Like PeopleList's.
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
  // Like Settings' section titles.
  sectionTitle: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.caps,
    textTransform: "uppercase",
  },
  chooseMore: {
    alignItems: "flex-start",
  },
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
});
