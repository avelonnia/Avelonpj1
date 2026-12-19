"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import type { ClientType, MarketCode } from "@/lib/billing/compliance";
import type { Locale } from "@/lib/billing/money";
import { clientFormSchema } from "@/lib/schemas";

interface ClientQuickDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (clientId: string) => void;
}

export function ClientQuickDrawer({
  open,
  onClose,
  onCreated,
}: ClientQuickDrawerProps) {
  const { locale } = useApp();
  const { createClient } = useDemoStore();
  const isFr = locale === "fr";

  const [clientType, setClientType] = useState<ClientType>("B2B");
  const [displayName, setDisplayName] = useState("");
  const [emailPrimary, setEmailPrimary] = useState("");
  const [countryCode, setCountryCode] = useState<MarketCode>("FR");
  const [siren, setSiren] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [line1, setLine1] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [paymentTermsDays, setPaymentTermsDays] = useState(30);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currency = countryCode === "US" ? "USD" : "EUR";
    const clientLocale: Locale = countryCode === "FR" ? "fr" : "en";
    const countryIso = countryCode === "EU" ? "DE" : countryCode;

    const parsed = clientFormSchema.safeParse({
      clientType,
      displayName,
      legalName: displayName,
      contactName: "",
      emailPrimary,
      emailCcRaw: "",
      phone: "",
      countryCode,
      countryIso,
      siren,
      vatNumber,
      taxId,
      currency,
      locale: clientLocale,
      paymentTermsDays,
      remindersEnabled: true,
      tagsRaw: countryCode,
      internalNotes: "",
      billingAddress: {
        line1,
        postalCode,
        city,
        country:
          countryCode === "FR"
            ? "France"
            : countryCode === "US"
              ? "United States"
              : "Germany",
      },
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    const created = createClient({
      clientType: parsed.data.clientType,
      displayName: parsed.data.displayName,
      legalName: parsed.data.legalName || parsed.data.displayName,
      contactName: parsed.data.contactName,
      emailPrimary: parsed.data.emailPrimary,
      emailCc: [],
      phone: "",
      countryCode: parsed.data.countryCode,
      countryIso: parsed.data.countryIso,
      billingAddress: parsed.data.billingAddress,
      siren: parsed.data.siren || undefined,
      vatNumber: parsed.data.vatNumber || undefined,
      taxId: parsed.data.taxId || undefined,
      currency: parsed.data.currency,
      locale: parsed.data.locale,
      defaultTaxRegime:
        countryCode === "EU"
          ? "REVERSE_CHARGE"
          : countryCode === "US"
            ? "US_SALES_TAX"
            : "STANDARD",
      paymentTermsDays: parsed.data.paymentTermsDays,
      remindersEnabled: true,
      tags: [parsed.data.countryCode],
      internalNotes: "",
    });

    setErrors({});
    setDisplayName("");
    setEmailPrimary("");
    setSiren("");
    setVatNumber("");
    setTaxId("");
    toast.success(
      isFr
        ? `Client « ${created.displayName} » créé.`
        : `Client "${created.displayName}" created.`
    );
    onCreated?.(created.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-avelonn-ink/45 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="flex h-full w-full max-w-md flex-col border-l border-border-subtle bg-surface-card shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <h2 className="text-base font-bold text-text-primary">
            {isFr ? "Nouveau client rapide" : "Quick new client"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-6"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Marché" : "Market"}
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value as MarketCode)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
              >
                <option value="FR">France (FR · EUR)</option>
                <option value="EU">Europe (UE · EUR)</option>
                <option value="US">United States (US · USD)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Type" : "Type"}
              </label>
              <select
                value={clientType}
                onChange={(e) => setClientType(e.target.value as ClientType)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
              >
                <option value="B2B">B2B</option>
                <option value="B2C">B2C</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Raison sociale / Nom *" : "Legal / Display name *"}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ex: Studio Lumière SAS"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
            />
            {errors.displayName && (
              <p className="mt-1 text-xs text-status-overdue">
                {errors.displayName}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Email facturation *" : "Billing email *"}
            </label>
            <input
              type="email"
              value={emailPrimary}
              onChange={(e) => setEmailPrimary(e.target.value)}
              placeholder="compta@entreprise.com"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
            />
            {errors.emailPrimary && (
              <p className="mt-1 text-xs text-status-overdue">
                {errors.emailPrimary}
              </p>
            )}
          </div>

          {countryCode === "FR" && (
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                SIREN (B2B FR)
              </label>
              <input
                type="text"
                value={siren}
                onChange={(e) => setSiren(e.target.value)}
                placeholder="912345678"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
              />
            </div>
          )}

          {countryCode === "EU" && (
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "N° TVA intracommunautaire" : "EU VAT Number"}
              </label>
              <input
                type="text"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                placeholder="DE123456789"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
              />
            </div>
          )}

          {countryCode === "US" && (
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                EIN / Tax ID
              </label>
              <input
                type="text"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="94-1234567"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Adresse" : "Billing address"}
            </label>
            <input
              type="text"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              placeholder={isFr ? "12 Rue de la Paix" : "100 Main St"}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder={isFr ? "Code postal" : "ZIP / Postal"}
                className="w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={isFr ? "Ville" : "City"}
                className="w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm text-text-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Délai de paiement (jours)" : "Payment terms (days)"}
            </label>
            <input
              type="number"
              min={0}
              max={365}
              value={paymentTermsDays}
              onChange={(e) => setPaymentTermsDays(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm text-text-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-hover"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white hover:bg-avelonn-ink/90"
            >
              {isFr ? "Créer le client" : "Create client"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
