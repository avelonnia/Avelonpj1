"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Check,
  CheckCircle2,
  FileCheck2,
  Globe2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatMoney, formatPercent } from "@/lib/billing/money";

export function MarketingLanding({
  initialSection,
}: {
  initialSection?: "pricing" | "home";
}) {
  const { locale, setLocale } = useApp();
  const isFr = locale === "fr";
  const [activeArtifact, setActiveArtifact] = useState<
    "CONVERT" | "RECOVER" | "RADAR"
  >("CONVERT");
  const [selectedMarketTab, setSelectedMarketTab] = useState<"FR" | "EU" | "US">(
    "FR"
  );

  const marketDetails = {
    FR: {
      badge: "France · EUR",
      format: `${formatMoney(125000, "EUR", "fr")} · 19/12/2026`,
      ids: isFr
        ? "SIREN / SIRET vendeur + SIREN client B2B assujetti, forme juridique & capital"
        : "Seller SIREN/SIRET + French B2B client SIREN, legal form & capital",
      taxes: isFr
        ? "TVA par ligne (20 %, 10 %, 5,5 %, 2,1 %, 0 %), franchise art. 293 B CGI, option débits"
        : "Line-item VAT (20%, 10%, 5.5%, 2.1%, 0%), Art. 293 B exemption, VAT on debits",
      mentions: isFr
        ? "Nature de l'opération (Biens/Services/Mixte), adresse de livraison, indemnité 40 €"
        : "Operation nature (Goods/Services/Mixed), shipping address, €40 recovery fee",
      einvoicing: isFr
        ? "Prêt EN 16931 / Factur-X (échéances sept. 2026 & sept. 2027)"
        : "EN 16931 / Factur-X ready (2026–2027 mandates)",
    },
    EU: {
      badge: "Europe Intra-UE · EUR / GBP",
      format: `${formatMoney(125000, "EUR", "en")} · 19/12/2026`,
      ids: isFr
        ? "N° TVA intracommunautaire vendeur + client"
        : "Seller + Client EU VAT identification numbers",
      taxes: isFr
        ? "Auto-liquidation B2B (Reverse charge art. 196) ou TVA locale"
        : "Intra-EU Reverse Charge (Art. 196) or local VAT",
      mentions: isFr
        ? "Mention d'autoliquidation bilingue FR/EN, date de prestation, IBAN/BIC SEPA"
        : "Bilingual FR/EN reverse charge notice, service date, SEPA IBAN/BIC",
      einvoicing: isFr
        ? "Architecture alignée ViDA (facturation intra-UE 2030)"
        : "Aligned with EU ViDA roadmap (2030)",
    },
    US: {
      badge: "United States · USD",
      format: `${formatMoney(125000, "USD", "en")} · 12/19/2026`,
      ids: isFr
        ? "EIN / Tax ID vendeur + Tax ID / W-9 privé client (stockage chiffré)"
        : "Seller EIN / Tax ID + Client Tax ID / private W-9 storage",
      taxes: isFr
        ? "US Sales Tax configurable par ligne/client ou exonération revente B2B"
        : "Configurable US Sales Tax per line/client or resale exemption note",
      mentions: isFr
        ? "Due on receipt / Net 15 / Net 30 / Net 60, PO Number, ACH / Wire Routing"
        : "Due on receipt / Net 15 / Net 30 / Net 60, PO Number, ACH / Wire details",
      einvoicing: isFr
        ? "PDF fidèle + portail client horodaté + lien paiement carte/ACH"
        : "Pixel-true PDF + timestamped portal + Stripe / ACH link",
    },
  };

  const plans = [
    {
      name: "Starter",
      price: isFr ? "29 €" : "$29",
      period: isFr ? "/ mois" : "/ month",
      desc: isFr
        ? "Pour indépendants et studios qui facturent en FR, UE ou US."
        : "For solo founders and studios billing across FR, EU, or US.",
      features: [
        isFr ? "Avelonn Invoice illimité (FR/UE/US)" : "Unlimited Avelonn Invoice",
        isFr ? "Portail client & PDF fidèle" : "Client portal & pixel-true PDF",
        isFr ? "Export CSV sécurisé" : "Formula-safe CSV exports",
      ],
      highlighted: false,
    },
    {
      name: "Pro",
      price: isFr ? "69 €" : "$69",
      period: isFr ? "/ mois" : "/ month",
      desc: isFr
        ? "La suite complète Invoice + Recover + Pilot multi-devises."
        : "Full Invoice + Recover + multi-currency Pilot suite.",
      features: [
        isFr ? "Relances auto multi-fuseaux & 8 garde-fous" : "Multi-tz auto-reminders & 8 guards",
        isFr ? "Radar d'opportunités oubliées" : "Forgotten opportunities radar",
        isFr ? "Consolidation FX & balance âgée Pilot" : "FX consolidation & aged receivables",
      ],
      highlighted: true,
    },
    {
      name: isFr ? "Suite + Accompagnement" : "Suite + Advisory",
      price: isFr ? "190 €" : "$190",
      period: isFr ? "/ mois" : "/ month",
      desc: isFr
        ? "Logiciel + accompagnement Agence Avelonn (e-invoicing & formation)."
        : "Full suite + Agence Avelonn advisory (e-invoicing & training).",
      features: [
        isFr ? "Tout le plan Pro + multi-équipe RBAC" : "Everything in Pro + RBAC team",
        isFr ? "Audit conformité Factur-X / EU / US" : "FR / EU / US compliance audit",
        isFr ? "Sessions de formation à distance" : "Live remote team training",
      ],
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen bg-avelonn-violet p-2.5 sm:p-5">
      {/* Main rounded white Billdogg-inspired canvas */}
      <div className="mx-auto max-w-[1360px] overflow-hidden rounded-[2rem] bg-surface-card shadow-2xl">
        {/* Clean Marketing Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle px-6 py-4 sm:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-avelonn-violet text-sm font-bold text-white">
              A
            </span>
            <span className="text-lg font-bold tracking-tight text-avelonn-ink">
              Avelonn
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-text-secondary md:flex">
            <a href="#invoice" className="hover:text-text-primary">
              Invoice
            </a>
            <a href="#recover" className="hover:text-text-primary">
              Recover
            </a>
            <a href="#pilot" className="hover:text-text-primary">
              Pilot
            </a>
            <a href="#compliance" className="hover:text-text-primary">
              {isFr ? "Conformité" : "Compliance"}
            </a>
            <Link href="/pricing" className="hover:text-text-primary">
              {isFr ? "Tarifs" : "Pricing"}
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-border-subtle bg-surface-frame p-0.5">
              {(["fr", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold uppercase ${
                    locale === lang
                      ? "bg-surface-card text-text-primary shadow-xs"
                      : "text-text-secondary"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover"
            >
              {isFr ? "Connexion" : "Sign in"}
            </Link>
            <Link
              href="/signup"
              className="rounded-xl bg-avelonn-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-avelonn-ink/90"
            >
              {isFr ? "Essai gratuit" : "Start free trial"}
            </Link>
          </div>
        </header>

        {/* Editorial Hero + Interactive Micro-UI */}
        {initialSection !== "pricing" && (
          <>
            <section className="px-6 pb-12 pt-12 sm:px-10 lg:pb-16 lg:pt-16">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-frame px-3.5 py-1.5 text-xs font-semibold text-avelonn-violet-deep">
                    <Globe2 className="h-3.5 w-3.5" />
                    <span>
                      {isFr
                        ? "France · Europe · États-Unis — dès le jour 1"
                        : "France · Europe · United States — from day one"}
                    </span>
                  </div>

                  <h1 className="text-4xl font-bold tracking-tight text-avelonn-ink sm:text-5xl">
                    {isFr
                      ? "Facturez conforme, encaissez plus vite, pilotez en temps réel."
                      : "Bill compliantly, recover faster, pilot your cash flow live."}
                  </h1>

                  <p className="max-w-xl text-base leading-relaxed text-text-secondary">
                    {isFr
                      ? "Avelonn réunit devis & factures FR/UE/US (Invoice), relances automatisées et radar d'opportunités oubliées (Recover) et pilotage multi-devises (Pilot)."
                      : "Avelonn unifies compliant FR/EU/US quoting & invoicing (Invoice), automated follow-ups & revenue radar (Recover), and multi-currency analytics (Pilot)."}
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 rounded-xl bg-avelonn-violet px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-avelonn-violet-deep"
                    >
                      <span>
                        {isFr
                          ? "Démarrer gratuitement"
                          : "Start free trial"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-card px-5 py-3 text-sm font-semibold text-text-primary transition hover:bg-surface-hover"
                    >
                      <span>
                        {isFr ? "Voir le dashboard Pilot" : "Open Pilot dashboard"}
                      </span>
                    </Link>
                  </div>
                </div>

                {/* Interactive Micro-UI Artifacts */}
                <div className="lg:col-span-6">
                  <div className="rounded-3xl border border-border-subtle bg-surface-frame p-5 shadow-sm">
                    <div className="flex flex-wrap gap-1.5 pb-4">
                      {[
                        {
                          id: "CONVERT" as const,
                          label: isFr
                            ? "Devis → Facture"
                            : "Quote → Invoice",
                        },
                        {
                          id: "RECOVER" as const,
                          label: isFr
                            ? "Relance Recover"
                            : "Recover Flow",
                        },
                        {
                          id: "RADAR" as const,
                          label: isFr
                            ? "Opportunité"
                            : "Radar Signal",
                        },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveArtifact(tab.id)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            activeArtifact === tab.id
                              ? "bg-avelonn-ink text-white"
                              : "bg-surface-card text-text-secondary hover:text-text-primary"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {activeArtifact === "CONVERT" && (
                      <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-status-paid-bg px-3 py-1 text-xs font-semibold text-status-paid">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {isFr
                              ? "Devis accepté → Facture générée"
                              : "Quote accepted → Invoice generated"}
                          </span>
                          <span className="font-mono text-xs text-text-secondary">
                            US · USD
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-border-subtle pt-3">
                          <div>
                            <p className="font-mono text-xs font-bold text-avelonn-violet-deep">
                              DV-2026-0021 → FA-2026-0043
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-text-primary">
                              Harbor Studio LLC
                            </p>
                          </div>
                          <span className="font-mono text-lg font-bold text-text-primary tabular-nums">
                            {formatMoney(649500, "USD", "en")}
                          </span>
                        </div>
                      </div>
                    )}

                    {activeArtifact === "RECOVER" && (
                      <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-avelonn-violet-soft px-3 py-1 text-xs font-semibold text-avelonn-violet-deep">
                            <BellRing className="h-3.5 w-3.5" />
                            {isFr
                              ? "Séquence J+7 · Europe/Paris"
                              : "J+7 Sequence · Europe/Paris"}
                          </span>
                          <span className="rounded-full bg-status-paid-bg px-2.5 py-0.5 font-mono text-xs font-semibold text-status-paid">
                            OPENED
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-text-primary">
                          Atelier Nordik SAS · FA-2026-0038
                        </p>
                        <p className="text-xs text-text-secondary">
                          {isFr
                            ? "8 garde-fous vérifiés · Zéro doublon · Liens portail SHA-256."
                            : "8 safety guards verified · Zero duplicates · SHA-256 portal link."}
                        </p>
                      </div>
                    )}

                    {activeArtifact === "RADAR" && (
                      <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-avelonn-amber-soft px-3 py-1 text-xs font-semibold text-status-warn">
                            <Sparkles className="h-3.5 w-3.5" />
                            {isFr
                              ? "Opportunité détectée"
                              : "Opportunity detected"}
                          </span>
                          <span className="font-mono text-sm font-bold text-text-primary tabular-nums">
                            {formatMoney(680000, "EUR", locale)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-text-primary">
                          AlpenTech GmbH · DV-2026-0019
                        </p>
                        <p className="text-xs text-text-secondary">
                          {isFr
                            ? "Devis consulté 3 fois sans réponse depuis 9 jours — relance prête."
                            : "Quote viewed 3 times with no reply in 9 days — follow-up ready."}
                        </p>
                      </div>
                    )}

                    {/* Mini Dashboard Preview Strip */}
                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <div className="rounded-xl border border-border-subtle bg-surface-card p-3">
                        <p className="text-xs text-text-secondary">
                          {isFr ? "Recouvrement" : "Recovery"}
                        </p>
                        <p className="mt-1 font-mono text-base font-bold text-avelonn-violet-deep tabular-nums">
                          {formatPercent(92, locale)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border-subtle bg-surface-card p-3">
                        <p className="text-xs text-text-secondary">
                          {isFr ? "Consolidé" : "Consolidated"}
                        </p>
                        <p className="mt-1 font-mono text-base font-bold text-text-primary tabular-nums">
                          {formatMoney(2202788, "EUR", locale)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-avelonn-ink p-3 text-white">
                        <p className="text-xs text-slate-300">
                          {isFr ? "Net estimé" : "Est. Net"}
                        </p>
                        <p className="mt-1 font-mono text-base font-bold text-emerald-300 tabular-nums">
                          {formatMoney(1812788, "EUR", locale)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3 Product Pillars */}
            <section className="border-t border-border-subtle bg-surface-frame/50 px-6 py-12 sm:px-10">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div
                  id="invoice"
                  className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-text-primary">
                    Avelonn Invoice
                  </h2>
                  <p className="mt-2 text-sm text-text-secondary">
                    {isFr
                      ? "Devis, factures, acomptes et avoirs immuables, calcul entier sans virgule flottante et aperçu PDF identique."
                      : "Immutable quotes, invoices, deposits & credit notes with integer-cents precision and pixel-true PDFs."}
                  </p>
                </div>

                <div
                  id="recover"
                  className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet">
                    <BellRing className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-text-primary">
                    Avelonn Recover
                  </h2>
                  <p className="mt-2 text-sm text-text-secondary">
                    {isFr
                      ? "Relances bilingues FR/EN multi-fuseaux, détection des rebonds Resend et radar d'opportunités oubliées."
                      : "Bilingual FR/EN multi-timezone follow-ups, Resend bounce protection, and forgotten revenue radar."}
                  </p>
                </div>

                <div
                  id="pilot"
                  className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-avelonn-violet-soft text-avelonn-violet">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-text-primary">
                    Avelonn Pilot
                  </h2>
                  <p className="mt-2 text-sm text-text-secondary">
                    {isFr
                      ? "Cash flow double courbe, balance âgée, score payeur client et exports CSV / Excel / ZIP sécurisés."
                      : "Dual-line Cash Flow, aged receivables, client payer scoring, and formula-safe CSV / Excel / ZIP exports."}
                  </p>
                </div>
              </div>
            </section>

            {/* FR / EU / US Compliance Matrix */}
            <section id="compliance" className="px-6 py-14 sm:px-10">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-avelonn-ink">
                    {isFr
                      ? "Matrice de conformité FR / UE / US"
                      : "FR / EU / US Compliance Matrix"}
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    {isFr
                      ? "Aucune règle rigide : chaque organisation et client configure ses taxes, devises et mentions."
                      : "Configurable per organization and client — zero hardcoded single-country tax assumptions."}
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-border-subtle bg-surface-frame p-1">
                  {(["FR", "EU", "US"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMarketTab(m)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                        selectedMarketTab === m
                          ? "bg-avelonn-ink text-white"
                          : "text-text-secondary"
                      }`}
                    >
                      {m === "FR" ? "France" : m === "EU" ? "Europe" : "United States"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-border-subtle bg-surface-frame/60 p-6">
                <span className="rounded-full bg-avelonn-violet-soft px-3 py-1 font-mono text-xs font-semibold text-avelonn-violet-deep">
                  {marketDetails[selectedMarketTab].badge}
                </span>
                <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-surface-card p-4">
                    <dt className="text-xs font-semibold text-text-secondary">
                      {isFr ? "Formats montants & dates" : "Amounts & dates"}
                    </dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-text-primary">
                      {marketDetails[selectedMarketTab].format}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-surface-card p-4">
                    <dt className="text-xs font-semibold text-text-secondary">
                      {isFr ? "Identifiants fiscaux" : "Tax IDs"}
                    </dt>
                    <dd className="mt-1 text-sm text-text-primary">
                      {marketDetails[selectedMarketTab].ids}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-surface-card p-4">
                    <dt className="text-xs font-semibold text-text-secondary">
                      {isFr ? "Régimes fiscaux" : "Tax regimes"}
                    </dt>
                    <dd className="mt-1 text-sm text-text-primary">
                      {marketDetails[selectedMarketTab].taxes}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-surface-card p-4">
                    <dt className="text-xs font-semibold text-text-secondary">
                      {isFr ? "Mentions & E-Invoicing" : "Legal & E-Invoicing"}
                    </dt>
                    <dd className="mt-1 text-sm text-text-primary">
                      {marketDetails[selectedMarketTab].mentions} ·{" "}
                      {marketDetails[selectedMarketTab].einvoicing}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Agence Avelonn Advisory Block */}
            <section className="mx-6 mb-14 rounded-2xl border border-border-subtle bg-avelonn-violet-soft/60 p-8 sm:mx-10">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-avelonn-violet-deep">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Agence Avelonn</span>
                  </div>
                  <h2 className="mt-2 text-2xl font-bold text-avelonn-ink">
                    {isFr
                      ? "Besoin d'un accompagnement e-invoicing ou déploiement sur-mesure ?"
                      : "Need tailored e-invoicing readiness or team onboarding?"}
                  </h2>
                  <p className="mt-2 text-sm text-text-secondary">
                    {isFr
                      ? "Nos experts configurent vos workflows Factur-X / EN 16931, vos séquences Recover et forment vos équipes à distance."
                      : "Our specialists configure your Factur-X / EU / US billing setup, Recover sequences, and run live team training."}
                  </p>
                </div>
                <Link
                  href="/support/services"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-avelonn-ink px-5 py-3 text-sm font-semibold text-white"
                >
                  <span>
                    {isFr ? "Découvrir l'accompagnement" : "Explore advisory"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </>
        )}

        {/* 3-Tier Indicative Pricing */}
        <section id="pricing" className="border-t border-border-subtle px-6 py-14 sm:px-10">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-avelonn-ink sm:text-3xl">
              {isFr ? "Tarification claire et évolutive" : "Transparent, scalable pricing"}
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              {isFr
                ? "Tarifs indicatifs MVP — commencez gratuitement, passez en Pro quand votre volume accélère."
                : "Indicative MVP pricing — start free, upgrade when your multi-market billing grows."}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  plan.highlighted
                    ? "border-avelonn-violet bg-avelonn-ink text-white shadow-xl"
                    : "border-border-subtle bg-surface-card text-text-primary shadow-[var(--shadow-card)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="rounded-full bg-avelonn-violet px-2.5 py-0.5 text-xs font-semibold text-white">
                        {isFr ? "Recommandé" : "Recommended"}
                      </span>
                    )}
                  </div>
                  <p className="mt-4 font-mono text-3xl font-bold tabular-nums">
                    {plan.price}{" "}
                    <span
                      className={`font-sans text-sm font-normal ${
                        plan.highlighted ? "text-slate-300" : "text-text-secondary"
                      }`}
                    >
                      {plan.period}
                    </span>
                  </p>
                  <p
                    className={`mt-2 text-xs ${
                      plan.highlighted ? "text-slate-300" : "text-text-secondary"
                    }`}
                  >
                    {plan.desc}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check
                          className={`h-4 w-4 shrink-0 ${
                            plan.highlighted
                              ? "text-emerald-300"
                              : "text-avelonn-violet"
                          }`}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/signup"
                  className={`mt-6 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    plan.highlighted
                      ? "bg-avelonn-violet text-white hover:bg-avelonn-violet-deep"
                      : "bg-avelonn-ink text-white hover:bg-avelonn-ink/90"
                  }`}
                >
                  {isFr ? "Choisir ce plan" : "Get started"}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Dark Rounded Footer */}
        <footer className="rounded-t-[2.5rem] bg-avelonn-ink px-6 py-10 text-slate-300 sm:px-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-base font-bold text-white">
                Agence Avelonn · Suite Invoice, Recover & Pilot
              </p>
              <p className="mt-1 text-xs text-slate-400">
                FR · EU · US —{" "}
                {isFr
                  ? "Le paramétrage fiscal ne remplace pas la validation d'un expert-comptable."
                  : "Tax presets do not replace review by a local CPA or tax advisor."}
              </p>
            </div>
            <div className="flex flex-wrap gap-5 text-xs font-semibold">
              <Link href="/dashboard" className="hover:text-white">
                Dashboard
              </Link>
              <Link href="/pricing" className="hover:text-white">
                {isFr ? "Tarifs" : "Pricing"}
              </Link>
              <Link href="/login" className="hover:text-white">
                {isFr ? "Connexion" : "Sign in"}
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
