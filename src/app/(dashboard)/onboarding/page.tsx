"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { isSupabaseClientConfigured } from "@/lib/supabase/client";
import type { MarketCode } from "@/lib/billing/compliance";
import type { TaxRegime } from "@/lib/billing/money";

export default function OnboardingPage() {
  const router = useRouter();
  const { locale } = useApp();
  const { updateOrganization } = useDemoStore();
  const isFr = locale === "fr";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [legalName, setLegalName] = useState("");
  const [countryCode, setCountryCode] = useState<MarketCode>("FR");
  const [siren, setSiren] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [ein, setEin] = useState("");

  const [defaultCurrency, setDefaultCurrency] = useState("EUR");
  const [defaultLocale, setDefaultLocale] = useState<"fr" | "en">("fr");
  const [taxRegimeDefault, setTaxRegimeDefault] =
    useState<TaxRegime>("STANDARD");
  const [reminderTimezone, setReminderTimezone] = useState("Europe/Paris");

  const [iban, setIban] = useState("");
  const [bic, setBic] = useState("");
  const [achRouting, setAchRouting] = useState("");
  const [achAccount, setAchAccount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleMarketSelect = (code: MarketCode) => {
    setCountryCode(code);
    if (code === "FR") {
      setDefaultCurrency("EUR");
      setDefaultLocale("fr");
      setTaxRegimeDefault("STANDARD");
      setReminderTimezone("Europe/Paris");
    } else if (code === "EU") {
      setDefaultCurrency("EUR");
      setDefaultLocale("en");
      setTaxRegimeDefault("REVERSE_CHARGE");
      setReminderTimezone("Europe/Berlin");
    } else {
      setDefaultCurrency("USD");
      setDefaultLocale("en");
      setTaxRegimeDefault("US_SALES_TAX");
      setReminderTimezone("America/New_York");
    }
  };

  const handleFinish = async () => {
    if (legalName.trim().length < 2) {
      setStep(1);
      setError(isFr ? "Raison sociale requise." : "Legal name required.");
      return;
    }
    setError("");

    if (!isSupabaseClientConfigured()) {
      updateOrganization({
        legalName: legalName.trim(),
        countryCode,
        defaultCurrency,
        defaultLocale,
        taxRegimeDefault,
        reminderTimezone,
        siren,
        vatNumber,
        ein,
        iban,
        bic,
        achRouting,
        achAccount,
      });
      toast.success(
        isFr
          ? "Organisation configurée (mode démo)."
          : "Organization configured (demo mode)."
      );
      router.push("/dashboard");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legalName,
          countryCode,
          defaultCurrency,
          defaultLocale,
          reminderTimezone,
          siren,
          vatNumber,
          ein,
          taxRegimeDefault,
          iban,
          bic,
          achRouting,
          achAccount,
        }),
      });
      if (!res.ok) {
        toast.error("Erreur lors de la création de l'organisation.");
        return;
      }
      toast.success(
        isFr
          ? "Espace Avelonn prêt (5 règles Recover activées)."
          : "Avelonn workspace ready (5 Recover rules created)."
      );
      router.push("/dashboard");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-frame px-4 py-12">
      <div className="w-full max-w-xl rounded-2xl border border-border-subtle bg-surface-card p-8 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-text-primary">
              {isFr ? "Configurer votre espace Avelonn" : "Set up your Avelonn workspace"}
            </h1>
            <p className="mt-1 text-xs text-text-secondary">
              {isFr ? `Étape ${step} sur 3` : `Step ${step} of 3`}
            </p>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                className={`h-2 w-8 rounded-full ${
                  s <= step ? "bg-avelonn-violet" : "bg-border-subtle"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Marché principal *" : "Primary market *"}
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(["FR", "EU", "US"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMarketSelect(m)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                      countryCode === m
                        ? "border-avelonn-violet bg-avelonn-violet-soft text-avelonn-violet-deep"
                        : "border-border-subtle text-text-secondary"
                    }`}
                  >
                    {m === "FR" ? "France (EUR)" : m === "EU" ? "Europe (UE)" : "USA (USD)"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Raison sociale *" : "Legal entity name *"}
              </label>
              <input
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="Ex: Studio Avelonn SAS"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 text-sm"
              />
              {error && (
                <p className="mt-1 text-xs text-status-overdue">{error}</p>
              )}
            </div>

            {countryCode === "FR" && (
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  SIREN
                </label>
                <input
                  type="text"
                  value={siren}
                  onChange={(e) => setSiren(e.target.value)}
                  placeholder="914582310"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 font-mono text-sm"
                />
              </div>
            )}

            {countryCode === "EU" && (
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  N° TVA intracommunautaire
                </label>
                <input
                  type="text"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="DE123456789"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 font-mono text-sm"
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
                  value={ein}
                  onChange={(e) => setEin(e.target.value)}
                  placeholder="88-4129041"
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3.5 py-2.5 font-mono text-sm"
                />
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  if (legalName.trim().length < 2) {
                    setError(
                      isFr ? "Raison sociale requise." : "Legal name required."
                    );
                    return;
                  }
                  setError("");
                  setStep(2);
                }}
                className="rounded-xl bg-avelonn-ink px-5 py-2.5 text-sm font-semibold text-white"
              >
                {isFr ? "Continuer" : "Continue"}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Devise" : "Currency"}
                </label>
                <select
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2.5 font-mono text-sm"
                >
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Langue par défaut" : "Default locale"}
                </label>
                <select
                  value={defaultLocale}
                  onChange={(e) =>
                    setDefaultLocale(e.target.value as "fr" | "en")
                  }
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2.5 text-sm"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Régime fiscal" : "Default tax regime"}
              </label>
              <select
                value={taxRegimeDefault}
                onChange={(e) =>
                  setTaxRegimeDefault(e.target.value as TaxRegime)
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2.5 text-sm"
              >
                <option value="STANDARD">Standard / TVA</option>
                <option value="EXEMPT_293B">Franchise art. 293 B CGI</option>
                <option value="REVERSE_CHARGE">Reverse Charge (UE)</option>
                <option value="US_SALES_TAX">US Sales Tax</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Fuseau horaire Recover" : "Recover timezone"}
              </label>
              <select
                value={reminderTimezone}
                onChange={(e) => setReminderTimezone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2.5 text-sm"
              >
                <option value="Europe/Paris">Europe/Paris</option>
                <option value="Europe/Berlin">Europe/Berlin</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
                <option value="America/Los_Angeles">America/Los_Angeles</option>
              </select>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary"
              >
                {isFr ? "Retour" : "Back"}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-xl bg-avelonn-ink px-5 py-2.5 text-sm font-semibold text-white"
              >
                {isFr ? "Continuer" : "Continue"}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-6 space-y-4">
            {countryCode === "US" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    ACH Routing Number
                  </label>
                  <input
                    type="text"
                    value={achRouting}
                    onChange={(e) => setAchRouting(e.target.value)}
                    placeholder="021000021"
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    ACH Account Number
                  </label>
                  <input
                    type="text"
                    value={achAccount}
                    onChange={(e) => setAchAccount(e.target.value)}
                    placeholder="9842019481"
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    IBAN
                  </label>
                  <input
                    type="text"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="FR76 ..."
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary">
                    BIC
                  </label>
                  <input
                    type="text"
                    value={bic}
                    onChange={(e) => setBic(e.target.value)}
                    placeholder="AGRIFRPP"
                    className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl border border-border-subtle px-4 py-2 text-sm font-semibold text-text-secondary"
              >
                {isFr ? "Retour" : "Back"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 rounded-xl bg-avelonn-violet px-5 py-2.5 text-sm font-semibold text-white hover:bg-avelonn-violet-deep disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {saving
                    ? isFr
                      ? "Création…"
                      : "Creating…"
                    : isFr
                      ? "Terminer & ouvrir Pilot"
                      : "Finish & open Pilot"}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
