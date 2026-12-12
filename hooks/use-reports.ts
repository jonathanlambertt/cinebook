import { useMutation } from "@tanstack/react-query";

import { useSession } from "@/hooks/use-session";
import { track } from "@/lib/analytics";
import { type ReportReason, reportUser } from "@/lib/reports";

type ReportVariables = {
  personId: string;
  reason: ReportReason;
  /** What else they wrote, or null. */
  details: string | null;
};

/** Reports someone. */
export function useReportUser() {
  const { session } = useSession();

  return useMutation({
    mutationFn: ({ personId, reason, details }: ReportVariables) => {
      // Only signed-in screens can reach this.
      if (!session) throw new Error("Not signed in");
      return reportUser(session.user.id, personId, reason, details);
    },
    onSuccess: (_data, { reason }) => {
      track("User Reported", { reason });
    },
  });
}
