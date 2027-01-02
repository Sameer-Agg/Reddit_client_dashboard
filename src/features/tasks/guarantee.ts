export const GUARANTEE_DAYS = 7;
export const GUARANTEE_MS = GUARANTEE_DAYS * 24 * 60 * 60 * 1000;

export type GuaranteeStateKind =
  | "none"
  | "active"
  | "expired"
  | "removed_covered";

export interface GuaranteeEvaluation {
  state: GuaranteeStateKind;
  remainingMs: number;
  label: string;
  detail: string;
}

export function computeGuaranteeWindow(now = new Date()): {
  startedAt: string;
  expiresAt: string;
} {
  const start = now.getTime();
  return {
    startedAt: new Date(start).toISOString(),
    expiresAt: new Date(start + GUARANTEE_MS).toISOString(),
  };
}

export function formatRemainingDuration(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalMinutes = Math.floor(clamped / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export function evaluateGuarantee({
  status,
  guaranteeExpiresAt,
  removedWithinGuarantee,
  now = new Date(),
}: {
  status: string;
  guaranteeExpiresAt: string | null | undefined;
  removedWithinGuarantee?: boolean;
  now?: Date;
}): GuaranteeEvaluation {
  const expMs = guaranteeExpiresAt ? new Date(guaranteeExpiresAt).getTime() : NaN;
  const hasExpiry = Number.isFinite(expMs);
  const remainingMs = hasExpiry ? expMs - now.getTime() : 0;

  if (status === "removed") {
    if (removedWithinGuarantee || (hasExpiry && remainingMs > 0)) {
      return {
        state: "removed_covered",
        remainingMs: Math.max(0, remainingMs),
        label: "Removed (<7d) · Redo Covered",
        detail:
          "Removed within the 7-day guarantee window. Our team will redo this placement.",
      };
    }
    return {
      state: "expired",
      remainingMs: 0,
      label: "Removed after 7d · Not Covered",
      detail:
        "Removed after the 7-day guarantee period ended. Removals after 7 days are not covered.",
    };
  }

  if (!hasExpiry) {
    return {
      state: "none",
      remainingMs: 0,
      label: "7-Day Guarantee",
      detail: "Starts automatically once marked Done with a live link.",
    };
  }

  if (remainingMs > 0) {
    return {
      state: "active",
      remainingMs,
      label: `7d Guarantee: ${formatRemainingDuration(remainingMs)} left`,
      detail:
        "Covered: if removed within 7 days, we redo it free. After 7 days it is not covered.",
    };
  }

  return {
    state: "expired",
    remainingMs: 0,
    label: "7-Day Guarantee Ended",
    detail:
      "7-day guarantee period completed. Any removal after 7 days is not covered.",
  };
}

export function isProjectReadyToReleaseUnusedAccounts({
  tasks,
  now = new Date(),
}: {
  tasks: Array<{
    status: string;
    guarantee_expires_at: string | null;
  }>;
  now?: Date;
}): boolean {
  if (tasks.length === 0) return false;
  const nowMs = now.getTime();

  for (const t of tasks) {
    if (t.status === "submitted" || t.status === "in_progress" || t.status === "needs_info") {
      return false;
    }
    if (t.status === "removed") {
      // If removed within guarantee and not yet redone, keep accounts assigned
      if (t.guarantee_expires_at && new Date(t.guarantee_expires_at).getTime() > nowMs) {
        return false;
      }
    }
    if (t.status === "completed") {
      if (!t.guarantee_expires_at) return false;
      if (new Date(t.guarantee_expires_at).getTime() > nowMs) {
        return false;
      }
    }
  }

  return true;
}
