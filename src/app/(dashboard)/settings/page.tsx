"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SettingsSubnav } from "@/components/settings/SettingsSubnav";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import type { MarketCode } from "@/lib/billing/compliance";

export default function SettingsPage() {
  const { dict, locale } = useApp();
  const { organization, updateOrganization } = useDemoStore();
  const isFr = locale === "fr";

  const [legalName, setLegalName] = useState(organization.legalName);
  const [countryCode, setCountryCode] = useState<MarketCode>(
    organization.countryCode
  );
  const [siren, setSiren] = useState(organization.siren);
  const [vatNumber, setVatNumber] = useState(organization.vatNumber);
  const [ein, setEin] = useState(organization.ein);
  const [replyToEmail, setReplyToEmail] = useState(organization.replyToEmail);
  const [error, setError] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (legalName.trim().length < 2) {
      setError(isFr ? "Raison sociale requise." : "Legal name required.");
      return;
    }
    setError("");
    updateOrganization({
      legalName: legalName.trim(),
      countryCode,
      siren,
      vatNumber,
      ein,
      replyToEmail,
    });
    toast.success(isFr ? "Profil légal enregistré." : "Legal profile saved.");
  };

  return (
    <DashboardShell title={dict.nav.settings}>
      <div className="space-y-6">
        <SettingsSubnav />

        <form
          onSubmit={handleSave}
          className="max-w-3xl space-y-5 rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Raison sociale *" : "Legal name *"}
              </label>
              <input
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              />
              {error && <p className="mt-1 text-xs text-status-overdue">{error}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Pays principal" : "Primary market"}
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value as MarketCode)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              >
                <option value="FR">France (FR)</option>
                <option value="EU">Europe (UE)</option>
                <option value="US">United States (US)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                SIREN (FR)
              </label>
              <input
                type="text"
                value={siren}
                onChange={(e) => setSiren(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "N° TVA Intracommunautaire" : "EU VAT Number"}
              </label>
              <input
                type="text"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                EIN / Tax ID (US)
              </label>
              <input
                type="text"
                value={ein}
                onChange={(e) => setEin(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                Reply-To Email
              </label>
              <input
                type="email"
                value={replyToEmail}
                onChange={(e) => setReplyToEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-avelonn-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            {isFr ? "Enregistrer le profil" : "Save profile"}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
