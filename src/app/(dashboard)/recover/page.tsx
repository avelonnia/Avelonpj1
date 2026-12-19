"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw, Send, X } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RecoverSubnav } from "@/components/recover/RecoverSubnav";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/lib/billing/money";
import type { DemoDocument } from "@/lib/mocks/demo-data";

export default function RecoverLogsPage() {
  const { dict, locale, market } = useApp();
  const {
    documents,
    clients,
    reminderLogs,
    reminderRules,
    sendManualReminder,
  } = useDemoStore();
  const isFr = locale === "fr";

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [previewDoc, setPreviewDoc] = useState<DemoDocument | null>(null);

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const dueInvoices = useMemo(
    () =>
      documents.filter(
        (d) =>
          (market === "ALL" || d.marketScope === market) &&
          (d.docType === "INVOICE" || d.docType === "DEPOSIT") &&
          d.lockedAt !== null &&
          d.balanceDueCents > 0 &&
          d.status !== "CREDITED"
      ),
    [documents, market]
  );

  const scopedLogs = useMemo(
    () =>
      reminderLogs.filter((l) => {
        const client = clientMap.get(l.clientId);
        return (
          market === "ALL" || !client || client.countryCode === market
        );
      }),
    [reminderLogs, clientMap, market]
  );

  const filteredLogs = useMemo(
    () =>
      scopedLogs.filter(
        (l) => statusFilter === "ALL" || l.status === statusFilter
      ),
    [scopedLogs, statusFilter]
  );

  const previewClient = previewDoc
    ? clientMap.get(previewDoc.clientId)
    : undefined;
  const activeRule = reminderRules.find((r) => r.cycleKey === "AUTO_J+7");

  const statusBadge = (status: string) => {
    switch (status) {
      case "OPENED":
      case "DELIVERED":
        return "bg-status-paid-bg text-status-paid";
      case "BOUNCED":
      case "FAILED":
        return "bg-status-overdue-bg text-status-overdue";
      case "SKIPPED":
        return "bg-status-warn-bg text-status-warn";
      default:
        return "bg-status-info-bg text-status-info";
    }
  };

  return (
    <DashboardShell title={dict.nav.reminders}>
      <div className="space-y-6">
        <RecoverSubnav />

        {/* Open / Overdue Queue */}
        <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-bold text-text-primary">
            {isFr
              ? "Factures suivies par Avelonn Recover"
              : "Invoices monitored by Avelonn Recover"}
          </h2>
          <div className="mt-4 space-y-3">
            {dueInvoices.map((doc) => {
              const client = clientMap.get(doc.clientId);
              const blockedReason = client?.emailBounced
                ? isFr
                  ? "Email rebondi"
                  : "Email bounced"
                : doc.remindersPaused || doc.status === "DISPUTED"
                  ? isFr
                    ? "En pause / litige"
                    : "Paused / disputed"
                  : !client?.remindersEnabled
                    ? isFr
                      ? "Client OFF"
                      : "Client OFF"
                    : null;

              return (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-frame/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/invoices/${doc.id}`}
                        className="font-mono text-xs font-bold text-avelonn-violet-deep hover:underline"
                      >
                        {doc.docNumber}
                      </Link>
                      <span className="text-sm font-semibold text-text-primary">
                        {client?.displayName}
                      </span>
                      {blockedReason && (
                        <span className="rounded-full bg-status-warn-bg px-2.5 py-0.5 text-xs font-semibold text-status-warn">
                          {blockedReason}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {client?.emailPrimary} · {doc.marketScope}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-text-primary tabular-nums">
                      {formatMoney(doc.balanceDueCents, doc.currency, locale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-avelonn-ink/90"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {isFr ? "Prévisualiser & relancer" : "Preview & send"}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Resend Deliverability Logs */}
        <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-bold text-text-primary">
              {isFr
                ? "Journaux d'envoi & délivrabilité Resend"
                : "Resend send & deliverability logs"}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "SENT", "DELIVERED", "OPENED", "BOUNCED", "SKIPPED"].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      statusFilter === st
                        ? "bg-avelonn-ink text-white"
                        : "border border-border-subtle text-text-secondary"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
              {statusFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className="inline-flex items-center gap-1 rounded-xl border border-border-subtle px-2.5 py-1 text-xs font-semibold"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{dict.pilot.resetFilters}</span>
                </button>
              )}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title={dict.pilot.emptyTitle}
                description={dict.pilot.emptyDescription}
                actionLabel={dict.pilot.resetFilters}
                onAction={() => setStatusFilter("ALL")}
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
                    <th className="py-3 pr-4">Cycle</th>
                    <th className="py-3 pr-4">Client / Email</th>
                    <th className="py-3 pr-4">{isFr ? "Objet" : "Subject"}</th>
                    <th className="py-3 pr-4">{isFr ? "Statut" : "Status"}</th>
                    <th className="py-3">{isFr ? "Motif / Détail" : "Detail"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredLogs.map((log) => {
                    const client = clientMap.get(log.clientId);
                    return (
                      <tr key={log.id}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold">
                          {log.cycleKey}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-text-primary">
                            {client?.displayName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {log.recipientEmail}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-xs text-text-primary">
                          {log.subjectRendered}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${statusBadge(
                              log.status
                            )}`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-text-secondary">
                          {log.skipReason || log.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Reminder Preview Modal */}
      {previewDoc && previewClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-avelonn-ink/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text-primary">
                {isFr
                  ? "Prévisualisation de la relance"
                  : "Reminder preview"}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg p-1 text-text-secondary hover:bg-surface-hover"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 rounded-xl bg-surface-frame p-4 text-xs">
              <p>
                <strong className="text-text-secondary">To:</strong>{" "}
                {previewClient.emailPrimary}
              </p>
              <p>
                <strong className="text-text-secondary">Subject:</strong>{" "}
                {(previewDoc.locale === "fr"
                  ? activeRule?.subjectFr
                  : activeRule?.subjectEn
                )
                  ?.replace("{{doc_number}}", previewDoc.docNumber ?? "")
                  .replace("{{days_overdue}}", String(previewDoc.daysOverdue))}
              </p>
              <p className="whitespace-pre-line border-t border-border-subtle pt-2 text-text-primary">
                {(previewDoc.locale === "fr"
                  ? activeRule?.bodyFr
                  : activeRule?.bodyEn
                )
                  ?.replace("{{client_name}}", previewClient.displayName)
                  .replace("{{doc_number}}", previewDoc.docNumber ?? "")
                  .replace(
                    "{{balance_due}}",
                    formatMoney(
                      previewDoc.balanceDueCents,
                      previewDoc.currency,
                      previewDoc.locale
                    )
                  )
                  .replace("{{portal_url}}", "https://app.avelonn.com/p/invoice/demo")}
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary"
              >
                {isFr ? "Fermer" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const log = sendManualReminder(previewDoc.id);
                  setPreviewDoc(null);
                  if (log?.status === "SKIPPED") {
                    toast.warning(log.skipReason ?? "Ignorée");
                  } else {
                    toast.success(
                      isFr
                        ? "Relance enregistrée dans le journal Resend."
                        : "Reminder logged in Resend log."
                    );
                  }
                }}
                className="rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white"
              >
                {isFr ? "Envoyer maintenant" : "Send now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
