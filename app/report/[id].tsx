import Check from "lucide-react-native/icons/check";
import CircleCheck from "lucide-react-native/icons/circle-check";
import X from "lucide-react-native/icons/x";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton, SecondaryButton } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import {
  fontFamily,
  fontSize,
  iconSize,
  iconStrokeWidth,
  lineHeight,
  maxContentWidth,
  multilineFieldMinHeight,
  radius,
  spacing,
} from "@/constants/theme";
import { useConfirmBlock } from "@/hooks/use-blocks";
import { useProfile } from "@/hooks/use-profile";
import { useReportUser } from "@/hooks/use-reports";
import { useTheme } from "@/hooks/use-theme";
import { goBack } from "@/lib/go-back";
import { NAMELESS_PERSON, nameOf } from "@/lib/profile";
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
  type ReportReason,
} from "@/lib/reports";

/**
 * Reports someone, as a modal over their profile, or given a `logId` their
 * review, over the log's page: why (a list to pick from), and anything else to
 * say. Once sent, it thanks them and offers to block the person too.
 */
export default function ReportScreen() {
  const { id, logId } = useLocalSearchParams<
    "/report/[id]",
    { logId?: string }
  >();
  const { theme } = useTheme();
  // Usually already loaded by the profile underneath.
  const profile = useProfile(id);
  const name = profile.data ? nameOf(profile.data) : NAMELESS_PERSON;
  const [sent, setSent] = useState(false);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      {sent ? (
        <ReportSent personId={id} name={name} />
      ) : (
        <ReportForm
          personId={id}
          name={name}
          logId={logId ?? null}
          onSent={() => setSent(true)}
        />
      )}
    </SafeAreaView>
  );
}

type HeaderProps = {
  title: string;
};

/** The screen's title, and an X that closes it. */
function Header({ title }: HeaderProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.header}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: theme.text }]}
      >
        {title}
      </Text>
      <IconButton icon={X} label="Close" onPress={goBack} />
    </View>
  );
}

type ReportFormProps = {
  personId: string;
  name: string;
  /** The log whose review is reported, or null to report the person. */
  logId: string | null;
  onSent: () => void;
};

function ReportForm({ personId, name, logId, onSent }: ReportFormProps) {
  const { theme } = useTheme();
  const reportUser = useReportUser();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const cursorColor = theme.accent ?? theme.text;

  const send = () => {
    if (reason === null || reportUser.isPending) return;
    reportUser.mutate(
      { personId, reason, details: details.trim() || null, logId },
      {
        onSuccess: onSent,
        onError: () =>
          Alert.alert(
            "Couldn't send your report",
            "Check your connection and try again.",
          ),
      },
    );
  };

  return (
    <ScrollView
      // Scrolls the details field into view above the keyboard (iOS; Android
      // resizes the screen instead).
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="on-drag"
      // Otherwise the first tap on Send only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    >
      <Header
        title={logId === null ? `Report ${name}` : `Report ${name}'s review`}
      />

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.text }]}>
          {`Why are you reporting ${logId === null ? "them" : "it"}?`}
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Reason"
          style={[
            styles.options,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {REPORT_REASONS.map((option, index) => {
            const selected = option.value === reason;
            return (
              <View key={option.value}>
                {index > 0 && (
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                )}
                <Pressable
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ checked: selected }}
                  onPress={() => setReason(option.value)}
                  style={({ pressed }) => [
                    styles.option,
                    pressed && { backgroundColor: theme.fieldButton },
                  ]}
                >
                  <Text style={[styles.optionLabel, { color: theme.text }]}>
                    {option.label}
                  </Text>
                  {selected && <Check color={theme.text} size={iconSize.md} />}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text aria-hidden style={[styles.label, { color: theme.text }]}>
          Details
        </Text>
        <TextInput
          accessibilityLabel="Details"
          multiline
          value={details}
          onChangeText={setDetails}
          maxLength={REPORT_DETAILS_MAX_LENGTH}
          placeholder="Anything else we should know? (optional)"
          placeholderTextColor={theme.fieldPlaceholder}
          cursorColor={cursorColor}
          selectionColor={cursorColor}
          style={[
            styles.details,
            { color: theme.text, backgroundColor: theme.field },
          ]}
        />
      </View>

      <Text style={[styles.note, { color: theme.textMuted }]}>
        {`We review every report within 24 hours. They won't know you reported ${logId === null ? "them" : "it"}.`}
      </Text>

      <PrimaryButton
        label="Send report"
        disabled={reason === null}
        loading={reportUser.isPending}
        onPress={send}
      />
    </ScrollView>
  );
}

type ReportSentProps = {
  personId: string;
  name: string;
};

/** After sending: thanks, and Block, since people reported often should be. */
function ReportSent({ personId, name }: ReportSentProps) {
  const { theme } = useTheme();
  const confirmBlock = useConfirmBlock();

  // Closes this and leaves their profile or log, which is hidden now.
  const leave = () => {
    router.back();
    goBack();
  };

  return (
    <View style={styles.content}>
      <Header title="Report sent" />
      <View style={styles.sent}>
        <CircleCheck
          color={theme.textSubtle}
          size={iconSize["2xl"]}
          strokeWidth={iconStrokeWidth.thin}
        />
        <Text style={[styles.sentText, { color: theme.textMuted }]}>
          Thanks for letting us know. We&apos;ll review it within 24 hours.
        </Text>
      </View>
      <SecondaryButton
        destructive
        label={`Block ${name}`}
        onPress={() =>
          confirmBlock({ personId, name, source: "report", onBlocked: leave })
        }
      />
      <PrimaryButton label="Done" onPress={goBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width.
    maxWidth: maxContentWidth + spacing.lg * 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.semibold,
  },
  options: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  optionLabel: {
    flex: 1,
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.md,
  },
  details: {
    minHeight: multilineFieldMinHeight,
    padding: spacing.lg,
    borderRadius: radius.lg,
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    // Android starts multiline text in the middle.
    textAlignVertical: "top",
  },
  note: {
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  sent: {
    alignItems: "center",
    paddingVertical: spacing.xl,
    gap: spacing.lg,
  },
  sentText: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    lineHeight: lineHeight.md,
    textAlign: "center",
  },
});
