"use client";

import React, { useState } from "react";
import { CheckCircle2, GraduationCap, ShieldCheck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { agencyServiceRequestSchema } from "@/lib/schemas";

export default function SupportServicesPage() {
  const { locale } = useApp();
  const { agencyRequests, submitAgencyRequest } = useDemoStore();
  const isFr = locale === "fr";

  const [serviceType, setServiceType] = useState<
    | "EINVOICING_AUDIT"
    | "SOFTWARE_SETUP"
    | "REMOTE_TRAINING"
    | "CUSTOM_AUTOMATION"
  >("EINVOICING_AUDIT");
  const [marketScope, setMarketScope] = useState<"FR" | "EU" | "US" | "MULTI">(
    "FR"
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = agencyServiceRequestSchema.safeParse({
      serviceType,
      marketScope,
      preferredLocale: locale,
      notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setError("");
    submitAgencyRequest(parsed.data);
    setNotes("");
    toast.success(
      isFr
        ? "Demande d'accompagnement envoyée à l'Agence Avelonn."
        : "Advisory request sent to Agence Avelonn."
    );
  };

  return (
    <DashboardShell
      title={isFr ? "Accompagnement Agence Avelonn" : "Agence Avelonn Advisory"}
    >
      <div className="space-y-6">
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              titleFr: "Préparation E-Invoicing FR / UE",
              titleEn: "FR / EU E-Invoicing Readiness",
              descFr:
                "Audit de vos flux Factur-X / EN 16931 et cadrage avant les échéances 2026–2027.",
              descEn:
                "Audit of your Factur-X / EN 16931 workflows ahead of 2026–2027 mandates.",
            },
            {
              icon: Wrench,
              titleFr: "Configuration logicielle & Recover",
              titleEn: "Software & Recover Setup",
              descFr:
                "Paramétrage sur-mesure des mentions légales FR/UE/US et scénarios de relance.",
              descEn:
                "Tailored FR/EU/US legal compliance and automated follow-up workflows.",
            },
            {
              icon: GraduationCap,
              titleFr: "Formations équipes à distance",
              titleEn: "Remote Team Training",
              descFr:
                "Sessions pratiques pour vos équipes finance, ADV et direction.",
              descEn:
                "Hands-on remote sessions for finance, ops, and leadership.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.titleFr}
                className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-text-primary">
                  {isFr ? card.titleFr : card.titleEn}
                </h3>
                <p className="mt-1.5 text-xs text-text-secondary">
                  {isFr ? card.descFr : card.descEn}
                </p>
              </div>
            );
          })}
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] lg:col-span-7"
          >
            <h2 className="text-base font-bold text-text-primary">
              {isFr ? "Demander un créneau d'accompagnement" : "Request advisory"}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Prestation" : "Service"}
                </label>
                <select
                  value={serviceType}
                  onChange={(e) =>
                    setServiceType(e.target.value as typeof serviceType)
                  }
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
                >
                  <option value="EINVOICING_AUDIT">
                    Audit E-Invoicing / Factur-X
                  </option>
                  <option value="SOFTWARE_SETUP">
                    {isFr ? "Configuration logicielle" : "Software setup"}
                  </option>
                  <option value="REMOTE_TRAINING">
                    {isFr ? "Formation à distance" : "Remote training"}
                  </option>
                  <option value="CUSTOM_AUTOMATION">
                    {isFr ? "Automatisation sur-mesure" : "Custom automation"}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary">
                  {isFr ? "Périmètre" : "Market scope"}
                </label>
                <select
                  value={marketScope}
                  onChange={(e) =>
                    setMarketScope(e.target.value as typeof marketScope)
                  }
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
                >
                  <option value="FR">France</option>
                  <option value="EU">Europe</option>
                  <option value="US">United States</option>
                  <option value="MULTI">Multi-marchés (FR/UE/US)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Contexte & objectifs *" : "Context & goals *"}
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isFr
                    ? "Décrivez votre volume de factures, outils actuels et échéances..."
                    : "Describe your invoice volume, current tools, and timeline..."
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame p-3 text-sm"
              />
              {error && (
                <p className="mt-1 text-xs text-status-overdue">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="rounded-xl bg-avelonn-ink px-5 py-2.5 text-sm font-semibold text-white"
            >
              {isFr ? "Envoyer la demande" : "Submit request"}
            </button>
          </form>

          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] lg:col-span-5">
            <h3 className="text-base font-bold text-text-primary">
              {isFr ? "Vos demandes récentes" : "Recent requests"}
            </h3>
            {agencyRequests.length === 0 ? (
              <p className="mt-3 text-xs text-text-secondary">
                {isFr
                  ? "Aucune demande soumise pour le moment."
                  : "No requests submitted yet."}
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {agencyRequests.map((req) => (
                  <li
                    key={req.id}
                    className="rounded-xl border border-border-subtle bg-surface-frame/60 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-avelonn-violet-deep">
                        {req.serviceType}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-status-paid">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        NEW
                      </span>
                    </div>
                    <p className="mt-1 text-text-primary">{req.notes}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
