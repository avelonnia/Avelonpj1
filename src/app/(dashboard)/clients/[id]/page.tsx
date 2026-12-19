"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Lock,
  MailWarning,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { ScoreBadge } from "@/components/clients/ScoreBadge";
import { DocumentTripleBadge } from "@/components/documents/DocumentTripleBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { buildSafeCsv } from "@/lib/billing/csv-safe";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { interpolate } from "@/lib/i18n";

type ClientTab =
  | "DOCUMENTS"
  | "TRANSACTIONS"
  | "RECOVER"
  | "CONTACTS"
  | "NOTES";

export default function ClientDetail360Page() {
  const params = useParams<{ id: string }>();
  const { dict, locale } = useApp();
  const {
    clients,
    documents,
    payments,
    reminderLogs,
    opportunities,
    interactions,
    toggleClientReminders,
    updateClient,
    addClientInteraction,
  } = useDemoStore();
  const isFr = locale === "fr";

  const client = clients.find((c) => c.id === params.id);
  const [activeTab, setActiveTab] = useState<ClientTab>("DOCUMENTS");
  const [docSearch, setDocSearch] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState<"ALL" | "INVOICE" | "QUOTE">("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [newEmail, setNewEmail] = useState(client?.emailPrimary ?? "");
  const [noteInput, setNoteInput] = useState("");
  const [internalNotesDraft, setInternalNotesDraft] = useState(
    client?.internalNotes ?? ""
  );

  const clientDocs = useMemo(
    () => documents.filter((d) => d.clientId === params.id),
    [documents, params.id]
  );

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return clientDocs.filter((d) => {
      if (docTypeFilter === "INVOICE" && d.docType === "QUOTE") return false;
      if (docTypeFilter === "QUOTE" && d.docType !== "QUOTE") return false;
      if (q) {
        return (
          (d.docNumber?.toLowerCase().includes(q) ?? false) ||
          d.publicNotes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [clientDocs, docSearch, docTypeFilter]);

  const paginatedDocs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredDocs.slice(start, start + pageSize);
  }, [filteredDocs, page]);

  if (!client) {
    return (
      <DashboardShell title={dict.nav.clients}>
        <div className="rounded-2xl border border-border-subtle bg-surface-card p-8 text-center">
          <p className="text-sm font-semibold">
            {isFr ? "Client introuvable." : "Client not found."}
          </p>
          <Link
            href="/clients"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{dict.nav.clients}</span>
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const initials = client.displayName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const openBalanceCents = clientDocs
    .filter(
      (d) =>
        (d.docType === "INVOICE" || d.docType === "DEPOSIT") &&
        d.status !== "DRAFT" &&
        d.status !== "CREDITED"
    )
    .reduce((s, d) => s + d.balanceDueCents, 0);

  const clientDocIds = new Set(clientDocs.map((d) => d.id));
  const clientPayments = payments.filter((p) => clientDocIds.has(p.documentId));
  const clientReminders = reminderLogs.filter((r) => r.clientId === client.id);
  const clientOpps = opportunities.filter((o) => o.clientId === client.id);
  const clientInteractions = interactions.filter(
    (i) => i.clientId === client.id
  );

  const taxIdDisplay =
    client.countryCode === "FR"
      ? `SIREN ${client.siren || "—"} · TVA ${client.vatNumber || "—"}`
      : client.countryCode === "EU"
        ? `VAT ${client.vatNumber || "—"}`
        : `EIN / Tax ID ${client.taxId || "—"}`;

  const handleExport = (format: "CSV" | "PDF" | "XLSX") => {
    if (format === "CSV") {
      const csv = buildSafeCsv(
        ["Document", "Type", "Nature", "Status", "Date", "Currency", "Total"],
        filteredDocs.map((d) => [
          d.docNumber ?? "DRAFT",
          d.docType,
          d.operationNature,
          d.status,
          d.issueDate,
          d.currency,
          (d.totalCents / 100).toFixed(2),
        ])
      );
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${client.displayName.toLowerCase().replace(/\s+/g, "-")}-docs.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(isFr ? "Export CSV téléchargé." : "CSV exported.");
      return;
    }
    toast.info(
      isFr
        ? `Export ${format} prêt côté serveur en Phase 5.`
        : `${format} export handled server-side in Phase 5.`
    );
  };

  const tabs: Array<{ id: ClientTab; label: string }> = [
    { id: "DOCUMENTS", label: isFr ? "Devis & Factures" : "Quotes & Invoices" },
    { id: "TRANSACTIONS", label: "Transactions" },
    { id: "RECOVER", label: isFr ? "Relances & Opportunités" : "Recover & Radar" },
    { id: "CONTACTS", label: "Contacts" },
    { id: "NOTES", label: isFr ? "Notes internes" : "Internal notes" },
  ];

  return (
    <DashboardShell title={client.displayName}>
      <div className="space-y-6">
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.nav.clients}</span>
        </Link>

        {/* Biliex-inspired 360° Client Header */}
        <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-avelonn-violet text-lg font-bold text-white shadow-sm">
                {initials}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-text-primary">
                    {client.legalName}
                  </h2>
                  <ScoreBadge label={client.paymentScoreLabel} />
                  {client.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-border-subtle bg-surface-frame px-2.5 py-0.5 font-mono text-xs font-medium text-text-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="mt-1 flex items-center gap-2 text-xs text-text-secondary">
                  <span>{client.countryCode}</span>
                  <span>·</span>
                  <span className="font-mono">{taxIdDisplay}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  toggleClientReminders(client.id);
                  toast.info(
                    client.remindersEnabled
                      ? isFr
                        ? "Relances auto coupées pour ce client."
                        : "Auto-reminders paused for client."
                      : isFr
                        ? "Relances auto activées."
                        : "Auto-reminders enabled."
                  );
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  client.remindersEnabled
                    ? "border-status-paid/30 bg-status-paid-bg text-status-paid"
                    : "border-border-subtle bg-surface-frame text-text-secondary"
                }`}
              >
                <span>
                  {isFr ? "Relances auto :" : "Auto-reminders:"}{" "}
                  {client.remindersEnabled ? "ON" : "OFF"}
                </span>
              </button>

              <Link
                href="/invoices/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white hover:bg-avelonn-ink/90"
              >
                <Plus className="h-4 w-4" />
                <span>{isFr ? "Nouveau document" : "New document"}</span>
              </Link>
            </div>
          </div>

          {/* Horizontal Metadata Strip */}
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-border-subtle pt-5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <dt className="text-xs text-text-secondary">
                {isFr ? "Contact principal" : "Primary contact"}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-text-primary">
                {client.contactName || "—"}
              </dd>
              <dd className="flex items-center gap-1 text-xs text-text-secondary">
                {client.emailBounced && (
                  <MailWarning className="h-3.5 w-3.5 text-status-overdue" />
                )}
                <span className="truncate">{client.emailPrimary}</span>
              </dd>
            </div>

            <div>
              <dt className="text-xs text-text-secondary">
                {isFr ? "Téléphone & CC" : "Phone & CC"}
              </dt>
              <dd className="mt-1 font-mono text-sm text-text-primary">
                {client.phone || "—"}
              </dd>
              <dd className="truncate text-xs text-text-secondary">
                {client.emailCc.length > 0 ? client.emailCc.join(", ") : "—"}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-text-secondary">
                {isFr ? "Solde ouvert" : "Open balance"}
              </dt>
              <dd className="mt-1 font-mono text-lg font-bold text-text-primary tabular-nums">
                {formatMoney(openBalanceCents, client.currency, locale)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-text-secondary">
                {isFr ? "Délai moyen de paiement" : "Avg days to pay"}
              </dt>
              <dd className="mt-1 font-mono text-lg font-bold text-text-primary tabular-nums">
                {client.avgDaysToPay !== null
                  ? `${client.avgDaysToPay} j`
                  : "—"}
              </dd>
              <dd className="text-xs text-text-secondary">
                Net {client.paymentTermsDays}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-text-secondary">
                {isFr ? "Adresse facturation" : "Billing address"}
              </dt>
              <dd className="mt-1 text-xs font-medium text-text-primary">
                {client.billingAddress.line1}
              </dd>
              <dd className="text-xs text-text-secondary">
                {client.billingAddress.postalCode} {client.billingAddress.city}
              </dd>
            </div>
          </dl>
        </section>

        {/* Underlined Tabs */}
        <div className="border-b border-border-subtle">
          <nav className="-mb-px flex gap-6 overflow-x-auto">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition ${
                    active
                      ? "border-avelonn-violet text-avelonn-violet-deep"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab 1: Quotes & Invoices */}
        {activeTab === "DOCUMENTS" && (
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["ALL", "INVOICE", "QUOTE"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setDocTypeFilter(f);
                      setPage(1);
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      docTypeFilter === f
                        ? "bg-avelonn-ink text-white"
                        : "border border-border-subtle text-text-secondary"
                    }`}
                  >
                    {f === "ALL"
                      ? isFr
                        ? "Tous"
                        : "All"
                      : f === "INVOICE"
                        ? dict.nav.invoices
                        : dict.nav.quotes}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                  <input
                    type="search"
                    value={docSearch}
                    onChange={(e) => {
                      setDocSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder={dict.topbar.searchPlaceholder}
                    className="w-full rounded-xl border border-border-subtle bg-surface-frame py-1.5 pl-9 pr-3 text-sm"
                  />
                </div>
                {(docTypeFilter !== "ALL" || docSearch.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDocTypeFilter("ALL");
                      setDocSearch("");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-border-subtle px-3 py-1.5 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{dict.pilot.resetFilters}</span>
                  </button>
                )}
                <div className="inline-flex items-center gap-1">
                  {(["CSV", "PDF", "XLSX"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleExport(fmt)}
                      className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-surface-card px-2.5 py-1.5 font-mono text-xs font-semibold text-text-primary hover:bg-surface-hover"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{fmt}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="rounded-full bg-surface-frame px-3 py-1 font-mono text-xs text-text-secondary tabular-nums">
                {interpolate(dict.pilot.showingCount, {
                  shown: paginatedDocs.length,
                  total: filteredDocs.length,
                })}
              </span>
            </div>

            {paginatedDocs.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title={dict.pilot.emptyTitle}
                  description={dict.pilot.emptyDescription}
                  actionLabel={dict.pilot.resetFilters}
                  onAction={() => {
                    setDocTypeFilter("ALL");
                    setDocSearch("");
                  }}
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-xs font-semibold uppercase text-text-secondary">
                      <th className="py-3 pr-4">Document</th>
                      <th className="py-3 pr-4">{dict.pilot.colBadges}</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4 text-right">Total</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {paginatedDocs.map((doc) => (
                      <tr key={doc.id} className="hover:bg-surface-hover/70">
                        <td className="py-3 pr-4 font-mono text-xs font-semibold">
                          {doc.docNumber ?? dict.pilot.draftLabel}
                        </td>
                        <td className="py-3 pr-4">
                          <DocumentTripleBadge
                            docType={doc.docType}
                            operationNature={doc.operationNature}
                            status={doc.status}
                            daysOverdue={doc.daysOverdue}
                            balanceDueCents={doc.balanceDueCents}
                            currency={doc.currency}
                          />
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-text-secondary tabular-nums">
                          {formatIsoDate(doc.issueDate, locale)}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums">
                          {formatMoney(doc.totalCents, doc.currency, locale)}
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            href={
                              doc.docType === "QUOTE"
                                ? `/quotes/${doc.id}`
                                : `/invoices/${doc.id}`
                            }
                            className="rounded-xl border border-border-subtle px-3 py-1 text-xs font-semibold hover:border-avelonn-violet"
                          >
                            {dict.pilot.actionView}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Transactions */}
        {activeTab === "TRANSACTIONS" && (
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
            <h3 className="text-sm font-bold text-text-primary">
              {isFr ? "Historique des encaissements" : "Payment history"}
            </h3>
            {clientPayments.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">
                {isFr
                  ? "Aucun paiement enregistré pour ce client."
                  : "No recorded payments for this client."}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border-subtle">
                {clientPayments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-text-primary">
                        {p.method} · {p.reference || "—"}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {formatIsoDate(p.paymentDate, locale)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-status-paid tabular-nums">
                      {formatMoney(p.amountCents, p.currency, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Tab 3: Recover & Radar */}
        {activeTab === "RECOVER" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-sm font-bold text-text-primary">
                {isFr ? "Relances envoyées" : "Reminder logs"}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {clientReminders.length === 0 ? (
                  <p className="text-xs text-text-secondary">—</p>
                ) : (
                  clientReminders.map((log) => (
                    <li
                      key={log.id}
                      className="rounded-xl border border-border-subtle p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold">
                          {log.cycleKey}
                        </span>
                        <span className="rounded-full bg-surface-frame px-2 py-0.5 font-mono text-xs font-semibold">
                          {log.status}
                        </span>
                      </div>
                      <p className="mt-1 text-text-secondary">
                        {log.subjectRendered}
                      </p>
                      {log.skipReason && (
                        <p className="mt-1 text-status-overdue">
                          {log.skipReason}
                        </p>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </section>

            <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-sm font-bold text-text-primary">
                {isFr ? "Opportunités détectées" : "Detected opportunities"}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {clientOpps.length === 0 ? (
                  <p className="text-xs text-text-secondary">—</p>
                ) : (
                  clientOpps.map((o) => (
                    <li
                      key={o.id}
                      className="rounded-xl border border-border-subtle p-3 text-xs"
                    >
                      <p className="font-semibold text-text-primary">
                        {isFr ? o.titleFr : o.titleEn}
                      </p>
                      <p className="mt-1 text-text-secondary">
                        {isFr ? o.detailFr : o.detailEn}
                      </p>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>
        )}

        {/* Tab 4: Contacts & Bounce Fix */}
        {activeTab === "CONTACTS" && (
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
            <h3 className="text-sm font-bold text-text-primary">
              {isFr ? "Coordonnées & délivrabilité" : "Contact & deliverability"}
            </h3>
            {client.emailBounced && (
              <div className="mt-3 rounded-xl bg-status-overdue-bg p-3 text-xs font-semibold text-status-overdue">
                {isFr
                  ? "L'adresse email actuelle a rebondi : mettez-la à jour ci-dessous pour réactiver Recover."
                  : "Current email bounced: update it below to clear the bounce flag."}
              </div>
            )}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Email principal" : "Primary email"}
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newEmail.includes("@")) {
                    toast.error("Email invalide");
                    return;
                  }
                  updateClient(client.id, {
                    emailPrimary: newEmail.trim(),
                    remindersEnabled: true,
                  });
                  toast.success(
                    isFr
                      ? "Email mis à jour et bounce levé."
                      : "Email updated and bounce cleared."
                  );
                }}
                className="rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white"
              >
                {isFr ? "Enregistrer l'email" : "Update email"}
              </button>
            </div>
          </section>
        )}

        {/* Tab 5: Internal Notes & Timeline */}
        {activeTab === "NOTES" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-status-dispute/25 bg-status-dispute-bg/40 p-6">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-status-dispute">
                <Lock className="h-4 w-4" />
                <span>
                  {isFr
                    ? "Notes internes client (privées)"
                    : "Internal client notes (private)"}
                </span>
              </h3>
              <textarea
                rows={4}
                value={internalNotesDraft}
                onChange={(e) => setInternalNotesDraft(e.target.value)}
                className="mt-3 w-full rounded-xl border border-status-dispute/20 bg-surface-card p-3 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  updateClient(client.id, {
                    internalNotes: internalNotesDraft,
                  });
                  toast.success(
                    isFr ? "Notes internes sauvegardées." : "Internal notes saved."
                  );
                }}
                className="mt-3 rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white"
              >
                {isFr ? "Sauvegarder" : "Save notes"}
              </button>
            </section>

            <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-sm font-bold text-text-primary">
                {isFr ? "Journal d'interactions" : "Interaction timeline"}
              </h3>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={
                    isFr ? "Ajouter un mémo d'appel..." : "Log a call note..."
                  }
                  className="flex-1 rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    addClientInteraction({
                      clientId: client.id,
                      kind: "NOTE",
                      summary: noteInput.trim(),
                    });
                    setNoteInput("");
                    toast.success(isFr ? "Note ajoutée." : "Note added.");
                  }}
                  className="rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white"
                >
                  {isFr ? "Ajouter" : "Add"}
                </button>
              </div>
              <ul className="mt-4 space-y-2">
                {clientInteractions.map((i) => (
                  <li
                    key={i.id}
                    className="rounded-xl bg-surface-frame p-3 text-xs"
                  >
                    <p className="font-semibold text-text-primary">{i.summary}</p>
                    <p className="mt-0.5 font-mono text-text-secondary">
                      {i.kind} · {i.createdAt.slice(0, 10)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
