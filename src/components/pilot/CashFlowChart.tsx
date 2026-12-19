"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/components/providers/AppProvider";
import { formatMoney } from "@/lib/billing/money";
import type { CashFlowPoint } from "@/lib/mocks/demo-data";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIsMounted } from "@/lib/hooks/useIsMounted";

interface ChartTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

function CashFlowTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
}) {
  const { locale } = useApp();
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-border-subtle bg-surface-card p-3 shadow-lg">
      <p className="text-xs font-semibold text-text-primary">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.name ?? idx}`}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="flex items-center gap-1.5 text-text-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-text-primary tabular-nums">
              {formatMoney(Number(entry.value ?? 0), "EUR", locale)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CashFlowChart({ data }: { data: CashFlowPoint[] }) {
  const { dict, locale } = useApp();
  const mounted = useIsMounted();

  const chartData = data.map((point) => ({
    month: locale === "fr" ? point.labelFr : point.labelEn,
    inflows: point.inflowsCents,
    outflows: point.outflowsCents,
  }));

  return (
    <section className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            {dict.pilot.cashFlowTitle}
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            {dict.pilot.cashFlowSubtitle}
          </p>
        </div>

        {/* 2 legend pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-avelonn-violet-soft px-3 py-1 text-xs font-semibold text-avelonn-violet-deep">
            <span className="h-2 w-2 rounded-full bg-avelonn-violet" />
            {dict.pilot.cashFlowInflows}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-avelonn-amber-soft px-3 py-1 text-xs font-semibold text-status-warn">
            <span className="h-2 w-2 rounded-full bg-avelonn-amber" />
            {dict.pilot.cashFlowOutflows}
          </span>
        </div>
      </div>

      <div className="mt-6 h-72 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="inflowsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5B46F6" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#5B46F6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="outflowsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke="#E6E8F0"
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#5C6475", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={64}
                tick={{ fill: "#5C6475", fontSize: 12 }}
                tickFormatter={(val: number) =>
                  `${Math.round(val / 100_000)} k€`
                }
              />
              <Tooltip content={<CashFlowTooltip />} />
              <Area
                type="monotone"
                dataKey="inflows"
                name={dict.pilot.cashFlowInflows}
                stroke="#5B46F6"
                strokeWidth={2.5}
                fill="url(#inflowsGrad)"
                activeDot={{ r: 5, fill: "#5B46F6" }}
              />
              <Area
                type="monotone"
                dataKey="outflows"
                name={dict.pilot.cashFlowOutflows}
                stroke="#F59E0B"
                strokeWidth={2.5}
                fill="url(#outflowsGrad)"
                activeDot={{ r: 5, fill: "#F59E0B" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Skeleton className="h-72 w-full rounded-xl" />
        )}
      </div>
    </section>
  );
}
