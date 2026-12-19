"use client";

import React from "react";
import { useApp } from "@/components/providers/AppProvider";
import type { PaymentScoreLabel } from "@/lib/billing/scoring";

const SCORE_CONFIG: Record<
  PaymentScoreLabel,
  { bg: string; text: string; dot: string; labelFr: string; labelEn: string }
> = {
  NEW: {
    bg: "bg-status-draft-bg",
    text: "text-status-draft",
    dot: "bg-status-draft",
    labelFr: "Nouveau",
    labelEn: "New",
  },
  RELIABLE: {
    bg: "bg-status-paid-bg",
    text: "text-status-paid",
    dot: "bg-status-paid",
    labelFr: "Fiable",
    labelEn: "Reliable",
  },
  WATCH: {
    bg: "bg-status-warn-bg",
    text: "text-status-warn",
    dot: "bg-avelonn-amber",
    labelFr: "À surveiller",
    labelEn: "Watch",
  },
  LATE_PRONE: {
    bg: "bg-status-overdue-bg",
    text: "text-status-overdue",
    dot: "bg-status-overdue",
    labelFr: "Retards fréquents",
    labelEn: "Late-prone",
  },
};

export function ScoreBadge({ label }: { label: PaymentScoreLabel }) {
  const { locale } = useApp();
  const cfg = SCORE_CONFIG[label];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      <span>{locale === "fr" ? cfg.labelFr : cfg.labelEn}</span>
    </span>
  );
}
