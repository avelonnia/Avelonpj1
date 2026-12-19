"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SettingsSubnav } from "@/components/settings/SettingsSubnav";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import type { TaxRegime } from "@/lib/billing/money";

export default function SettingsBillingPage() {
  const { dict, locale } = useApp();
  const { organization, updateOrganization } = useDemoStore();
  const isFr = locale === "fr";

  const [taxRegimeDefault, setTaxRegimeDefault] = useState<TaxRegime>(
    organization.taxRegimeDefault
  );
  const [iban, setIban] = useState(organization.iban);
  const [bic, setBic] = useState(organization.bic);
  const [achRouting, setAchRouting] = useState(organization.achRouting);
  const [achAccount, setAchAccount] = useState(organization.achAccount);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOrganization({
      taxRegimeDefault,
      iban,
      bic,
      achRouting,
      achAccount,
    });
    toast.success(
      isFr ? "Paramètres bancaires et fiscaux mis à jour." : "Billing settings saved."
    );
  };

  return (
    <DashboardShell title={dict.nav.settings}>
      <div className="space-y-6">
        <SettingsSubnav />

        <form
          onSubmit={handleSave}
          className="max-w-3xl space-y-5 rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
        >
          <div className="rounded-xl bg-surface-frame p-4 text-xs text-text-secondary">
            <strong className="text-text-primary">
              {isFr ? "Séquences continues atomiques :" : "Atomic continuous sequences:"}
            </strong>{" "}
            <span className="font-mono">
              FA-2026-0043 · DV-2026-0022 · AC-2026-0005 · AV-2026-0002
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Régime fiscal par défaut" : "Default tax regime"}
            </label>
            <select
              value={taxRegimeDefault}
              onChange={(e) => setTaxRegimeDefault(e.target.value as TaxRegime)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
            >
              <option value="STANDARD">Standard / TVA</option>
              <option value="EXEMPT_293B">Franchise art. 293 B CGI</option>
              <option value="REVERSE_CHARGE">Reverse Charge (UE)</option>
              <option value="US_SALES_TAX">US Sales Tax</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                IBAN (FR / UE)
              </label>
              <input
                type="text"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                BIC / SWIFT
              </label>
              <input
                type="text"
                value={bic}
                onChange={(e) => setBic(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                ACH Routing (US)
              </label>
              <input
                type="text"
                value={achRouting}
                onChange={(e) => setAchRouting(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                ACH Account (US)
              </label>
              <input
                type="text"
                value={achAccount}
                onChange={(e) => setAchAccount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-avelonn-ink px-5 py-2.5 text-sm font-semibold text-white"
          >
            {isFr ? "Sauvegarder" : "Save changes"}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
