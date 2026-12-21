/**
 * Finding friends in the phone's contacts, and texting the rest an invite
 * (app/contacts.tsx).
 *
 * Only the SHA-256 of each contact's email address leaves the phone: the
 * `match_contacts` database function compares them with account emails and
 * returns the profiles that match, leaving out anyone who turned off "Let
 * contacts find me" (`profiles.findable_by_email`), hidden profiles and
 * blocks. Names and phone numbers stay on the phone; a phone number is used
 * only to open a text message.
 */

import * as Contacts from "expo-contacts";
import { Contact, ContactField } from "expo-contacts";
import * as Crypto from "expo-crypto";
import * as SMS from "expo-sms";
import { Alert, Platform } from "react-native";

import { profileUrl } from "@/constants/links";
import { type ContactsSource, track } from "@/lib/analytics";
import { nameOf, type PersonSummary } from "@/lib/profile";
import { askForUsername } from "@/lib/share-profile";
import { supabase } from "@/lib/supabase";

/** `match_contacts` takes at most this many hashes a call. */
const MATCH_BATCH_SIZE = 1000;

/**
 * Whether the app can read contacts: not asked yet, all of them, only those
 * chosen (iOS 18), or none.
 */
export type ContactsAccess = "undetermined" | "all" | "limited" | "denied";

function accessOf(response: Contacts.ContactsPermissionResponse): ContactsAccess {
  if (response.granted) {
    return response.accessPrivileges === "limited" ? "limited" : "all";
  }
  return response.status === "undetermined" ? "undetermined" : "denied";
}

export async function getContactsAccess(): Promise<ContactsAccess> {
  return accessOf(await Contacts.getPermissionsAsync());
}

/** Shows the system's contacts prompt, which each phone shows only once. */
export async function requestContactsAccess(
  source: ContactsSource,
): Promise<ContactsAccess> {
  const access = accessOf(await Contacts.requestPermissionsAsync());
  track("Contacts Permission Answered", {
    granted: access === "all" || access === "limited",
    limited: access === "limited",
    source,
  });
  return access;
}

/**
 * Whether the phone can add contacts to limited access (iOS 18), with
 * chooseMoreContacts.
 */
export const canChooseMoreContacts =
  Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) >= 18;

/** iOS 18's sheet for sharing more contacts with an app on limited access. */
export async function chooseMoreContacts(): Promise<void> {
  await Contact.presentAccessPicker();
}

/** A contact who isn't on Cinebook, to text an invite. */
export type ContactToInvite = {
  /** The contact's id on the phone. */
  id: string;
  name: string;
  phone: string;
};

export type ContactMatches = {
  /** Contacts with an account, by name. */
  onCinebook: PersonSummary[];
  /** Contacts with a phone number and no account found, by name. */
  toInvite: ContactToInvite[];
};

/** The number to text: a mobile one if it's labeled, else the first. */
function phoneToText(
  phones: readonly { label?: string; number?: string }[],
): string | null {
  const withNumbers = phones.filter((phone) => phone.number?.trim());
  const mobile = withNumbers.find((phone) =>
    /mobile|iphone|cell/i.test(phone.label ?? ""),
  );
  return (mobile ?? withNumbers[0])?.number?.trim() ?? null;
}

/** Hex SHA-256 of an address as the database hashes account emails. */
function hashEmail(email: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, email);
}

/**
 * Reads the phone's contacts (those it may read) and finds which are on
 * Cinebook, by email. Needs contacts access.
 */
export async function matchContacts(
  source: ContactsSource,
  signal: AbortSignal,
): Promise<ContactMatches> {
  const contacts = await Contact.getAllDetails([
    ContactField.FULL_NAME,
    ContactField.EMAILS,
    ContactField.PHONES,
  ] as const);

  // Each address, trimmed and lowercased (as the database compares them),
  // and the contacts that have it.
  const contactIdsByEmail = new Map<string, string[]>();
  for (const contact of contacts) {
    for (const { address } of contact.emails ?? []) {
      const email = address?.trim().toLowerCase();
      if (!email?.includes("@")) continue;
      const ids = contactIdsByEmail.get(email) ?? [];
      ids.push(contact.id);
      contactIdsByEmail.set(email, ids);
    }
  }
  const emails = [...contactIdsByEmail.keys()];
  const hashes = await Promise.all(emails.map(hashEmail));
  const emailByHash = new Map(hashes.map((hash, i) => [hash, emails[i]]));

  const people = new Map<string, PersonSummary>();
  const matchedContactIds = new Set<string>();
  for (let start = 0; start < hashes.length; start += MATCH_BATCH_SIZE) {
    const { data, error } = await supabase
      .rpc("match_contacts", {
        email_hashes: hashes.slice(start, start + MATCH_BATCH_SIZE),
      })
      .abortSignal(signal);
    if (error) throw error;
    for (const row of data) {
      people.set(row.id, {
        id: row.id,
        username: row.username ?? null,
        displayName: row.display_name ?? null,
      });
      const email = emailByHash.get(row.email_hash);
      for (const id of (email && contactIdsByEmail.get(email)) ?? []) {
        matchedContactIds.add(id);
      }
    }
  }

  // The same person is often in the phone twice (e.g. iCloud and Google), so
  // one row per number.
  const toInvite = new Map<string, ContactToInvite>();
  for (const contact of contacts) {
    if (matchedContactIds.has(contact.id)) continue;
    const phone = phoneToText(contact.phones ?? []);
    if (phone === null) continue;
    const key = phone.replace(/[^\d+]/g, "");
    if (key === "" || toInvite.has(key)) continue;
    toInvite.set(key, {
      id: contact.id,
      name: contact.fullName?.trim() || phone,
      phone,
    });
  }

  const byName = (a: string, b: string) =>
    a.localeCompare(b, undefined, { sensitivity: "base" });
  const result: ContactMatches = {
    onCinebook: [...people.values()].sort((a, b) =>
      byName(nameOf(a), nameOf(b)),
    ),
    toInvite: [...toInvite.values()].sort((a, b) => byName(a.name, b.name)),
  };
  track("Contacts Matched", {
    contact_count: contacts.length,
    match_count: result.onCinebook.length,
    source,
  });
  return result;
}

/**
 * Opens a text message to a contact with your profile link. The link needs a
 * username: with none, offers to choose one instead.
 */
export async function inviteByText(
  phone: string,
  username: string | null,
  source: ContactsSource,
): Promise<void> {
  if (username === null) {
    askForUsername();
    return;
  }
  if (!(await SMS.isAvailableAsync())) {
    Alert.alert(
      "Can't send texts",
      "This phone can't send text messages. Share your invite link instead.",
    );
    return;
  }
  const { result } = await SMS.sendSMSAsync(
    [phone],
    `Join me on Cinebook: ${profileUrl(username)}`,
  );
  // Android reports "unknown" whether or not it was sent.
  if (result !== "cancelled") {
    track("Contact Invited", { source });
  }
}

/** Whether people with your email in their contacts can find you. */
export async function getFindableByEmail(
  userId: string,
  signal: AbortSignal,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("findable_by_email")
    .eq("id", userId)
    .abortSignal(signal)
    .single();

  if (error) throw error;
  return data.findable_by_email;
}

export async function setFindableByEmail(
  userId: string,
  findable: boolean,
): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ findable_by_email: findable })
    .eq("id", userId);
  if (error) throw error;
}
