"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { interpolate } from "@/lib/i18n";
import type { DemoClient, DemoDocument } from "@/lib/mocks/demo-data";
import { DocumentTripleBadge } from "@/components/documents/DocumentTripleBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DocQuickFilter } from "./KpiCards";

interface RecentDocumentsTableProps {
  documents: DemoDocument[];
  clients: DemoClient[];
  activeFilter: DocQuickFilter;
  onFilterChange: (filter: DocQuickFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetAll: () => void;
  totalBeforeFilter: number;
}

export function RecentDocumentsTable({
  documents,
  clients,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  onResetAll,
  totalBeforeFilter,
}: RecentDocumentsTableProps) {
  const { dict, locale } = useApp();
  const { sendManualReminder } = useDemoStore();
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const filterChips: Array<{ value: DocQuickFilter; label: string }> = [
    { value: "ALL", label: dict.pilot.filterAll },
    { value: "INVOICES", label: dict.pilot.filterInvoices },
    { value: "QUOTES", label: dict.pilot.filterQuotes },
    { value: "DRAFTS", label: dict.pilot.filterDrafts },
    { value: "OVERDUE", label: dict.pilot.filterOverdue },
  ];

  const hasActiveFilters =
    activeFilter !== "ALL" || searchQuery.trim().length > 0;

  return (
    <section
      id="recent-documents"
      className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            {dict.pilot.recentDocsTitle}
          </h2>
          <p className="text-xs text-text-secondary">
            {dict.pilot.recentDocsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-surface-frame px-3 py-1 font-mono text-xs font-medium text-text-secondary tabular-nums">
            {interpolate(dict.pilot.showingCount, {
              shown: documents.length,
              total: totalBeforeFilter,
            })}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:bg-surface-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{dict.pilot.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterChips.map((chip) => {
            const active = activeFilter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => onFilterChange(chip.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-avelonn-ink text-white"
                    : "border border-border-subtle bg-surface-card text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={dict.topbar.searchPlaceholder}
            className="w-full rounded-xl border border-border-subtle bg-surface-frame py-2 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-avelonn-violet focus:bg-surface-card focus:outline-none"
          />
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title={dict.pilot.emptyTitle}
            description={dict.pilot.emptyDescription}
            actionLabel={dict.pilot.resetFilters}
            onAction={onResetAll}
          />
        </div>
      ) : (
        <>
          <div className="mt-5 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  <th className="py-3 pr-4">{dict.pilot.colDocument}</th>
                  <th className="py-3 pr-4">{dict.pilot.colClient}</th>
                  <th className="py-3 pr-4">{dict.pilot.colBadges}</th>
                  <th className="py-3 pr-4">{dict.pilot.colDate}</th>
                  <th className="py-3 pr-4 text-right">{dict.pilot.colAmount}</th>
                  <th className="py-3 text-right">{dict.pilot.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {documents.map((doc) => {
                  const client = clientMap.get(doc.clientId);
                  const displayDate =
                    doc.dueDate ?? doc.quoteValidUntil ?? doc.issueDate;
                  const canRemind =
                    doc.status === "OVERDUE" ||
                    doc.status === "PARTIALLY_PAID" ||
                    doc.status === "VIEWED";
                  const docHref =
                    doc.docType === "QUOTE"
                      ? `/quotes/${doc.id}`
                      : `/invoices/${doc.id}`;

                  return (
                    <tr
                      key={doc.id}
                      className="transition hover:bg-surface-hover/80"
                    >
                      <td className="py-3.5 pr-4 align-middle">
                        <Link
                          href={docHref}
                          className="block font-mono text-xs font-semibold text-avelonn-violet-deep hover:underline"
                        >
                          {doc.docNumber ?? dict.pilot.draftLabel}
                        </Link>
                        <span className="mt-0.5 block text-xs text-text-secondary">
                          {doc.marketScope} · {doc.currency}
                        </span>
                      </td>

                      <td className="py-3.5 pr-4 align-middle">
                        <Link
                          href={`/clients/${doc.clientId}`}
                          className="block font-semibold text-text-primary hover:text-avelonn-violet-deep"
                        >
                          {client?.displayName}
                        </Link>
                        <span className="block text-xs text-text-secondary">
                          {client?.emailPrimary}
                        </span>
                      </td>

                      <td className="py-3.5 pr-4 align-middle">
                        <DocumentTripleBadge
                          docType={doc.docType}
                          operationNature={doc.operationNature}
                          status={doc.status}
                          daysOverdue={doc.daysOverdue}
                          balanceDueCents={doc.balanceDueCents}
                          currency={doc.currency}
                        />
                      </td>

                      <td className="py-3.5 pr-4 align-middle font-mono text-xs text-text-secondary tabular-nums">
                        {formatIsoDate(displayDate, locale)}
                      </td>

                      <td className="py-3.5 pr-4 align-middle text-right">
                        <span className="block font-mono text-sm font-semibold text-text-primary tabular-nums">
                          {formatMoney(doc.totalCents, doc.currency, locale)}
                        </span>
                        {doc.currency !== "EUR" && (
                          <span className="block font-mono text-xs text-text-secondary tabular-nums">
                            {dict.pilot.fxBadgeManual}:{" "}
                            {formatMoney(doc.reportingTotalCents, "EUR", locale)}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 text-right align-middle">
                        {canRemind ? (
                          <button
                            type="button"
                            onClick={() => {
                              const log = sendManualReminder(doc.id);
                              if (log?.status === "SKIPPED") {
                                toast.warning(log.skipReason ?? "Relance ignorée");
                              } else {
                                toast.success(
                                  interpolate(dict.toasts.reminderQueued, {
                                    target:
                                      doc.docNumber ??
                                      client?.displayName ??
                                      doc.id,
                                  })
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:border-avelonn-violet hover:bg-avelonn-violet-soft/60 hover:text-avelonn-violet-deep"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>{dict.pilot.actionRemind}</span>
                          </button>
                        ) : (
                          <Link
                            href={docHref}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:border-avelonn-violet hover:bg-avelonn-violet-soft/60 hover:text-avelonn-violet-deep"
                          >
                            <span>{dict.pilot.actionView}</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 space-y-3 md:hidden">
            {documents.map((doc) => {
              const client = clientMap.get(doc.clientId);
              const displayDate =
                doc.dueDate ?? doc.quoteValidUntil ?? doc.issueDate;
              const docHref =
                doc.docType === "QUOTE"
                  ? `/quotes/${doc.id}`
                  : `/invoices/${doc.id}`;

              return (
                <article
                  key={doc.id}
                  className="rounded-2xl border border-border-subtle bg-surface-frame/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={docHref}
                        className="font-mono text-xs font-semibold text-avelonn-violet-deep hover:underline"
                      >
                        {doc.docNumber ?? dict.pilot.draftLabel}
                      </Link>
                      <Link
                        href={`/clients/${doc.clientId}`}
                        className="mt-0.5 block text-sm font-semibold text-text-primary"
                      >
                        {client?.displayName}
                      </Link>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-text-primary tabular-nums">
                        {formatMoney(doc.totalCents, doc.currency, locale)}
                      </p>
                      {doc.currency !== "EUR" && (
                        <p className="font-mono text-xs text-text-secondary tabular-nums">
                          {formatMoney(doc.reportingTotalCents, "EUR", locale)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <DocumentTripleBadge
                      docType={doc.docType}
                      operationNature={doc.operationNature}
                      status={doc.status}
                      daysOverdue={doc.daysOverdue}
                      balanceDueCents={doc.balanceDueCents}
                      currency={doc.currency}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-3">
                    <span className="font-mono text-xs text-text-secondary tabular-nums">
                      {formatIsoDate(displayDate, locale)}
                    </span>
                    <Link
                      href={docHref}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <span>{dict.pilot.actionView}</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
