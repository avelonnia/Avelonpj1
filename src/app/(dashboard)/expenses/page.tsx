"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import type { MarketCode } from "@/lib/billing/compliance";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { DEMO_TODAY_ISO, type DemoExpense } from "@/lib/mocks/demo-data";
import { expenseFormSchema } from "@/lib/schemas";

export default function ExpensesPage() {
  const { dict, locale, market } = useApp();
  const { expenses, addExpense, removeExpense } = useDemoStore();
  const isFr = locale === "fr";

  const [vendorName, setVendorName] = useState("");
  const [category, setCategory] = useState<DemoExpense["category"]>("SOFTWARE");
  const [expenseDate, setExpenseDate] = useState(DEMO_TODAY_ISO);
  const [amount, setAmount] = useState("");
  const [taxAmount, setTaxAmount] = useState("0");
  const [currency, setCurrency] = useState("EUR");
  const [marketScope, setMarketScope] = useState<MarketCode>("FR");
  const [status, setStatus] = useState<"PAID" | "SCHEDULED">("PAID");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        (e) => market === "ALL" || e.marketScope === market
      ),
    [expenses, market]
  );

  const totalReportingCents = filteredExpenses.reduce(
    (s, e) => s + e.reportingAmountCents,
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = expenseFormSchema.safeParse({
      vendorName,
      category,
      expenseDate,
      amount,
      taxAmount,
      currency,
      marketScope,
      status,
      notes,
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

    addExpense({
      vendorName: parsed.data.vendorName,
      category: parsed.data.category,
      expenseDate: parsed.data.expenseDate,
      marketScope: parsed.data.marketScope,
      currency: parsed.data.currency,
      amountCents: Math.round(parsed.data.amount * 100),
      taxCents: Math.round(parsed.data.taxAmount * 100),
      status: parsed.data.status,
      notes: parsed.data.notes,
    });

    setVendorName("");
    setAmount("");
    setNotes("");
    setErrors({});
    toast.success(isFr ? "Dépense ajoutée." : "Expense added.");
  };

  return (
    <DashboardShell title={dict.nav.expenses}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] lg:col-span-4"
        >
          <h2 className="text-base font-bold text-text-primary">
            {dict.topbar.createExpense}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-text-secondary">
              {isFr ? "Fournisseur *" : "Vendor *"}
            </label>
            <input
              type="text"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="Ex: Stripe / AWS"
              className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
            />
            {errors.vendorName && (
              <p className="mt-1 text-xs text-status-overdue">
                {errors.vendorName}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Catégorie" : "Category"}
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as DemoExpense["category"])
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              >
                <option value="SOFTWARE">Software</option>
                <option value="SUBCONTRACTING">Subcontracting</option>
                <option value="MARKETING">Marketing</option>
                <option value="OFFICE">Office</option>
                <option value="TAXES">Taxes</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Marché" : "Market"}
              </label>
              <select
                value={marketScope}
                onChange={(e) => setMarketScope(e.target.value as MarketCode)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              >
                <option value="FR">FR</option>
                <option value="EU">EU</option>
                <option value="US">US</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Montant TTC *" : "Amount *"}
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-status-overdue">
                  {errors.amount}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Dont TVA" : "Tax"}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Devise" : "Currency"}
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                Date
              </label>
              <input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isFr ? "Statut" : "Status"}
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "PAID" | "SCHEDULED")
                }
                className="mt-1 w-full rounded-xl border border-border-subtle bg-surface-frame px-3 py-2 text-sm"
              >
                <option value="PAID">{isFr ? "Payée" : "Paid"}</option>
                <option value="SCHEDULED">
                  {isFr ? "Planifiée" : "Scheduled"}
                </option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-avelonn-ink px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Ajouter la dépense" : "Add expense"}</span>
          </button>
        </form>

        <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
            <h2 className="text-base font-bold text-text-primary">
              {isFr ? "Dépenses enregistrées" : "Recorded expenses"}
            </h2>
            <span className="font-mono text-sm font-bold text-text-primary tabular-nums">
              Total EUR : {formatMoney(totalReportingCents, "EUR", locale)}
            </span>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title={dict.pilot.emptyTitle}
                description={dict.pilot.emptyDescription}
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border-subtle">
              {filteredExpenses.map((exp) => (
                <li
                  key={exp.id}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-text-primary">
                        {exp.vendorName}
                      </p>
                      <span className="rounded-full bg-surface-frame px-2 py-0.5 font-mono text-xs text-text-secondary">
                        {exp.category}
                      </span>
                      <span className="rounded-full border border-border-subtle px-2 py-0.5 font-mono text-xs text-text-secondary">
                        {exp.marketScope}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary">
                      {formatIsoDate(exp.expenseDate, locale)} · {exp.notes}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-text-primary tabular-nums">
                        {formatMoney(exp.amountCents, exp.currency, locale)}
                      </p>
                      {exp.currency !== "EUR" && (
                        <p className="font-mono text-xs text-text-secondary tabular-nums">
                          {formatMoney(exp.reportingAmountCents, "EUR", locale)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeExpense(exp.id);
                        toast.info(isFr ? "Dépense supprimée." : "Deleted.");
                      }}
                      className="rounded-lg p-1.5 text-status-overdue hover:bg-status-overdue-bg"
                      aria-label="Delete expense"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
