"use client";

import React from "react";
import type { Locale, OperationNature } from "@/lib/billing/money";
import { formatMoney } from "@/lib/billing/money";
import type { DocumentStatus, DocumentType } from "@/lib/billing/transitions";
import { useApp } from "@/components/providers/AppProvider";

interface TripleBadgeProps {
  docType: DocumentType;
  operationNature: OperationNature;
  status: DocumentStatus;
  daysOverdue?: number;
  balanceDueCents?: number;
  currency?: string;
  locale?: Locale;
}

const STATUS_STYLE: Record<
  DocumentStatus,
  { bg: string; text: string; dot: string }
> = {
  DRAFT: {
    bg: "bg-status-draft-bg",
    text: "text-status-draft",
    dot: "bg-status-draft",
  },
  ISSUED: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    dot: "bg-slate-600",
  },
  SENT: {
    bg: "bg-status-info-bg",
    text: "text-status-info",
    dot: "bg-status-info",
  },
  VIEWED: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    dot: "bg-indigo-600",
  },
  ACCEPTED: {
    bg: "bg-status-paid-bg",
    text: "text-status-paid",
    dot: "bg-status-paid",
  },
  DECLINED: {
    bg: "bg-status-overdue-bg",
    text: "text-status-overdue",
    dot: "bg-status-overdue",
  },
  EXPIRED: {
    bg: "bg-status-warn-bg",
    text: "text-status-warn",
    dot: "bg-status-warn",
  },
  CONVERTED: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-600",
  },
  PARTIALLY_PAID: {
    bg: "bg-status-warn-bg",
    text: "text-status-warn",
    dot: "bg-avelonn-amber",
  },
  PAID: {
    bg: "bg-status-paid-bg",
    text: "text-status-paid",
    dot: "bg-status-paid",
  },
  OVERDUE: {
    bg: "bg-status-overdue-bg",
    text: "text-status-overdue",
    dot: "bg-status-overdue",
  },
  DISPUTED: {
    bg: "bg-status-dispute-bg",
    text: "text-status-dispute",
    dot: "bg-status-dispute",
  },
  CREDITED: {
    bg: "bg-status-draft-bg",
    text: "text-status-draft line-through",
    dot: "bg-status-draft",
  },
};

export function DocumentTripleBadge({
  docType,
  operationNature,
  status,
  daysOverdue = 0,
  balanceDueCents = 0,
  currency = "EUR",
}: TripleBadgeProps) {
  const { dict, locale } = useApp();
  const statusStyle = STATUS_STYLE[status];

  let statusLabel = dict.status[status];
  if (status === "OVERDUE" && daysOverdue > 0) {
    statusLabel = `${statusLabel} (${dict.pilot.dayDelayPrefix}${daysOverdue})`;
  } else if (status === "PARTIALLY_PAID" && balanceDueCents > 0) {
    statusLabel = `${statusLabel} · ${dict.pilot.remainingPrefix} ${formatMoney(
      balanceDueCents,
      currency,
      locale
    )}`;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* 1. Type badge */}
      <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-card px-2.5 py-0.5 font-mono text-xs font-medium tracking-wide text-text-primary">
        {dict.docType[docType]}
      </span>

      {/* 2. Nature badge */}
      <span className="inline-flex items-center rounded-full bg-surface-frame px-2.5 py-0.5 text-xs font-medium text-text-secondary">
        {dict.nature[operationNature]}
      </span>

      {/* 3. Status badge */}
      <span
        title={statusLabel}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
        />
        <span>{statusLabel}</span>
      </span>
    </div>
  );
}
