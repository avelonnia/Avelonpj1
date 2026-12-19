"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { evaluateCompliance } from "@/lib/billing/compliance";
import { addDaysIso } from "@/lib/billing/dates";
import {
  computeDocumentTotals,
  formatMoney,
  type LineItemType,
  type OperationNature,
  type TaxRegime,
} from "@/lib/billing/money";
import type { DocumentType } from "@/lib/billing/transitions";
import { buildDocumentViewModel } from "@/lib/billing/view-model";
import { DEMO_TODAY_ISO, type DemoDocument } from "@/lib/mocks/demo-data";
import { LivePreview } from "./LivePreview";
import { ClientQuickDrawer } from "./ClientQuickDrawer";

interface EditorLineState {
  id: string;
  catalogItemId: string | null;
  lineType: LineItemType;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  taxRatePercent: number;
}

export function SplitDocumentEditor({
  docType,
  initialDocument,
}: {
  docType: DocumentType;
  initialDocument?: DemoDocument;
}) {
  const router = useRouter();
  const { locale } = useApp();
  const {
    organization,
    clients,
    catalogItems,
    saveDraftDocument,
    issueDocument,
  } = useDemoStore();
  const isFr = locale === "fr";

  const defaultClient = clients[0];
  const [clientId, setClientId] = useState(
    initialDocument?.clientId ?? defaultClient?.id ?? ""
  );
  const selectedClient =
    clients.find((c) => c.id === clientId) ?? defaultClient;

  const [issueDate, setIssueDate] = useState(
    initialDocument?.issueDate ?? DEMO_TODAY_ISO
  );
  const [serviceOrDeliveryDate, setServiceOrDeliveryDate] = useState(
    initialDocument?.serviceOrDeliveryDate ?? DEMO_TODAY_ISO
  );
  const [dueDate, setDueDate] = useState(
    initialDocument?.dueDate ??
      addDaysIso(DEMO_TODAY_ISO, selectedClient?.paymentTermsDays ?? 30)
  );
  const [quoteValidUntil, setQuoteValidUntil] = useState(
    initialDocument?.quoteValidUntil ?? addDaysIso(DEMO_TODAY_ISO, 30)
  );
  const [taxRegime, setTaxRegime] = useState<TaxRegime>(
    initialDocument?.taxRegime ??
      selectedClient?.defaultTaxRegime ??
      organization.taxRegimeDefault
  );
  const [vatOnDebits, setVatOnDebits] = useState(
    initialDocument?.vatOnDebits ?? organization.vatOnDebits
  );
  const [currency, setCurrency] = useState(
    initialDocument?.currency ?? selectedClient?.currency ?? "EUR"
  );
  const [fxRate, setFxRate] = useState(
    initialDocument ? initialDocument.fxRateMicro / 1_000_000 : 1
  );
  const [poNumber, setPoNumber] = useState(initialDocument?.poNumber ?? "");
  const [hasDistinctShipping, setHasDistinctShipping] = useState(
    initialDocument?.hasDistinctShippingAddress ?? false
  );
  const [shippingLine1, setShippingLine1] = useState(
    initialDocument?.shippingAddress?.line1 ?? ""
  );
  const [shippingPostal, setShippingPostal] = useState(
    initialDocument?.shippingAddress?.postalCode ?? ""
  );
  const [shippingCity, setShippingCity] = useState(
    initialDocument?.shippingAddress?.city ?? ""
  );
  const [publicNotes, setPublicNotes] = useState(
    initialDocument?.publicNotes ?? ""
  );
  const [internalNotes, setInternalNotes] = useState(
    initialDocument?.internalNotes ?? ""
  );
  const [natureOverride, setNatureOverride] = useState<OperationNature | null>(
    initialDocument?.operationNature ?? null
  );

  const [lines, setLines] = useState<EditorLineState[]>(() => {
    if (initialDocument && initialDocument.lines.length > 0) {
      return initialDocument.lines.map((l) => ({
        id: l.id,
        catalogItemId: l.catalogItemId,
        lineType: l.lineType,
        description: l.description,
        quantity: l.quantityMilli / 1000,
        unit: l.unit,
        unitPrice: l.unitPriceCents / 100,
        discountPercent: l.discountBps / 100,
        taxRatePercent: l.taxRateBps / 100,
      }));
    }
    return [
      {
        id: "line-1",
        catalogItemId: null,
        lineType: "SERVICES",
        description: isFr
          ? "Prestation de conseil & architecture"
          : "Advisory & product architecture",
        quantity: 1,
        unit: isFr ? "forfait" : "package",
        unitPrice: 1500,
        discountPercent: 0,
        taxRatePercent: selectedClient?.countryCode === "FR" ? 20 : 0,
      },
    ];
  });

  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [clientDrawerOpen, setClientDrawerOpen] = useState(false);
  const [confirmIssueOpen, setConfirmIssueOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleClientChange = (nextClientId: string) => {
    setClientId(nextClientId);
    const nextClient = clients.find((c) => c.id === nextClientId);
    if (nextClient) {
      setCurrency(nextClient.currency);
      setFxRate(nextClient.currency === "USD" ? 0.925 : 1);
      setTaxRegime(nextClient.defaultTaxRegime ?? organization.taxRegimeDefault);
      setDueDate(addDaysIso(issueDate, nextClient.paymentTermsDays));
    }
  };

  const normalizedLines = useMemo(
    () =>
      lines.map((l) => ({
        id: l.id,
        catalogItemId: l.catalogItemId,
        lineType: l.lineType,
        description: l.description,
        quantityMilli: Math.max(1, Math.round(l.quantity * 1000)),
        unit: l.unit || "unit",
        unitPriceCents: Math.max(0, Math.round(l.unitPrice * 100)),
        discountBps: Math.min(
          10000,
          Math.max(0, Math.round(l.discountPercent * 100))
        ),
        taxRateBps: Math.min(
          10000,
          Math.max(0, Math.round(l.taxRatePercent * 100))
        ),
      })),
    [lines]
  );

  const fxRateMicro = Math.max(1, Math.round(fxRate * 1_000_000));
  const totals = useMemo(
    () => computeDocumentTotals(normalizedLines, taxRegime, fxRateMicro),
    [normalizedLines, taxRegime, fxRateMicro]
  );
  const effectiveNature = natureOverride ?? totals.operationNature;

  const compliance = useMemo(
    () =>
      evaluateCompliance({
        org: {
          countryCode: organization.countryCode,
          siren: organization.siren,
          siret: organization.siret,
          vatNumber: organization.vatNumber,
          ein: organization.ein,
          legalForm: organization.legalForm,
          shareCapitalCents: organization.shareCapitalCents,
          latePenaltyRateBps: organization.latePenaltyRateBps,
          recoveryIndemnityEnabled: organization.recoveryIndemnityEnabled,
          earlyPaymentDiscountNote: organization.earlyPaymentDiscountNote,
        },
        client: {
          countryCode: selectedClient?.countryCode ?? "FR",
          clientType: selectedClient?.clientType ?? "B2B",
          siren: selectedClient?.siren,
          vatNumber: selectedClient?.vatNumber,
          taxId: selectedClient?.taxId,
          paymentTermsDays: selectedClient?.paymentTermsDays ?? 30,
        },
        document: {
          docType,
          operationNature: effectiveNature,
          taxRegime,
          vatOnDebits,
          locale: selectedClient?.locale ?? locale,
          lineCount: normalizedLines.length,
          hasDistinctShippingAddress: hasDistinctShipping,
          shippingAddressLine1: shippingLine1,
          poNumber,
        },
      }),
    [
      organization,
      selectedClient,
      docType,
      effectiveNature,
      taxRegime,
      vatOnDebits,
      locale,
      normalizedLines.length,
      hasDistinctShipping,
      shippingLine1,
      poNumber,
    ]
  );

  const paymentInstructions = useMemo(() => {
    if ((selectedClient?.countryCode ?? organization.countryCode) === "US") {
      return `ACH Routing ${organization.achRouting} · Account ${organization.achAccount} · ${organization.paymentLinkUrl}`;
    }
    return `IBAN ${organization.iban} · BIC ${organization.bic}`;
  }, [organization, selectedClient]);

  const viewModel = useMemo(
    () =>
      buildDocumentViewModel({
        id: initialDocument?.id ?? "preview",
        docType,
        docNumber: initialDocument?.docNumber ?? null,
        status: initialDocument?.status ?? "DRAFT",
        locale: selectedClient?.locale ?? locale,
        marketScope: selectedClient?.countryCode ?? organization.countryCode,
        operationNature: effectiveNature,
        taxRegime,
        vatOnDebits,
        issueDate,
        dueDate: docType === "QUOTE" ? null : dueDate,
        quoteValidUntil: docType === "QUOTE" ? quoteValidUntil : null,
        serviceOrDeliveryDate,
        poNumber,
        currency,
        fxRateMicro,
        reportingCurrency: organization.reportingCurrency,
        amountPaidCents: initialDocument?.amountPaidCents ?? 0,
        publicNotes,
        hasDistinctShippingAddress: hasDistinctShipping,
        shippingAddress: hasDistinctShipping
          ? {
              line1: shippingLine1,
              postalCode: shippingPostal,
              city: shippingCity,
              country: selectedClient?.billingAddress.country ?? "France",
            }
          : null,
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
          legalName: selectedClient?.legalName ?? "Client",
          displayName: selectedClient?.displayName ?? "Client",
          contactName: selectedClient?.contactName,
          emailPrimary: selectedClient?.emailPrimary ?? "",
          countryCode: selectedClient?.countryCode ?? "FR",
          clientType: selectedClient?.clientType ?? "B2B",
          siren: selectedClient?.siren,
          vatNumber: selectedClient?.vatNumber,
          taxId: selectedClient?.taxId,
          billingAddress: selectedClient?.billingAddress ?? {
            line1: "",
            postalCode: "",
            city: "",
            country: "France",
          },
          paymentTermsDays: selectedClient?.paymentTermsDays ?? 30,
        },
        lines: normalizedLines,
      }),
    [
      initialDocument,
      docType,
      selectedClient,
      locale,
      organization,
      effectiveNature,
      taxRegime,
      vatOnDebits,
      issueDate,
      dueDate,
      quoteValidUntil,
      serviceOrDeliveryDate,
      poNumber,
      currency,
      fxRateMicro,
      publicNotes,
      hasDistinctShipping,
      shippingLine1,
      shippingPostal,
      shippingCity,
      paymentInstructions,
      normalizedLines,
    ]
  );

  const validateBeforeSave = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!clientId) {
      nextErrors.clientId = isFr ? "Client obligatoire" : "Client is required";
    }
    if (lines.length === 0) {
      nextErrors.lines = isFr
        ? "Ajoutez au moins une ligne"
        : "Add at least one line item";
    }
    lines.forEach((l, idx) => {
      if (!l.description.trim()) {
        nextErrors[`line_${idx}_desc`] = isFr
          ? "Désignation requise"
          : "Description required";
      }
      if (l.quantity <= 0) {
        nextErrors[`line_${idx}_qty`] = "> 0";
      }
    });
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const persistDraft = () => {
    if (!validateBeforeSave()) {
      toast.error(
        isFr
          ? "Corrigez les champs en rouge avant d'enregistrer."
          : "Please fix highlighted fields before saving."
      );
      return null;
    }
    const saved = saveDraftDocument({
      id: initialDocument?.id,
      docType,
      clientId,
      issueDate,
      dueDate: docType === "QUOTE" ? null : dueDate,
      quoteValidUntil: docType === "QUOTE" ? quoteValidUntil : null,
      serviceOrDeliveryDate,
      operationNature: effectiveNature,
      taxRegime,
      vatOnDebits,
      currency,
      fxRateMicro,
      poNumber,
      hasDistinctShippingAddress: hasDistinctShipping,
      shippingAddress: hasDistinctShipping
        ? {
            line1: shippingLine1,
            postalCode: shippingPostal,
            city: shippingCity,
            country: selectedClient?.billingAddress.country ?? "France",
          }
        : null,
      publicNotes,
      internalNotes,
      lines: normalizedLines,
    });
    return saved;
  };

  const handleSaveDraft = () => {
    const saved = persistDraft();
    if (!saved) return;
    toast.success(
      isFr
        ? "Brouillon enregistré (sans numéro définitif)."
        : "Draft saved (unnumbered)."
    );
    router.push(
      docType === "QUOTE" ? `/quotes/${saved.id}` : `/invoices/${saved.id}`
    );
  };

  const handleFinalizeAndIssue = () => {
    const saved = persistDraft();
    if (!saved) return;
    const issued = issueDocument(saved.id, saved);
    setConfirmIssueOpen(false);
    if (issued) {
      toast.success(
        isFr
          ? `Document ${issued.docNumber} finalisé et verrouillé.`
          : `Document ${issued.docNumber} finalized and locked.`
      );
      router.push(
        docType === "QUOTE" ? `/quotes/${issued.id}` : `/invoices/${issued.id}`
      );
    }
  };

  const addEmptyLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        catalogItemId: null,
        lineType: "SERVICES",
        description: "",
        quantity: 1,
        unit: isFr ? "unité" : "unit",
        unitPrice: 0,
        discountPercent: 0,
        taxRatePercent:
          taxRegime === "EXEMPT_293B" || taxRegime === "REVERSE_CHARGE"
            ? 0
            : 20,
      },
    ]);
  };

  const addFromCatalog = (catalogId: string) => {
    const item = catalogItems.find((c) => c.id === catalogId);
    if (!item) return;
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        catalogItemId: item.id,
        lineType: item.itemType,
        description: item.name,
        quantity: 1,
        unit: item.unit,
        unitPrice: item.unitPriceCents / 100,
        discountPercent: 0,
        taxRatePercent: item.defaultTaxRateBps / 100,
      },
    ]);
  };

  const moveLine = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= lines.length) return;
    setLines((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Mobile Edit / Preview Tabs */}
      <div className="inline-flex w-full rounded-xl border border-border-subtle bg-surface-card p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
            mobileTab === "edit"
              ? "bg-avelonn-ink text-white"
              : "text-text-secondary"
          }`}
        >
          {isFr ? "Éditer" : "Edit"}
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
            mobileTab === "preview"
              ? "bg-avelonn-ink text-white"
              : "text-text-secondary"
          }`}
        >
          {isFr ? "Aperçu PDF" : "Live Preview"}
        </button>
      </div>

      {/* Live Compliance Checker Banner */}
      <div
        className={`rounded-2xl border p-4 ${
          compliance.isValidForIssue
            ? "border-status-paid/30 bg-status-paid-bg"
            : "border-status-overdue/30 bg-status-overdue-bg"
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {compliance.isValidForIssue ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-status-paid" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-status-overdue" />
            )}
            <span
              className={`text-sm font-semibold ${
                compliance.isValidForIssue
                  ? "text-status-paid"
                  : "text-status-overdue"
              }`}
            >
              {compliance.isValidForIssue
                ? isFr
                  ? "Contrôleur de conformité : toutes les mentions obligatoires sont prêtes."
                  : "Compliance checker: all mandatory fields are ready for issuance."
                : isFr
                  ? `Contrôleur de conformité : ${compliance.blocking.length} point(s) bloquant(s) avant émission.`
                  : `Compliance checker: ${compliance.blocking.length} blocking issue(s) before issuance.`}
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-text-secondary">
            {selectedClient?.countryCode ?? "FR"} · {taxRegime}
          </span>
        </div>

        {(compliance.blocking.length > 0 || compliance.warnings.length > 0) && (
          <ul className="mt-2 space-y-1 pl-6 text-xs">
            {compliance.blocking.map((b) => (
              <li key={b.code} className="list-disc text-status-overdue">
                {isFr ? b.messageFr : b.messageEn}
              </li>
            ))}
            {compliance.warnings.map((w) => (
              <li key={w.code} className="list-disc text-status-warn">
                {isFr ? w.messageFr : w.messageEn}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 55% / 45% Split Screen */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 55% (~7 cols) Form */}
        <div
          className={`space-y-5 lg:col-span-7 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Client + Metadata */}
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-text-primary">
                {isFr ? "Client & paramètres fiscaux" : "Client & tax settings"}
              </h2>
              <button
                type="button"
                onClick={() => setClientDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3 py-1.5 text-xs font-semibold text-avelonn-violet-deep hover:bg-avelonn-violet-soft/50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{isFr ? "+ Nouveau client" : "+ New client"}</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Client *" : "Client *"}
                </label>
                <select
                  value={clientId}
                  onChange={(e) => handleClientChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName} ({c.countryCode} · {c.currency})
                    </option>
                  ))}
                </select>
                {fieldErrors.clientId && (
                  <p className="mt-1 text-xs text-status-overdue">
                    {fieldErrors.clientId}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Date d'émission (DATE)" : "Issue date"}
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                />
              </div>

              {docType === "QUOTE" ? (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    {isFr ? "Valable jusqu'au" : "Valid until"}
                  </label>
                  <input
                    type="date"
                    value={quoteValidUntil}
                    onChange={(e) => setQuoteValidUntil(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    {isFr ? "Date d'échéance" : "Due date"}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr
                    ? "Date prestation / livraison"
                    : "Service / delivery date"}
                </label>
                <input
                  type="date"
                  value={serviceOrDeliveryDate}
                  onChange={(e) => setServiceOrDeliveryDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Nature de l'opération" : "Operation nature"}
                </label>
                <select
                  value={effectiveNature}
                  onChange={(e) =>
                    setNatureOverride(e.target.value as OperationNature)
                  }
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
                >
                  <option value="SERVICES">Services</option>
                  <option value="GOODS">{isFr ? "Biens" : "Goods"}</option>
                  <option value="MIXED">{isFr ? "Mixte" : "Mixed"}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Régime fiscal" : "Tax regime"}
                </label>
                <select
                  value={taxRegime}
                  onChange={(e) => setTaxRegime(e.target.value as TaxRegime)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
                >
                  <option value="STANDARD">TVA / Standard</option>
                  <option value="EXEMPT_293B">
                    Franchise art. 293 B CGI (FR)
                  </option>
                  <option value="REVERSE_CHARGE">
                    Auto-liquidation / Reverse Charge (UE)
                  </option>
                  <option value="EXPORT">Export hors UE</option>
                  <option value="US_SALES_TAX">US Sales Tax</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  PO Number
                </label>
                <input
                  type="text"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  placeholder="PO-2026-001"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Devise" : "Currency"}
                </label>
                <select
                  value={currency}
                  onChange={(e) => {
                    const c = e.target.value;
                    setCurrency(c);
                    setFxRate(c === "USD" ? 0.925 : c === "GBP" ? 1.18 : 1);
                  }}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                >
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              {currency !== organization.reportingCurrency && (
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    {isFr
                      ? `Taux FX (1 ${currency} → ${organization.reportingCurrency})`
                      : `FX Rate (1 ${currency} → ${organization.reportingCurrency})`}
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={fxRate}
                    onChange={(e) => setFxRate(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
                  />
                </div>
              )}
            </div>

            {/* FR vat_on_debits & distinct shipping toggles */}
            <div className="mt-4 flex flex-wrap gap-4 border-t border-border-subtle pt-4">
              {organization.countryCode === "FR" && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-text-primary">
                  <input
                    type="checkbox"
                    checked={vatOnDebits}
                    onChange={(e) => setVatOnDebits(e.target.checked)}
                    className="h-4 w-4 rounded accent-avelonn-violet"
                  />
                  <span>
                    {isFr
                      ? "Option TVA d'après les débits"
                      : "VAT on debits option"}
                  </span>
                </label>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-medium text-text-primary">
                <input
                  type="checkbox"
                  checked={hasDistinctShipping}
                  onChange={(e) => setHasDistinctShipping(e.target.checked)}
                  className="h-4 w-4 rounded accent-avelonn-violet"
                />
                <span>
                  {isFr
                    ? "Adresse de livraison distincte"
                    : "Distinct shipping address"}
                </span>
              </label>
            </div>

            {hasDistinctShipping && (
              <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-surface-frame p-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={shippingLine1}
                  onChange={(e) => setShippingLine1(e.target.value)}
                  placeholder={isFr ? "Rue / Entrepôt *" : "Street address *"}
                  className="rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-sm sm:col-span-3"
                />
                <input
                  type="text"
                  value={shippingPostal}
                  onChange={(e) => setShippingPostal(e.target.value)}
                  placeholder={isFr ? "Code postal" : "ZIP"}
                  className="rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder={isFr ? "Ville" : "City"}
                  className="rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-sm sm:col-span-2"
                />
              </div>
            )}
          </section>

          {/* Line Items */}
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-bold text-text-primary">
                {isFr ? "Lignes de facturation" : "Line items"}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      addFromCatalog(e.target.value);
                      e.target.value = "";
                    }
                  }}
                  className="rounded-xl border border-border-subtle bg-surface-frame px-3 py-1.5 text-xs font-semibold text-text-primary"
                >
                  <option value="" disabled>
                    {isFr ? "+ Ajouter du catalogue…" : "+ Add from catalog…"}
                  </option>
                  {catalogItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({formatMoney(item.unitPriceCents, item.currency, locale)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addEmptyLine}
                  className="inline-flex items-center gap-1 rounded-xl bg-avelonn-violet-soft px-3 py-1.5 text-xs font-semibold text-avelonn-violet-deep hover:bg-avelonn-violet/15"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isFr ? "Ligne libre" : "Blank line"}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {lines.map((line, idx) => (
                <div
                  key={line.id}
                  className="rounded-xl border border-border-subtle bg-surface-frame/50 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-text-secondary">
                        #{idx + 1}
                      </span>
                      <select
                        value={line.lineType}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? {
                                    ...l,
                                    lineType: e.target.value as LineItemType,
                                  }
                                : l
                            )
                          )
                        }
                        className="rounded-lg border border-border-subtle bg-surface-card px-2 py-1 text-xs font-semibold"
                      >
                        <option value="SERVICES">Services</option>
                        <option value="GOODS">{isFr ? "Biens" : "Goods"}</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveLine(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-lg p-1 text-text-secondary hover:bg-surface-card disabled:opacity-40"
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLine(idx, 1)}
                        disabled={idx === lines.length - 1}
                        className="rounded-lg p-1 text-text-secondary hover:bg-surface-card disabled:opacity-40"
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        disabled={lines.length === 1}
                        className="rounded-lg p-1 text-status-overdue hover:bg-status-overdue-bg disabled:opacity-40"
                        aria-label="Remove line"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <input
                      type="text"
                      value={line.description}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, description: e.target.value } : l
                          )
                        )
                      }
                      placeholder={
                        isFr
                          ? "Description détaillée du produit ou service *"
                          : "Detailed product or service description *"
                      }
                      className="w-full rounded-xl border border-border-subtle bg-surface-card px-3 py-2 text-sm text-text-primary"
                    />
                    {fieldErrors[`line_${idx}_desc`] && (
                      <p className="mt-1 text-xs text-status-overdue">
                        {fieldErrors[`line_${idx}_desc`]}
                      </p>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <div>
                      <label className="block text-xs text-text-secondary">
                        {isFr ? "Qté" : "Qty"}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.01"
                        value={line.quantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? { ...l, quantity: Number(e.target.value) }
                                : l
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-secondary">
                        {isFr ? "Unité" : "Unit"}
                      </label>
                      <input
                        type="text"
                        value={line.unit}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, unit: e.target.value } : l
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-secondary">
                        {isFr ? "PU HT" : "Price"}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={line.unitPrice}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? { ...l, unitPrice: Number(e.target.value) }
                                : l
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-secondary">
                        {isFr ? "Remise %" : "Disc %"}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={line.discountPercent}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? {
                                    ...l,
                                    discountPercent: Number(e.target.value),
                                  }
                                : l
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-secondary">
                        {isFr ? "Taxe %" : "Tax %"}
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="100"
                        value={line.taxRatePercent}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? {
                                    ...l,
                                    taxRatePercent: Number(e.target.value),
                                  }
                                : l
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-card px-2.5 py-1.5 font-mono text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Distinct Public vs Internal Notes */}
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-text-primary">
                  {isFr
                    ? "Notes publiques (visibles sur le PDF)"
                    : "Public notes (shown on PDF)"}
                </label>
                <textarea
                  rows={3}
                  value={publicNotes}
                  onChange={(e) => setPublicNotes(e.target.value)}
                  placeholder={
                    isFr
                      ? "Conditions de livraison, référence contrat..."
                      : "Delivery notes, contract reference..."
                  }
                  className="mt-1.5 w-full rounded-xl border border-border-subtle bg-surface-frame p-3 text-sm text-text-primary"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-status-dispute">
                  <Lock className="h-3.5 w-3.5" />
                  <span>
                    {isFr
                      ? "Notes internes (privées, jamais sur le PDF)"
                      : "Internal notes (private, never on PDF)"}
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder={
                    isFr
                      ? "Contexte équipe, consignes recouvrement..."
                      : "Internal context, collection notes..."
                  }
                  className="mt-1.5 w-full rounded-xl border border-status-dispute/25 bg-status-dispute-bg/40 p-3 text-sm text-text-primary"
                />
              </div>
            </div>

            {/* 2 Explicit Action Buttons */}
            <div className="mt-5 flex flex-col gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="font-mono text-sm font-bold text-text-primary tabular-nums">
                {isFr ? "Total TTC :" : "Total:"}{" "}
                {formatMoney(totals.totalCents, currency, locale)}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="rounded-xl border border-border-subtle bg-surface-card px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:bg-surface-hover"
                >
                  {isFr ? "Sauvegarder en brouillon" : "Save as draft"}
                </button>
                <button
                  type="button"
                  disabled={!compliance.isValidForIssue}
                  onClick={() => setConfirmIssueOpen(true)}
                  className="rounded-xl bg-avelonn-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isFr ? "Finaliser & envoyer" : "Finalize & issue"}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right 45% (~5 cols) Live Preview */}
        <div
          className={`lg:col-span-5 ${
            mobileTab === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="sticky top-20">
            <LivePreview vm={viewModel} />
          </div>
        </div>
      </div>

      {/* Inline Client Quick Drawer */}
      <ClientQuickDrawer
        open={clientDrawerOpen}
        onClose={() => setClientDrawerOpen(false)}
        onCreated={(newClientId) => handleClientChange(newClientId)}
      />

      {/* Finalize & Issue Immutability Confirmation Modal */}
      {confirmIssueOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-avelonn-ink/50 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-text-primary">
                {isFr
                  ? "Confirmer l'émission définitive"
                  : "Confirm permanent issuance"}
              </h3>
            </div>
            <p className="mt-3 text-sm text-text-secondary">
              {isFr
                ? "Un numéro séquentiel continu va être attribué. Conformément à l'immuabilité comptable, les montants, lignes et mentions légales ne pourront plus être modifiés (correction par avoir uniquement)."
                : "A continuous sequential number will be assigned. Once issued, monetary fields, lines, and legal snapshots are locked and can only be corrected via a credit note."}
            </p>
            <div className="mt-4 rounded-xl bg-surface-frame p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-text-secondary">Client</span>
                <span className="font-semibold text-text-primary">
                  {selectedClient?.displayName}
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-text-secondary">
                  {isFr ? "Montant TTC" : "Total"}
                </span>
                <span className="font-mono font-bold text-text-primary tabular-nums">
                  {formatMoney(totals.totalCents, currency, locale)}
                </span>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmIssueOpen(false)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-hover"
              >
                {isFr ? "Revenir" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleFinalizeAndIssue}
                className="rounded-xl bg-avelonn-violet px-4 py-2 text-sm font-semibold text-white hover:bg-avelonn-violet-deep"
              >
                {isFr ? "Émettre maintenant" : "Issue document"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
