import type { ClaimStatus } from "@/lib/types";

const LABEL: Record<ClaimStatus, string> = {
  pending: "Waiting for review",
  approved: "Approved, ready for pickup",
  declined: "Not approved",
  returned: "Returned",
  withdrawn: "Withdrawn",
};

const TONE: Record<ClaimStatus, string> = {
  pending: "text-ink",
  approved: "text-ok font-medium",
  declined: "text-danger",
  returned: "text-ok",
  withdrawn: "text-muted",
};

export function ClaimStatusText({ status }: { status: ClaimStatus }) {
  return <span className={TONE[status]}>{LABEL[status]}</span>;
}
