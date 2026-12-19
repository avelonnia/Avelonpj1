"use client";

import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { useApp } from "@/components/providers/AppProvider";
import { formatMoney, formatPercent } from "@/lib/billing/money";
import type { PilotAggregates } from "@/lib/mocks/demo-data";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIsMounted } from "@/lib/hooks/useIsMounted";

export function AllocationAndNetCard({
  aggregates,
}: {
  aggregates: PilotAggregates;
}) {
  const { dict, locale } = useApp();
  const mounted = useIsMounted();

  const gaugeData = [
    {
      name: dict.pilot.allocationCollected,
      value: Math.max(aggregates.collectedCents, 1),
      color: "#5B46F6",
    },
    {
      name: dict.pilot.allocationPending,
      value: Math.max(aggregates.pendingCents, 0),
      color: "#F59E0B",
    },
    {
      name: dict.pilot.allocationOverdue,
      value: Math.max(aggregates.overdueCents, 0),
      color: "#B91C1C",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Semi-circular allocation gauge */}
      <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-text-primary">
            {dict.pilot.allocationTitle}
          </h2>
          <span className="rounded-full bg-avelonn-violet-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-avelonn-violet-deep tabular-nums">
            {formatPercent(aggregates.recoveryRatePercent, locale)}
          </span>
        </div>

        <div className="relative mt-2 h-40 w-full">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={gaugeData}
                  dataKey="value"
                  cx="50%"
                  cy="86%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={66}
                  outerRadius={90}
                  paddingAngle={3}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {gaugeData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Skeleton className="mx-auto mt-4 h-32 w-56 rounded-t-full" />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center">
            <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">
              {formatPercent(aggregates.recoveryRatePercent, locale)}
            </span>
            <span className="text-xs text-text-secondary">
              {dict.pilot.allocationCollected}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border-subtle pt-3">
          <div>
            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="h-2 w-2 rounded-full bg-avelonn-violet" />
              {dict.pilot.allocationCollected}
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold text-text-primary tabular-nums">
              {formatMoney(aggregates.collectedCents, "EUR", locale)}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="h-2 w-2 rounded-full bg-avelonn-amber" />
              {dict.pilot.allocationPending}
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold text-text-primary tabular-nums">
              {formatMoney(aggregates.pendingCents, "EUR", locale)}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <span className="h-2 w-2 rounded-full bg-status-overdue" />
              {dict.pilot.allocationOverdue}
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold text-text-primary tabular-nums">
              {formatMoney(aggregates.overdueCents, "EUR", locale)}
            </p>
          </div>
        </div>
      </section>

      {/* Dark #111318 Résultat estimé card */}
      <section className="rounded-2xl bg-avelonn-ink p-6 text-white shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              {dict.pilot.netProfitTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {dict.pilot.netProfitSub}
            </p>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-200">
            EUR
          </span>
        </div>

        <p className="mt-4 font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
          {formatMoney(aggregates.estimatedNetCents, "EUR", locale)}
        </p>

        <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-xs text-slate-300">
              {dict.pilot.totalBilledLabel}
            </dt>
            <dd className="font-mono text-sm font-semibold text-white tabular-nums">
              {formatMoney(aggregates.billedCents, "EUR", locale)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-xs text-slate-300">
              {dict.pilot.totalExpensesLabel}
            </dt>
            <dd className="font-mono text-sm font-semibold text-amber-300 tabular-nums">
              -{formatMoney(aggregates.expensesCents, "EUR", locale)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-2">
            <dt className="text-xs font-semibold text-white">
              {dict.pilot.estimatedNetLabel}
            </dt>
            <dd className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
              {formatMoney(aggregates.estimatedNetCents, "EUR", locale)}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
