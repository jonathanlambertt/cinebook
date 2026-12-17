import { useMutation } from "@tanstack/react-query";

import { useSession } from "@/hooks/use-session";
import { track } from "@/lib/analytics";
import { type ReportReason, reportUser } from "@/lib/reports";

type ReportVariables = {
  personId: string;
  reason: ReportReason;
  /** What else they wrote, or null. */
  details: string | null;
  /** The log whose review is reported, or null to report the person. */
  logId: string | null;
};

/** Reports someone, or a review of theirs. */
export function useReportUser() {
  const { session } = useSession();

  return useMutation({
    mutationFn: ({ personId, reason, details, logId }: ReportVariables) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return reportUser(session.user.id, personId, reason, details, logId);
    },
    onSuccess: (_data, { reason, logId }) => {
      track("User Reported", {
        reason,
        content: logId === null ? "profile" : "review",
      });
    },
  });
}
