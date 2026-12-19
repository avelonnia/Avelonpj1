"use client";

import React, { useMemo } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { ScoreBadge } from "@/components/clients/ScoreBadge";
import { buildSafeCsv } from "@/lib/billing/csv-safe";
import { formatMoney } from "@/lib/billing/money";
import { computeDemoPilotAggregates } from "@/lib/mocks/demo-data";

export default function PilotReportsPage() {
  const { dict, locale, market } = useApp();
  const { documents, expenses, opportunities, clients } = useDemoStore();
  const isFr = locale === "fr";

  const aggregates = useMemo(
    () => computeDemoPilotAggregates(market, documents, expenses, opportunities),
    [market, documents, expenses, opportunities]
  );

  const agedBuckets = useMemo(() => {
    const open = documents.filter(
      (d) =>
        (market === "ALL" || d.marketScope === market) &&
        (d.docType === "INVOICE" || d.docType === "DEPOSIT") &&
        d.balanceDueCents > 0 &&
        d.status !== "DRAFT" &&
        d.status !== "CREDITED"
    );

    let current = 0;
    let d1to15 = 0;
    let d16to30 = 0;
    let over30 = 0;

    for (const d of open) {
      if (d.daysOverdue <= 0) current += d.reportingBalanceDueCents;
      else if (d.daysOverdue <= 15) d1to15 += d.reportingBalanceDueCents;
      else if (d.daysOverdue <= 30) d16to30 += d.reportingBalanceDueCents;
      else over30 += d.reportingBalanceDueCents;
    }
    return { current, d1to15, d16to30, over30 };
  }, [documents, market]);

  const exportCsvReport = () => {
    const clientMap = new Map(clients.map((c) => [c.id, c]));
    const rows = documents
      .filter((d) => market === "ALL" || d.marketScope === market)
      .map((d) => [
        d.docNumber ?? "DRAFT",
        clientMap.get(d.clientId)?.displayName ?? "",
        d.docType,
        d.operationNature,
        d.status,
        d.issueDate,
        d.currency,
        (d.totalCents / 100).toFixed(2),
        (d.reportingTotalCents / 100).toFixed(2),
      ]);

    const csv = buildSafeCsv(
      [
        "Document",
        "Client",
        "Type",
        "Nature",
        "Status",
        "IssueDate",
        "Currency",
        "TotalNative",
        "TotalReportingEUR",
      ],
      rows
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `avelonn-pilot-report-${market.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isFr ? "Export CSV généré." : "CSV report downloaded.");
  };

  return (
    <DashboardShell title={dict.nav.reports}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              {isFr
                ? "Consolidation multi-devises & balance âgée"
                : "Multi-currency consolidation & aged receivables"}
            </h2>
            <p className="text-xs text-text-secondary">
              {isFr
                ? "Exports sécurisés anti-injection CSV + synthèses PDF / Excel."
                : "Formula-safe CSV exports + PDF / Excel summaries."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsvReport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() =>
                toast.info(
                  isFr
                    ? "Export Excel / ZIP activé côté serveur en Phase 5."
                    : "Server-side Excel / ZIP export enabled in Phase 5."
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3.5 py-2 text-xs font-semibold text-text-primary"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Excel / PDF</span>
            </button>
          </div>
        </div>

        {/* Aged Receivables */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: isFr ? "Non échu" : "Current",
              cents: agedBuckets.current,
              tone: "text-status-paid",
            },
            {
              label: isFr ? "Retard 1–15 j" : "1–15 days overdue",
              cents: agedBuckets.d1to15,
              tone: "text-status-warn",
            },
            {
              label: isFr ? "Retard 16–30 j" : "16–30 days overdue",
              cents: agedBuckets.d16to30,
              tone: "text-status-overdue",
            },
            {
              label: isFr ? "Retard > 30 j" : "> 30 days overdue",
              cents: agedBuckets.over30,
              tone: "text-status-overdue",
            },
          ].map((b) => (
            <div
              key={b.label}
              className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]"
            >
              <p className="text-xs font-medium text-text-secondary">
                {b.label}
              </p>
              <p
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${b.tone}`}
              >
                {formatMoney(b.cents, "EUR", locale)}
              </p>
            </div>
          ))}
        </section>

        {/* Payment Delays by Client */}
        <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="text-base font-bold text-text-primary">
              {isFr
                ? "Délais moyens de paiement par client"
                : "Average days to pay by client"}
            </h3>
            <span className="font-mono text-xs text-text-secondary">
              Net consolidé :{" "}
              {formatMoney(aggregates.estimatedNetCents, "EUR", locale)}
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
                  <th className="py-2.5 pr-4">Client</th>
                  <th className="py-2.5 pr-4">{isFr ? "Marché" : "Market"}</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5 pr-4 text-right">
                    {isFr ? "Conditions" : "Terms"}
                  </th>
                  <th className="py-2.5 text-right">
                    {isFr ? "Délai réel moyen" : "Avg real days"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {clients
                  .filter((c) => market === "ALL" || c.countryCode === market)
                  .map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-semibold text-text-primary">
                        {c.displayName}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {c.countryCode}
                      </td>
                      <td className="py-3 pr-4">
                        <ScoreBadge label={c.paymentScoreLabel} />
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs text-text-secondary">
                        Net {c.paymentTermsDays}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-text-primary tabular-nums">
                        {c.avgDaysToPay !== null ? `${c.avgDaysToPay} j` : "—"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
