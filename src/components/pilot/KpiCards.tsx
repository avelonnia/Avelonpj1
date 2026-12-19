"use client";

import React from "react";
import {
  CheckCircle2,
  Clock3,
  Euro,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { useApp } from "@/components/providers/AppProvider";
import { formatMoney, formatPercent } from "@/lib/billing/money";
import type { PilotAggregates } from "@/lib/mocks/demo-data";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIsMounted } from "@/lib/hooks/useIsMounted";

export type DocQuickFilter =
  | "ALL"
  | "INVOICES"
  | "QUOTES"
  | "DRAFTS"
  | "OVERDUE";

interface KpiCardsProps {
  aggregates: PilotAggregates;
  onSelectFilter: (filter: DocQuickFilter) => void;
  onFocusActions: () => void;
}

const SPARK_BILLED = [
  { v: 92 },
  { v: 88 },
  { v: 112 },
  { v: 128 },
  { v: 148 },
  { v: 169 },
];
const SPARK_RECOVERY = [
  { v: 64 },
  { v: 68 },
  { v: 71 },
  { v: 69 },
  { v: 74 },
  { v: 78 },
];
const SPARK_PENDING = [
  { v: 58 },
  { v: 62 },
  { v: 54 },
  { v: 61 },
  { v: 59 },
  { v: 54 },
];
const SPARK_OPPS = [
  { v: 14 },
  { v: 18 },
  { v: 16 },
  { v: 21 },
  { v: 19 },
  { v: 24 },
];

export function KpiCards({
  aggregates,
  onSelectFilter,
  onFocusActions,
}: KpiCardsProps) {
  const { dict, locale } = useApp();
  const mounted = useIsMounted();

  const pendingAndOverdueCents =
    aggregates.pendingCents + aggregates.overdueCents;

  const cards = [
    {
      id: "billed",
      title: dict.pilot.kpiBilled,
      value: formatMoney(aggregates.billedCents, "EUR", locale),
      badge: `+${formatPercent(14.2, locale, { maximumFractionDigits: 1 })}`,
      badgePositive: true,
      sub: `${aggregates.activeInvoiceCount} ${dict.pilot.kpiInvoicesCount}`,
      icon: Euro,
      sparkColor: "#5B46F6",
      sparkData: SPARK_BILLED,
      onClick: () => onSelectFilter("INVOICES"),
    },
    {
      id: "recovery",
      title: dict.pilot.kpiRecoveryRate,
      value: formatPercent(aggregates.recoveryRatePercent, locale),
      badge: `+${formatPercent(4.8, locale, { maximumFractionDigits: 1 })}`,
      badgePositive: true,
      sub: dict.pilot.kpiVsLastMonth,
      icon: CheckCircle2,
      sparkColor: "#047857",
      sparkData: SPARK_RECOVERY,
      onClick: () => onSelectFilter("ALL"),
    },
    {
      id: "overdue",
      title: dict.pilot.kpiPendingOverdue,
      value: formatMoney(pendingAndOverdueCents, "EUR", locale),
      badge: `${formatMoney(aggregates.overdueCents, "EUR", locale)} ${dict.pilot.allocationOverdue.toLowerCase()}`,
      badgePositive: false,
      sub: dict.pilot.filterOverdue,
      icon: Clock3,
      sparkColor: "#F59E0B",
      sparkData: SPARK_PENDING,
      onClick: () => onSelectFilter("OVERDUE"),
    },
    {
      id: "opportunities",
      title: dict.pilot.kpiRecoverOpps,
      value: formatMoney(aggregates.opportunitiesValueCents, "EUR", locale),
      badge: `${aggregates.opportunitiesCount} ${dict.pilot.kpiOpenOpportunities}`,
      badgePositive: true,
      sub: dict.nav.recoverSection,
      icon: Sparkles,
      sparkColor: "#5B46F6",
      sparkData: SPARK_OPPS,
      onClick: onFocusActions,
    },
  ];

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            className="group flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-card p-5 text-left shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:border-avelonn-violet/35 hover:shadow-[var(--shadow-card-hover)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet transition group-hover:bg-avelonn-violet group-hover:text-white">
                <Icon className="h-5 w-5" />
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                  card.badgePositive
                    ? "bg-status-paid-bg text-status-paid"
                    : "bg-status-overdue-bg text-status-overdue"
                }`}
              >
                {card.badgePositive ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                <span>{card.badge}</span>
              </span>
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-text-secondary">
                {card.title}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-text-primary tabular-nums">
                {card.value}
              </p>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <span className="text-xs text-text-secondary">{card.sub}</span>
              <div className="h-10 w-24 shrink-0">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={card.sparkData}>
                      <defs>
                        <linearGradient
                          id={`grad-${card.id}`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor={card.sparkColor}
                            stopOpacity={0.28}
                          />
                          <stop
                            offset="100%"
                            stopColor={card.sparkColor}
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="v"
                        stroke={card.sparkColor}
                        strokeWidth={2}
                        fill={`url(#grad-${card.id})`}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <Skeleton className="h-10 w-24 rounded-md" />
                )}
              </div>
            </div>
          </button>
        );
      })}
    </section>
  );
}
