import type { DeliverableStatus } from "@/types/database";

const ALLOWED_TRANSITIONS: Record<DeliverableStatus, readonly DeliverableStatus[]> = {
  queued: ["drafting", "cancelled"],
  drafting: ["client_review", "queued", "cancelled"],
  client_review: ["approved", "changes_requested", "cancelled"],
  changes_requested: ["drafting", "client_review", "cancelled"],
  approved: ["published", "changes_requested", "cancelled"],
  published: ["removed"],
  removed: [],
  cancelled: ["queued"],
};

/** Return true if transitioning from `from` to `to` is allowed by the workflow. */
export function isValidStatusTransition(
  from: DeliverableStatus,
  to: DeliverableStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** Return the list of valid next statuses from the given status. */
export function getNextStatuses(
  current: DeliverableStatus
): readonly DeliverableStatus[] {
  return ALLOWED_TRANSITIONS[current];
}

/** Check whether a deliverable has the required fields to be marked published. */
export function canMarkPublished(input: {
  disclosureText?: string | null;
  liveUrl?: string | null;
}): { valid: true } | { valid: false; reason: string } {
  if (!input.disclosureText || input.disclosureText.trim().length === 0) {
    return {
      valid: false,
      reason: "Disclosure text is required before publishing.",
    };
  }
  if (!input.liveUrl || input.liveUrl.trim().length === 0) {
    return {
      valid: false,
      reason: "Live Reddit URL is required before publishing.",
    };
  }
  return { valid: true };
}
