"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, MailWarning, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { formatMoney } from "@/lib/billing/money";
import type { DemoOpportunity } from "@/lib/mocks/demo-data";

const PRIORITY_BADGE: Record<
  DemoOpportunity["priority"],
  { bg: string; text: string; labelFr: string; labelEn: string }
> = {
  HIGH: {
    bg: "bg-status-overdue-bg",
    text: "text-status-overdue",
    labelFr: "Haute",
    labelEn: "High",
  },
  MEDIUM: {
    bg: "bg-status-warn-bg",
    text: "text-status-warn",
    labelFr: "Moyenne",
    labelEn: "Medium",
  },
  LOW: {
    bg: "bg-status-draft-bg",
    text: "text-status-draft",
    labelFr: "Basse",
    labelEn: "Low",
  },
};

export function PriorityActions({
  opportunities,
}: {
  opportunities: DemoOpportunity[];
}) {
  const router = useRouter();
  const { dict, locale } = useApp();
  const { convertQuoteToInvoice, sendManualReminder } = useDemoStore();
  const topFive = opportunities.slice(0, 5);

  const getActionLabel = (actionType: DemoOpportunity["actionType"]) => {
    switch (actionType) {
      case "FIX_EMAIL":
        return dict.pilot.actionFixEmail;
      case "CONVERT":
        return dict.pilot.actionConvert;
      case "RESUME":
        return dict.pilot.actionResume;
      default:
        return dict.pilot.actionRemind;
    }
  };

  const handleAction = (opp: DemoOpportunity) => {
    if (opp.actionType === "FIX_EMAIL") {
      router.push(`/clients/${opp.clientId}`);
      return;
    }
    if (opp.actionType === "CONVERT" && opp.documentId) {
      const created = convertQuoteToInvoice(opp.documentId);
      if (created) {
        toast.success(
          locale === "fr"
            ? "Devis converti en facture brouillon."
            : "Quote converted to draft invoice."
        );
        router.push(`/invoices/${created.id}`);
        return;
      }
    }
    if (opp.actionType === "RESUME" && opp.documentId) {
      router.push(`/invoices/${opp.documentId}`);
      return;
    }
    if (opp.documentId) {
      sendManualReminder(opp.documentId);
      toast.success(
        locale === "fr"
          ? "Relance enregistrée et envoyée."
          : "Follow-up logged and sent."
      );
      return;
    }
    router.push("/recover/opportunities");
  };

  return (
    <section
      id="priority-actions"
      className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            {dict.pilot.priorityActionsTitle}
          </h2>
          <p className="text-xs text-text-secondary">
            {dict.pilot.priorityActionsSubtitle}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-avelonn-violet-soft px-3 py-1 font-mono text-xs font-semibold text-avelonn-violet-deep tabular-nums">
          <Sparkles className="h-3.5 w-3.5" />
          {topFive.length} / 5
        </span>
      </div>

      {topFive.length === 0 ? (
        <p className="mt-4 text-sm text-text-secondary">
          {locale === "fr"
            ? "Aucune action prioritaire ouverte sur ce marché."
            : "No open priority actions for this market."}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border-subtle">
          {topFive.map((opp) => {
            const prio = PRIORITY_BADGE[opp.priority];
            const title = locale === "fr" ? opp.titleFr : opp.titleEn;
            const detail = locale === "fr" ? opp.detailFr : opp.detailEn;
            const actionLabel = getActionLabel(opp.actionType);

            return (
              <li
                key={opp.id}
                className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      opp.ruleCode === "EMAIL_BOUNCED"
                        ? "bg-status-overdue-bg text-status-overdue"
                        : "bg-avelonn-violet-soft text-avelonn-violet"
                    }`}
                  >
                    {opp.ruleCode === "EMAIL_BOUNCED" ? (
                      <MailWarning className="h-4 w-4" />
                    ) : (
                      <AlertTriangle className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${prio.bg} ${prio.text}`}
                      >
                        {locale === "fr" ? prio.labelFr : prio.labelEn}
                      </span>
                      <span className="rounded-full border border-border-subtle px-2 py-0.5 font-mono text-xs text-text-secondary">
                        {opp.marketScope}
                      </span>
                      <p className="text-sm font-semibold text-text-primary">
                        {title}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">{detail}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <span className="font-mono text-sm font-semibold text-text-primary tabular-nums">
                    {formatMoney(opp.potentialValueCents, opp.currency, locale)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAction(opp)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:border-avelonn-violet hover:bg-avelonn-violet-soft/60 hover:text-avelonn-violet-deep"
                  >
                    <span>{actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
