"use client";

import * as React from "react";
import { CheckCircle2, Clock, RefreshCw, ShieldAlert } from "lucide-react";
import { evaluateGuarantee } from "@/features/tasks/guarantee";

export function GuaranteeBadge({
  status,
  guaranteeExpiresAt,
  removedWithinGuarantee,
  showDetail = false,
}: {
  status: string;
  guaranteeExpiresAt: string | null | undefined;
  removedWithinGuarantee?: boolean;
  showDetail?: boolean;
}) {
  const [now, setNow] = React.useState(() => new Date());

  React.useEffect(() => {
    if (!guaranteeExpiresAt) return;
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, [guaranteeExpiresAt]);

  const info = evaluateGuarantee({
    status,
    guaranteeExpiresAt,
    removedWithinGuarantee,
    now,
  });

  if (info.state === "none") return null;

  const styleMap = {
    active:
      "border-[#10b981]/35 bg-[#10b981]/10 text-[#10b981]",
    removed_covered:
      "border-[#ed774e]/40 bg-[#ed774e]/10 text-[#ed774e]",
    expired:
      "border-border bg-background text-muted",
  } as const;

  const Icon =
    info.state === "active"
      ? Clock
      : info.state === "removed_covered"
        ? RefreshCw
        : status === "removed"
          ? ShieldAlert
          : CheckCircle2;

  return (
    <div className="flex flex-col gap-1">
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${styleMap[info.state]}`}
      >
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        {info.label}
      </span>
      {showDetail ? (
        <p className="text-[11px] text-muted">{info.detail}</p>
      ) : null}
    </div>
  );
}
