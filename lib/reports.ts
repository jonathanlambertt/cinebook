/**
 * Reports of people and their reviews, in the `reports` table, which people can
 * write to but never read. They're read and handled in the Supabase dashboard (the
 * edit_logs migration has the queries).
 */

import { supabase } from "@/lib/supabase";

/** Why someone is reported. The database checks the same values. */
export type ReportReason =
  | "spam"
  | "harassment"
  | "hate"
  | "sexual"
  | "impersonation"
  | "other";

/** The reasons to pick from, in the order the report screen lists them. */
export const REPORT_REASONS: readonly {
  value: ReportReason;
  label: string;
}[] = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "hate", label: "Hate speech" },
  { value: "sexual", label: "Sexual content" },
  { value: "impersonation", label: "Pretending to be someone else" },
  { value: "other", label: "Something else" },
];

/** The database's limit on a report's details. */
export const REPORT_DETAILS_MAX_LENGTH = 1000;

/**
 * Reports someone, or their review of one log when given its id (the database
 * keeps a copy of the review). Reporting the same thing again while the last
 * report is still open counts as sent.
 */
export async function reportUser(
  userId: string,
  personId: string,
  reason: ReportReason,
  details: string | null,
  logId: string | null,
): Promise<void> {
  const { error } = await supabase.from("reports").insert({
    reporter_id: userId,
    reported_user_id: personId,
    reason,
    details,
    log_id: logId,
  });

  // unique_violation: they already have an open report of this.
  if (error?.code === "23505") return;
  if (error) throw error;
}
