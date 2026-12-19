"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { MailWarning, Plus, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { ScoreBadge } from "@/components/clients/ScoreBadge";
import { ClientQuickDrawer } from "@/components/documents/ClientQuickDrawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/lib/billing/money";
import type { PaymentScoreLabel } from "@/lib/billing/scoring";
import { interpolate } from "@/lib/i18n";

export default function ClientsPage() {
  const { dict, locale, market } = useApp();
  const { clients, documents, toggleClientReminders } = useDemoStore();
  const isFr = locale === "fr";

  const [scoreFilter, setScoreFilter] = useState<"ALL" | PaymentScoreLabel>(
    "ALL"
  );
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const scopedClients = useMemo(
    () =>
      clients.filter((c) => market === "ALL" || c.countryCode === market),
    [clients, market]
  );

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedClients.filter((c) => {
      if (scoreFilter !== "ALL" && c.paymentScoreLabel !== scoreFilter) {
        return false;
      }
      if (q) {
        return (
          c.displayName.toLowerCase().includes(q) ||
          c.emailPrimary.toLowerCase().includes(q) ||
          (c.siren?.includes(q) ?? false) ||
          (c.vatNumber?.toLowerCase().includes(q) ?? false) ||
          (c.taxId?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [scopedClients, scoreFilter, search]);

  const getOpenBalance = (clientId: string) =>
    documents
      .filter(
        (d) =>
          d.clientId === clientId &&
          (d.docType === "INVOICE" || d.docType === "DEPOSIT") &&
          d.status !== "DRAFT" &&
          d.status !== "CREDITED"
      )
      .reduce((acc, d) => acc + d.balanceDueCents, 0);

  const resetAll = () => {
    setScoreFilter("ALL");
    setSearch("");
    toast.info(dict.toasts.filtersReset);
  };

  const scoreChips: Array<{ value: "ALL" | PaymentScoreLabel; label: string }> =
    [
      { value: "ALL", label: isFr ? "Tous" : "All" },
      { value: "RELIABLE", label: isFr ? "Fiables" : "Reliable" },
      { value: "WATCH", label: isFr ? "À surveiller" : "Watch" },
      { value: "LATE_PRONE", label: isFr ? "Retards" : "Late-prone" },
      { value: "NEW", label: isFr ? "Nouveaux" : "New" },
    ];

  return (
    <DashboardShell title={dict.nav.clients}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {scoreChips.map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setScoreFilter(chip.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  scoreFilter === chip.value
                    ? "bg-avelonn-ink text-white"
                    : "border border-border-subtle bg-surface-card text-text-secondary hover:bg-surface-hover"
                }`}
              >
                {chip.label}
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
                placeholder={
                  isFr ? "Nom, SIREN, TVA, email…" : "Name, VAT, Tax ID, email…"
                }
                className="w-full rounded-xl border border-border-subtle bg-surface-card py-2 pl-9 pr-3 text-sm text-text-primary"
              />
            </div>
            {(scoreFilter !== "ALL" || search.trim().length > 0) && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-xs font-semibold text-text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{dict.pilot.resetFilters}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white hover:bg-avelonn-ink/90"
            >
              <Plus className="h-4 w-4" />
              <span>{dict.topbar.createClient}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4">
            <span className="rounded-full bg-surface-frame px-3 py-1 font-mono text-xs font-medium text-text-secondary tabular-nums">
              {interpolate(dict.pilot.showingCount, {
                shown: filteredClients.length,
                total: scopedClients.length,
              })}
            </span>
          </div>

          {filteredClients.length === 0 ? (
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
                      <th className="py-3 pr-4">Client</th>
                      <th className="py-3 pr-4">
                        {isFr ? "Marché & ID fiscal" : "Market & Tax ID"}
                      </th>
                      <th className="py-3 pr-4">
                        {isFr ? "Score payeur" : "Payer score"}
                      </th>
                      <th className="py-3 pr-4">
                        {isFr ? "Relances auto" : "Auto-reminders"}
                      </th>
                      <th className="py-3 pr-4 text-right">
                        {isFr ? "Solde ouvert" : "Open balance"}
                      </th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredClients.map((client) => {
                      const initials = client.displayName
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")
                        .toUpperCase();
                      const openBalance = getOpenBalance(client.id);
                      const taxLabel =
                        client.siren ||
                        client.vatNumber ||
                        client.taxId ||
                        "—";

                      return (
                        <tr
                          key={client.id}
                          className="hover:bg-surface-hover/80"
                        >
                          <td className="py-3.5 pr-4">
                            <Link
                              href={`/clients/${client.id}`}
                              className="flex items-center gap-3"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-avelonn-violet-soft font-mono text-xs font-bold text-avelonn-violet-deep">
                                {initials}
                              </span>
                              <div>
                                <p className="font-semibold text-text-primary hover:text-avelonn-violet-deep">
                                  {client.displayName}
                                </p>
                                <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                                  {client.emailBounced && (
                                    <MailWarning className="h-3.5 w-3.5 text-status-overdue" />
                                  )}
                                  <span>{client.emailPrimary}</span>
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="rounded-full border border-border-subtle px-2 py-0.5 font-mono text-xs font-semibold text-text-primary">
                              {client.countryCode}
                            </span>
                            <span className="ml-2 font-mono text-xs text-text-secondary">
                              {taxLabel}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4">
                            <ScoreBadge label={client.paymentScoreLabel} />
                          </td>
                          <td className="py-3.5 pr-4">
                            <button
                              type="button"
                              onClick={() => {
                                toggleClientReminders(client.id);
                                toast.info(
                                  client.remindersEnabled
                                    ? isFr
                                      ? "Relances auto désactivées."
                                      : "Auto-reminders disabled."
                                    : isFr
                                      ? "Relances auto activées."
                                      : "Auto-reminders enabled."
                                );
                              }}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                client.remindersEnabled
                                  ? "bg-status-paid-bg text-status-paid"
                                  : "bg-status-draft-bg text-status-draft"
                              }`}
                            >
                              {client.remindersEnabled ? "ON" : "OFF"}
                            </button>
                          </td>
                          <td className="py-3.5 pr-4 text-right font-mono font-semibold text-text-primary tabular-nums">
                            {formatMoney(openBalance, client.currency, locale)}
                          </td>
                          <td className="py-3.5 text-right">
                            <Link
                              href={`/clients/${client.id}`}
                              className="inline-flex rounded-xl border border-border-subtle px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-avelonn-violet hover:bg-avelonn-violet-soft/60"
                            >
                              {isFr ? "Fiche 360°" : "360° View"}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {filteredClients.map((client) => {
                  const openBalance = getOpenBalance(client.id);
                  return (
                    <Link
                      key={client.id}
                      href={`/clients/${client.id}`}
                      className="block rounded-2xl border border-border-subtle bg-surface-frame/50 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-text-primary">
                            {client.displayName}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {client.emailPrimary}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold text-text-primary tabular-nums">
                          {formatMoney(openBalance, client.currency, locale)}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <ScoreBadge label={client.paymentScoreLabel} />
                        <span className="font-mono text-xs text-text-secondary">
                          {client.countryCode}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <ClientQuickDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </DashboardShell>
  );
}
