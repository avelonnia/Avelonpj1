"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FilePlus2,
  Lock,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { buildDocumentViewModel } from "@/lib/billing/view-model";
import { DEMO_TODAY_ISO } from "@/lib/mocks/demo-data";
import { paymentFormSchema } from "@/lib/schemas";
import { DocumentTripleBadge } from "./DocumentTripleBadge";
import { LivePreview } from "./LivePreview";
import { SplitDocumentEditor } from "./SplitDocumentEditor";

export function DocumentDetailView({ documentId }: { documentId: string }) {
  const router = useRouter();
  const { locale } = useApp();
  const {
    organization,
    clients,
    documents,
    payments,
    reminderLogs,
    issueDocument,
    recordPayment,
    convertQuoteToInvoice,
    createCreditNote,
    markDocumentDisputed,
    toggleDocumentRemindersPaused,
    sendManualReminder,
  } = useDemoStore();
  const isFr = locale === "fr";

  const doc = documents.find((d) => d.id === documentId);
  const client = doc ? clients.find((c) => c.id === doc.clientId) : undefined;

  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);

  const [payAmount, setPayAmount] = useState(() =>
    doc ? (doc.balanceDueCents / 100).toFixed(2) : "0"
  );
  const [payDate, setPayDate] = useState(DEMO_TODAY_ISO);
  const [payMethod, setPayMethod] = useState<
    "SEPA" | "BANK_TRANSFER" | "ACH" | "WIRE" | "STRIPE" | "CARD"
  >("SEPA");
  const [payReference, setPayReference] = useState("");
  const [payErrors, setPayErrors] = useState<Record<string, string>>({});

  const [creditReason, setCreditReason] = useState("");
  const [disputeReason, setDisputeReason] = useState("");

  const viewModel = useMemo(() => {
    if (!doc || !client) return null;
    const paymentInstructions =
      client.countryCode === "US"
        ? `ACH Routing ${organization.achRouting} · Account ${organization.achAccount} · ${organization.paymentLinkUrl}`
        : `IBAN ${organization.iban} · BIC ${organization.bic}`;

    return buildDocumentViewModel({
      id: doc.id,
      docType: doc.docType,
      docNumber: doc.docNumber,
      status: doc.status,
      locale: doc.locale,
      marketScope: doc.marketScope,
      operationNature: doc.operationNature,
      taxRegime: doc.taxRegime,
      vatOnDebits: doc.vatOnDebits,
      issueDate: doc.issueDate,
      dueDate: doc.dueDate,
      quoteValidUntil: doc.quoteValidUntil,
      serviceOrDeliveryDate: doc.serviceOrDeliveryDate,
      poNumber: doc.poNumber,
      currency: doc.currency,
      fxRateMicro: doc.fxRateMicro,
      reportingCurrency: organization.reportingCurrency,
      amountPaidCents: doc.amountPaidCents,
      publicNotes: doc.publicNotes,
      hasDistinctShippingAddress: doc.hasDistinctShippingAddress,
      shippingAddress: doc.shippingAddress,
      paymentInstructions,
      seller: {
        legalName: organization.legalName,
        tradeName: organization.tradeName,
        countryCode: organization.countryCode,
        legalForm: organization.legalForm,
        shareCapitalCents: organization.shareCapitalCents,
        rcsCity: organization.rcsCity,
        siren: organization.siren,
        siret: organization.siret,
        vatNumber: organization.vatNumber,
        ein: organization.ein,
        address: organization.billingAddress,
        replyToEmail: organization.replyToEmail,
        latePenaltyRateBps: organization.latePenaltyRateBps,
        recoveryIndemnityEnabled: organization.recoveryIndemnityEnabled,
        earlyPaymentDiscountNote: organization.earlyPaymentDiscountNote,
      },
      buyer: {
        legalName: client.legalName,
        displayName: client.displayName,
        contactName: client.contactName,
        emailPrimary: client.emailPrimary,
        countryCode: client.countryCode,
        clientType: client.clientType,
        siren: client.siren,
        vatNumber: client.vatNumber,
        taxId: client.taxId,
        billingAddress: client.billingAddress,
        paymentTermsDays: client.paymentTermsDays,
      },
      lines: doc.lines,
    });
  }, [doc, client, organization]);

  if (!doc || !client || !viewModel) {
    return (
      <div className="rounded-2xl border border-border-subtle bg-surface-card p-8 text-center">
        <p className="text-sm font-semibold text-text-primary">
          {isFr ? "Document introuvable." : "Document not found."}
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isFr ? "Retour" : "Back"}</span>
        </Link>
      </div>
    );
  }

  if (isEditingDraft && !doc.lockedAt) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setIsEditingDraft(false)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isFr ? "Retour au détail" : "Back to detail"}</span>
        </button>
        <SplitDocumentEditor docType={doc.docType} initialDocument={doc} />
      </div>
    );
  }

  const docPayments = payments.filter((p) => p.documentId === doc.id);
  const docReminders = reminderLogs.filter((r) => r.documentId === doc.id);
  const listHref = doc.docType === "QUOTE" ? "/quotes" : "/invoices";

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = paymentFormSchema.safeParse({
      amount: payAmount,
      paymentDate: payDate,
      method: payMethod,
      reference: payReference,
      note: "",
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path.join(".");
        if (!next[k]) next[k] = issue.message;
      }
      setPayErrors(next);
      return;
    }
    const cents = Math.round(parsed.data.amount * 100);
    if (cents > doc.balanceDueCents) {
      setPayErrors({
        amount: isFr
          ? "Le montant dépasse le solde restant dû."
          : "Amount exceeds remaining balance due.",
      });
      return;
    }
    recordPayment(doc.id, {
      amountCents: cents,
      paymentDate: parsed.data.paymentDate,
      method: parsed.data.method,
      reference: parsed.data.reference,
      note: parsed.data.note,
    });
    setPayErrors({});
    setPaymentModalOpen(false);
    toast.success(isFr ? "Paiement enregistré." : "Payment recorded.");
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={listHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{doc.docType === "QUOTE" ? "Devis" : "Factures"}</span>
            </Link>
            <span className="text-text-secondary">/</span>
            <span className="font-mono text-sm font-bold text-text-primary">
              {doc.docNumber ??
                (isFr ? "Brouillon (non numéroté)" : "Draft (unnumbered)")}
            </span>
            {doc.lockedAt && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-frame px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                <Lock className="h-3 w-3" />
                <span>{isFr ? "Verrouillé" : "Locked"}</span>
              </span>
            )}
          </div>
          <DocumentTripleBadge
            docType={doc.docType}
            operationNature={doc.operationNature}
            status={doc.status}
            daysOverdue={doc.daysOverdue}
            balanceDueCents={doc.balanceDueCents}
            currency={doc.currency}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!doc.lockedAt && (
            <>
              <button
                type="button"
                onClick={() => setIsEditingDraft(true)}
                className="rounded-xl border border-border-subtle px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
              >
                {isFr ? "Modifier le brouillon" : "Edit draft"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const issued = issueDocument(doc.id);
                  if (issued) {
                    toast.success(
                      isFr
                        ? `Document ${issued.docNumber} émis.`
                        : `Document ${issued.docNumber} issued.`
                    );
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white hover:bg-avelonn-ink/90"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isFr ? "Finaliser & émettre" : "Finalize & issue"}</span>
              </button>
            </>
          )}

          {doc.lockedAt && doc.docType === "QUOTE" && doc.status !== "CONVERTED" && (
            <>
              <button
                type="button"
                onClick={() => {
                  const created = convertQuoteToInvoice(doc.id, false);
                  if (created) {
                    toast.success(
                      isFr
                        ? "Converti en facture brouillon."
                        : "Converted to draft invoice."
                    );
                    router.push(`/invoices/${created.id}`);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>
                  {isFr ? "Convertir en facture" : "Convert to invoice"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const created = convertQuoteToInvoice(doc.id, true, 3000);
                  if (created) {
                    toast.success(
                      isFr
                        ? "Acompte 30 % créé en brouillon."
                        : "30% deposit draft created."
                    );
                    router.push(`/invoices/${created.id}`);
                  }
                }}
                className="rounded-xl border border-border-subtle px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
              >
                {isFr ? "Acompte 30 %" : "30% Deposit"}
              </button>
            </>
          )}

          {doc.lockedAt &&
            (doc.docType === "INVOICE" || doc.docType === "DEPOSIT") &&
            doc.status !== "CREDITED" && (
              <>
                {doc.balanceDueCents > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPayAmount((doc.balanceDueCents / 100).toFixed(2));
                      setPaymentModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2 text-xs font-semibold text-white"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>
                      {isFr ? "Enregistrer un paiement" : "Record payment"}
                    </span>
                  </button>
                )}

                {doc.balanceDueCents > 0 && doc.status !== "DISPUTED" && (
                  <button
                    type="button"
                    onClick={() => {
                      const log = sendManualReminder(doc.id);
                      if (log?.status === "SKIPPED") {
                        toast.warning(log.skipReason ?? "Relance ignorée");
                      } else {
                        toast.success(
                          isFr ? "Relance envoyée." : "Reminder sent."
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{isFr ? "Relancer" : "Send reminder"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    toggleDocumentRemindersPaused(doc.id);
                    toast.info(
                      doc.remindersPaused
                        ? isFr
                          ? "Relances reprises pour ce document."
                          : "Reminders resumed."
                        : isFr
                          ? "Relances mises en pause."
                          : "Reminders paused."
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover"
                >
                  {doc.remindersPaused ? (
                    <>
                      <PlayCircle className="h-3.5 w-3.5" />
                      <span>{isFr ? "Reprendre relances" : "Resume"}</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span>{isFr ? "Pause relances" : "Pause"}</span>
                    </>
                  )}
                </button>

                {doc.status !== "DISPUTED" && (
                  <button
                    type="button"
                    onClick={() => setDisputeModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-status-dispute/30 bg-status-dispute-bg px-3 py-2 text-xs font-semibold text-status-dispute"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>{isFr ? "Litige" : "Dispute"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCreditModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isFr ? "Émettre un avoir" : "Issue credit note"}</span>
                </button>
              </>
            )}
        </div>
      </div>

      {/* Main 65 / 35 layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <LivePreview vm={viewModel} />
        </div>

        <aside className="space-y-5 lg:col-span-4">
          {/* Client Summary */}
          <div className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Client
            </h3>
            <Link
              href={`/clients/${client.id}`}
              className="mt-2 block text-base font-bold text-avelonn-violet-deep hover:underline"
            >
              {client.displayName}
            </Link>
            <p className="text-xs text-text-secondary">{client.emailPrimary}</p>
          </div>

          {/* Payments History */}
          {(doc.docType === "INVOICE" || doc.docType === "DEPOSIT") && (
            <div className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
              <h3 className="text-sm font-bold text-text-primary">
                {isFr ? "Paiements enregistrés" : "Recorded payments"}
              </h3>
              {docPayments.length === 0 ? (
                <p className="mt-2 text-xs text-text-secondary">
                  {isFr ? "Aucun paiement enregistré." : "No payments yet."}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {docPayments.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between rounded-xl bg-surface-frame p-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-text-primary">
                          {p.method}
                        </p>
                        <p className="text-text-secondary">
                          {formatIsoDate(p.paymentDate, locale)}
                          {p.reference ? ` · ${p.reference}` : ""}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-status-paid tabular-nums">
                        {formatMoney(p.amountCents, p.currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Internal Private Notes */}
          <div className="rounded-2xl border border-status-dispute/25 bg-status-dispute-bg/40 p-5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-status-dispute">
              <Lock className="h-3.5 w-3.5" />
              <span>
                {isFr
                  ? "Notes internes (privées)"
                  : "Internal notes (private)"}
              </span>
            </h3>
            <p className="mt-2 text-xs text-text-primary">
              {doc.internalNotes ||
                (isFr ? "Aucune note interne." : "No internal notes.")}
            </p>
          </div>

          {/* Recover Logs */}
          <div className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
            <h3 className="text-sm font-bold text-text-primary">
              {isFr ? "Journal Avelonn Recover" : "Avelonn Recover log"}
            </h3>
            {docReminders.length === 0 ? (
              <p className="mt-2 text-xs text-text-secondary">
                {isFr ? "Aucune relance enregistrée." : "No reminders logged."}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {docReminders.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-xl border border-border-subtle p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-text-primary">
                        {r.cycleKey}
                      </span>
                      <span className="rounded-full bg-surface-frame px-2 py-0.5 font-mono text-xs font-semibold text-text-secondary">
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1 text-text-secondary">
                      {r.subjectRendered}
                    </p>
                    {r.skipReason && (
                      <p className="mt-1 text-status-overdue">{r.skipReason}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Record Payment Modal */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-avelonn-ink/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleRecordPayment}
            className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-text-primary">
              {isFr ? "Enregistrer un paiement" : "Record payment"}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? `Montant (${doc.currency})` : `Amount (${doc.currency})`}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
                />
                {payErrors.amount && (
                  <p className="mt-1 text-xs text-status-overdue">
                    {payErrors.amount}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    {isFr ? "Date" : "Date"}
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    {isFr ? "Moyen" : "Method"}
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) =>
                      setPayMethod(e.target.value as typeof payMethod)
                    }
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
                  >
                    <option value="SEPA">SEPA</option>
                    <option value="BANK_TRANSFER">Virement</option>
                    <option value="ACH">ACH</option>
                    <option value="WIRE">Wire</option>
                    <option value="STRIPE">Stripe</option>
                    <option value="CARD">Carte</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Référence" : "Reference"}
                </label>
                <input
                  type="text"
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  placeholder="VIR-2026-12"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary"
              >
                {isFr ? "Annuler" : "Cancel"}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white"
              >
                {isFr ? "Valider" : "Save payment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-avelonn-ink/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-2xl">
            <h3 className="text-base font-bold text-text-primary">
              {isFr ? "Passer en litige" : "Mark as disputed"}
            </h3>
            <p className="mt-1 text-xs text-text-secondary">
              {isFr
                ? "Toutes les relances automatiques seront immédiatement suspendues."
                : "All automatic reminders will be paused immediately."}
            </p>
            <textarea
              rows={3}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder={isFr ? "Motif du litige..." : "Dispute reason..."}
              className="mt-3 w-full rounded-xl border border-border-subtle bg-surface-frame p-3 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeModalOpen(false)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary"
              >
                {isFr ? "Annuler" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  markDocumentDisputed(
                    doc.id,
                    disputeReason || "Litige client"
                  );
                  setDisputeModalOpen(false);
                  toast.warning(
                    isFr
                      ? "Document passé en litige (relances coupées)."
                      : "Marked as disputed (reminders paused)."
                  );
                }}
                className="rounded-xl bg-status-dispute px-4 py-2 text-sm font-semibold text-white"
              >
                {isFr ? "Confirmer litige" : "Confirm dispute"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Credit Note Modal */}
      {creditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-avelonn-ink/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-2xl">
            <h3 className="text-base font-bold text-text-primary">
              {isFr ? "Émettre un avoir intégral" : "Issue full credit note"}
            </h3>
            <p className="mt-1 text-xs text-text-secondary">
              {isFr
                ? "Un avoir numéroté AV-2026-XXXX sera créé et la facture d'origine passera en statut Avoirée."
                : "A numbered credit note AV-2026-XXXX will be created and this invoice will be marked Credited."}
            </p>
            <input
              type="text"
              value={creditReason}
              onChange={(e) => setCreditReason(e.target.value)}
              placeholder={
                isFr
                  ? "Motif (ex: erreur de tarification)"
                  : "Reason (e.g. billing adjustment)"
              }
              className="mt-3 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreditModalOpen(false)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary"
              >
                {isFr ? "Annuler" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const credit = createCreditNote(
                    doc.id,
                    creditReason || "Annulation commerciale"
                  );
                  setCreditModalOpen(false);
                  if (credit) {
                    toast.success(
                      isFr
                        ? `Avoir ${credit.docNumber} émis.`
                        : `Credit note ${credit.docNumber} issued.`
                    );
                    router.push(`/invoices/${credit.id}`);
                  }
                }}
                className="rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white"
              >
                {isFr ? "Émettre l'avoir" : "Issue credit note"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
