"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { formatMoney, formatPercent, type LineItemType } from "@/lib/billing/money";
import { catalogItemFormSchema } from "@/lib/schemas";

export default function CatalogPage() {
  const { dict, locale } = useApp();
  const { catalogItems, addCatalogItem, removeCatalogItem } = useDemoStore();
  const isFr = locale === "fr";

  const [typeFilter, setTypeFilter] = useState<"ALL" | LineItemType>("ALL");
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [itemType, setItemType] = useState<LineItemType>("SERVICES");
  const [unit, setUnit] = useState("forfait");
  const [unitPrice, setUnitPrice] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [taxPercent, setTaxPercent] = useState("20");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(
    () =>
      catalogItems.filter(
        (c) => typeFilter === "ALL" || c.itemType === typeFilter
      ),
    [catalogItems, typeFilter]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = catalogItemFormSchema.safeParse({
      sku,
      name,
      description,
      itemType,
      unit,
      unitPrice,
      currency,
      defaultTaxRatePercent: taxPercent,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path.join(".");
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    addCatalogItem({
      sku: parsed.data.sku || `ITM-${Date.now().toString().slice(-4)}`,
      name: parsed.data.name,
      description: parsed.data.description,
      itemType: parsed.data.itemType,
      unit: parsed.data.unit,
      unitPriceCents: Math.round(parsed.data.unitPrice * 100),
      currency: parsed.data.currency,
      defaultTaxRateBps: Math.round(parsed.data.defaultTaxRatePercent * 100),
    });

    setName("");
    setSku("");
    setDescription("");
    setUnitPrice("");
    setErrors({});
    toast.success(isFr ? "Article ajouté au catalogue." : "Item added.");
  };

  return (
    <DashboardShell title={dict.nav.catalog}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] lg:col-span-4"
        >
          <h2 className="text-base font-bold text-text-primary">
            {isFr ? "Nouvel article" : "New catalog item"}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Nom *" : "Name *"}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Coaching e-invoicing"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-status-overdue">{errors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Nature" : "Type"}
              </label>
              <select
                value={itemType}
                onChange={(e) => setItemType(e.target.value as LineItemType)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              >
                <option value="SERVICES">Services</option>
                <option value="GOODS">{isFr ? "Biens" : "Goods"}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SRV-01"
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Prix HT *" : "Price *"}
              </label>
              <input
                type="number"
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
              {errors.unitPrice && (
                <p className="mt-1 text-xs text-status-overdue">
                  {errors.unitPrice}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Devise" : "Curr."}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-2 py-2 font-mono text-sm"
              >
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Taxe %" : "Tax %"}
              </label>
              <input
                type="number"
                step="0.25"
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Unité" : "Unit"}
            </label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Ajouter au catalogue" : "Add to catalog"}</span>
          </button>
        </form>

        <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
            <h2 className="text-base font-bold text-text-primary">
              {isFr ? "Articles Biens & Services" : "Goods & Services catalog"}
            </h2>
            <div className="flex gap-1.5">
              {(["ALL", "SERVICES", "GOODS"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    typeFilter === t
                      ? "bg-avelonn-ink text-white"
                      : "border border-border-subtle text-text-secondary"
                  }`}
                >
                  {t === "ALL"
                    ? isFr
                      ? "Tous"
                      : "All"
                    : t === "GOODS"
                      ? isFr
                        ? "Biens"
                        : "Goods"
                      : "Services"}
                </button>
              ))}
            </div>
          </div>

          <ul className="mt-4 divide-y divide-border-subtle">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-text-secondary">
                      {item.sku}
                    </span>
                    <span className="font-semibold text-text-primary">
                      {item.name}
                    </span>
                    <span className="rounded-full bg-surface-frame px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                      {dict.nature[item.itemType]}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right font-mono">
                    <p className="text-sm font-bold text-text-primary tabular-nums">
                      {formatMoney(item.unitPriceCents, item.currency, locale)}{" "}
                      / {item.unit}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {formatPercent(item.defaultTaxRateBps, locale, {
                        isBps: true,
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removeCatalogItem(item.id);
                      toast.info(isFr ? "Article retiré." : "Item removed.");
                    }}
                    className="rounded-lg p-1.5 text-status-overdue hover:bg-status-overdue-bg"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </DashboardShell>
  );
}
