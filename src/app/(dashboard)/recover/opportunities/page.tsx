"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  EyeOff,
  FilePlus2,
  MailWarning,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RecoverSubnav } from "@/components/recover/RecoverSubnav";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/lib/billing/money";
import type { DemoOpportunity } from "@/lib/mocks/demo-data";

export default function RecoverOpportunitiesPage() {
  const router = useRouter();
  const { dict, locale, market } = useApp();
  const {
    opportunities,
    convertQuoteToInvoice,
    sendManualReminder,
    updateOpportunityStatus,
  } = useDemoStore();
  const isFr = locale === "fr";
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | DemoOpportunity["status"]
  >("OPEN");

  const sortedOpps = useMemo(() => {
    return opportunities
      .filter((o) => {
        const matchesMarket = market === "ALL" || o.marketScope === market;
        const matchesStatus =
          statusFilter === "ALL" || o.status === statusFilter;
        return matchesMarket && matchesStatus;
      })
      .sort((a, b) => b.reportingValueCents - a.reportingValueCents);
  }, [opportunities, market, statusFilter]);

  const totalOpenValue = sortedOpps
    .filter((o) => o.status === "OPEN")
    .reduce((s, o) => s + o.reportingValueCents, 0);

  return (
    <DashboardShell title={dict.nav.opportunities}>
      <div className="space-y-6">
        <RecoverSubnav />

        <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary">
                {isFr
                  ? "Potentiel récupérable affiché (EUR consolidé)"
                  : "Recoverable pipeline (consolidated EUR)"}
              </p>
              <p className="font-mono text-xl font-bold text-text-primary tabular-nums">
                {formatMoney(totalOpenValue, "EUR", locale)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["OPEN", "SNOOZED", "WON", "DISMISSED", "ALL"] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === st
                      ? "bg-avelonn-ink text-white"
                      : "border border-border-subtle text-text-secondary"
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        {sortedOpps.length === 0 ? (
          <EmptyState
            title={
              isFr
                ? "Aucune opportunité dans cette vue"
                : "No opportunities in this view"
            }
            description={
              isFr
                ? "Toutes les opportunités commerciales oubliées sont traitées."
                : "All forgotten commercial opportunities have been handled."
            }
            actionLabel={isFr ? "Voir toutes" : "Show all"}
            onAction={() => setStatusFilter("ALL")}
          />
        ) : (
          <div className="space-y-3">
            {sortedOpps.map((opp) => (
              <article
                key={opp.id}
                className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        opp.priority === "HIGH"
                          ? "bg-status-overdue-bg text-status-overdue"
                          : opp.priority === "MEDIUM"
                            ? "bg-status-warn-bg text-status-warn"
                            : "bg-status-draft-bg text-status-draft"
                      }`}
                    >
                      {opp.priority}
                    </span>
                    <span className="rounded-full border border-border-subtle px-2 py-0.5 font-mono text-xs text-text-secondary">
                      {opp.ruleCode}
                    </span>
                    <span className="rounded-full bg-surface-frame px-2 py-0.5 font-mono text-xs text-text-secondary">
                      {opp.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-text-primary">
                    {isFr ? opp.titleFr : opp.titleEn}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {isFr ? opp.detailFr : opp.detailEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 font-mono text-base font-bold text-text-primary tabular-nums">
                    {formatMoney(opp.potentialValueCents, opp.currency, locale)}
                  </span>

                  {opp.actionType === "CONVERT" && opp.documentId && (
                    <button
                      type="button"
                      onClick={() => {
                        const created = convertQuoteToInvoice(opp.documentId!);
                        if (created) {
                          toast.success(
                            isFr ? "Converti en facture." : "Converted to invoice."
                          );
                          router.push(`/invoices/${created.id}`);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      <span>{dict.pilot.actionConvert}</span>
                    </button>
                  )}

                  {opp.actionType === "FIX_EMAIL" && (
                    <button
                      type="button"
                      onClick={() => router.push(`/clients/${opp.clientId}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <MailWarning className="h-3.5 w-3.5" />
                      <span>{dict.pilot.actionFixEmail}</span>
                    </button>
                  )}

                  {(opp.actionType === "REMIND" ||
                    opp.actionType === "RESUME") && (
                    <button
                      type="button"
                      onClick={() => {
                        if (opp.actionType === "RESUME" && opp.documentId) {
                          router.push(`/invoices/${opp.documentId}`);
                          return;
                        }
                        if (opp.documentId) sendManualReminder(opp.documentId);
                        updateOpportunityStatus(opp.id, "WON");
                        toast.success(
                          isFr ? "Relance envoyée." : "Follow-up sent."
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {opp.actionType === "RESUME"
                          ? dict.pilot.actionResume
                          : dict.pilot.actionRemind}
                      </span>
                    </button>
                  )}

                  {opp.status === "OPEN" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          updateOpportunityStatus(opp.id, "SNOOZED");
                          toast.info(
                            isFr ? "Reportée de 7 jours." : "Snoozed for 7 days."
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>{isFr ? "Reporter 7 j" : "Snooze 7d"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateOpportunityStatus(opp.id, "DISMISSED");
                          toast.info(isFr ? "Ignorée." : "Dismissed.");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>{isFr ? "Ignorer" : "Dismiss"}</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
