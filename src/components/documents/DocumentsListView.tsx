"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { interpolate } from "@/lib/i18n";
import { DocumentTripleBadge } from "./DocumentTripleBadge";
import { EmptyState } from "@/components/ui/EmptyState";

type StatusFilter =
  | "ALL"
  | "DRAFT"
  | "OPEN"
  | "OVERDUE"
  | "PAID"
  | "ACCEPTED"
  | "VIEWED";

export function DocumentsListView({ mode }: { mode: "INVOICES" | "QUOTES" }) {
  const { dict, locale, market } = useApp();
  const { documents, clients } = useDemoStore();
  const isFr = locale === "fr";
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const scopedDocs = useMemo(() => {
    return documents.filter((d) => {
      const matchesMode =
        mode === "QUOTES"
          ? d.docType === "QUOTE"
          : d.docType === "INVOICE" ||
            d.docType === "DEPOSIT" ||
            d.docType === "CREDIT_NOTE";
      const matchesMarket = market === "ALL" || d.marketScope === market;
      return matchesMode && matchesMarket;
    });
  }, [documents, mode, market]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedDocs.filter((d) => {
      if (statusFilter === "DRAFT" && d.status !== "DRAFT") return false;
      if (statusFilter === "OVERDUE" && d.status !== "OVERDUE") return false;
      if (statusFilter === "PAID" && d.status !== "PAID") return false;
      if (statusFilter === "ACCEPTED" && d.status !== "ACCEPTED") return false;
      if (statusFilter === "VIEWED" && d.status !== "VIEWED") return false;
      if (
        statusFilter === "OPEN" &&
        !["ISSUED", "SENT", "VIEWED", "PARTIALLY_PAID", "OVERDUE"].includes(
          d.status
        )
      ) {
        return false;
      }

      if (q) {
        const client = clientMap.get(d.clientId);
        return (
          (d.docNumber?.toLowerCase().includes(q) ?? false) ||
          (client?.displayName.toLowerCase().includes(q) ?? false) ||
          d.publicNotes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopedDocs, statusFilter, search, clientMap]);

  const chips: Array<{ value: StatusFilter; label: string }> =
    mode === "QUOTES"
      ? [
          { value: "ALL", label: isFr ? "Tous" : "All" },
          { value: "DRAFT", label: isFr ? "Brouillons" : "Drafts" },
          { value: "VIEWED", label: isFr ? "Consultés" : "Viewed" },
          { value: "ACCEPTED", label: isFr ? "Acceptés" : "Accepted" },
        ]
      : [
          { value: "ALL", label: isFr ? "Toutes" : "All" },
          { value: "DRAFT", label: isFr ? "Brouillons" : "Drafts" },
          { value: "OPEN", label: isFr ? "En attente" : "Open" },
          { value: "OVERDUE", label: isFr ? "En retard" : "Overdue" },
          { value: "PAID", label: isFr ? "Payées" : "Paid" },
        ];

  const resetAll = () => {
    setStatusFilter("ALL");
    setSearch("");
    toast.info(dict.toasts.filtersReset);
  };

  const newHref = mode === "QUOTES" ? "/quotes/new" : "/invoices/new";
  const newLabel =
    mode === "QUOTES" ? dict.topbar.createQuote : dict.topbar.createInvoice;
  const basePath = mode === "QUOTES" ? "/quotes" : "/invoices";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setStatusFilter(c.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === c.value
                  ? "bg-avelonn-ink text-white"
                  : "border border-border-subtle bg-surface-card text-text-secondary hover:bg-surface-hover"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.topbar.searchPlaceholder}
              className="w-full rounded-xl border border-border-subtle bg-surface-card py-2 pl-9 pr-3 text-sm text-text-primary"
            />
          </div>
          {(statusFilter !== "ALL" || search.trim().length > 0) && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{dict.pilot.resetFilters}</span>
            </button>
          )}
          <Link
            href={newHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90"
          >
            <Plus className="h-4 w-4" />
            <span>{newLabel}</span>
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex items-center justify-between">
          <span className="rounded-full bg-surface-frame px-3 py-1 font-mono text-xs font-medium text-text-secondary tabular-nums">
            {interpolate(dict.pilot.showingCount, {
              shown: filteredDocs.length,
              total: scopedDocs.length,
            })}
          </span>
        </div>

        {filteredDocs.length === 0 ? (
          <EmptyState
            title={dict.pilot.emptyTitle}
            description={dict.pilot.emptyDescription}
            actionLabel={dict.pilot.resetFilters}
            onAction={resetAll}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    <th className="py-3 pr-4">{dict.pilot.colDocument}</th>
                    <th className="py-3 pr-4">{dict.pilot.colClient}</th>
                    <th className="py-3 pr-4">{dict.pilot.colBadges}</th>
                    <th className="py-3 pr-4">{dict.pilot.colDate}</th>
                    <th className="py-3 pr-4 text-right">
                      {dict.pilot.colAmount}
                    </th>
                    <th className="py-3 text-right">{dict.pilot.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredDocs.map((doc) => {
                    const client = clientMap.get(doc.clientId);
                    const displayDate =
                      doc.dueDate ?? doc.quoteValidUntil ?? doc.issueDate;
                    return (
                      <tr key={doc.id} className="hover:bg-surface-hover/80">
                        <td className="py-3.5 pr-4">
                          <Link
                            href={`${basePath}/${doc.id}`}
                            className="font-mono text-xs font-semibold text-avelonn-violet-deep hover:underline"
                          >
                            {doc.docNumber ?? dict.pilot.draftLabel}
                          </Link>
                          <p className="text-xs text-text-secondary">
                            {doc.marketScope} · {doc.currency}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <Link
                            href={`/clients/${doc.clientId}`}
                            className="font-semibold text-text-primary hover:text-avelonn-violet-deep"
                          >
                            {client?.displayName}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4">
                          <DocumentTripleBadge
                            docType={doc.docType}
                            operationNature={doc.operationNature}
                            status={doc.status}
                            daysOverdue={doc.daysOverdue}
                            balanceDueCents={doc.balanceDueCents}
                            currency={doc.currency}
                          />
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-text-secondary tabular-nums">
                          {formatIsoDate(displayDate, locale)}
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono font-semibold text-text-primary tabular-nums">
                          {formatMoney(doc.totalCents, doc.currency, locale)}
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            href={`${basePath}/${doc.id}`}
                            className="inline-flex rounded-xl border border-border-subtle px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-avelonn-violet hover:bg-avelonn-violet-soft/60"
                          >
                            {dict.pilot.actionView}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 md:hidden">
              {filteredDocs.map((doc) => {
                const client = clientMap.get(doc.clientId);
                return (
                  <Link
                    key={doc.id}
                    href={`${basePath}/${doc.id}`}
                    className="block rounded-2xl border border-border-subtle bg-surface-frame/50 p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-mono text-xs font-semibold text-avelonn-violet-deep">
                          {doc.docNumber ?? dict.pilot.draftLabel}
                        </p>
                        <p className="mt-0.5 font-semibold text-text-primary">
                          {client?.displayName}
                        </p>
                      </div>
                      <p className="font-mono text-sm font-bold text-text-primary tabular-nums">
                        {formatMoney(doc.totalCents, doc.currency, locale)}
                      </p>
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
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
