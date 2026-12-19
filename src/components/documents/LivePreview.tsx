"use client";

import React from "react";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney, formatPercent } from "@/lib/billing/money";
import type { DocumentViewModel } from "@/lib/billing/view-model";
import { DocumentTripleBadge } from "./DocumentTripleBadge";

export function LivePreview({ vm }: { vm: DocumentViewModel }) {
  const isFr = vm.locale === "fr";

  const labels = {
    draftWatermark: isFr ? "BROUILLON NON NUMÉROTÉ" : "UNNUMBERED DRAFT",
    issueDate: isFr ? "Date d'émission" : "Issue date",
    dueDate: isFr ? "Échéance" : "Due date",
    validUntil: isFr ? "Valable jusqu'au" : "Valid until",
    serviceDate: isFr ? "Date prestation / livraison" : "Delivery / service date",
    billTo: isFr ? "Client" : "Bill to",
    shipTo: isFr ? "Adresse de livraison" : "Ship to",
    description: isFr ? "Désignation" : "Description",
    qty: isFr ? "Qté" : "Qty",
    unitPrice: isFr ? "PU HT" : "Unit price",
    tax: isFr ? "Taxe" : "Tax",
    totalHt: isFr ? "Total HT" : "Subtotal",
    subtotal: isFr ? "Sous-total HT" : "Subtotal",
    taxLabel: vm.marketScope === "US" ? "Sales Tax" : isFr ? "TVA" : "VAT",
    totalTtc: isFr ? "Total TTC" : "Total",
    paid: isFr ? "Déjà réglé" : "Amount paid",
    balanceDue: isFr ? "Net à payer" : "Balance due",
    notes: isFr ? "Notes & conditions" : "Notes & terms",
    payment: isFr ? "Instructions de paiement" : "Payment instructions",
  };

  return (
    <article className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-[var(--shadow-card)] sm:p-7">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-avelonn-violet text-xs font-bold text-white">
              A
            </span>
            <div>
              <h3 className="text-base font-bold text-text-primary">
                {vm.seller.legalName}
              </h3>
              {vm.seller.legalForm && (
                <p className="text-xs text-text-secondary">
                  {vm.seller.legalForm}
                  {vm.seller.shareCapitalCents
                    ? ` · Capital ${formatMoney(vm.seller.shareCapitalCents, "EUR", vm.locale)}`
                    : ""}
                  {vm.seller.rcsCity ? ` · RCS ${vm.seller.rcsCity}` : ""}
                </p>
              )}
            </div>
          </div>
          <div className="mt-3 space-y-0.5 text-xs text-text-secondary">
            <p>{vm.seller.address.line1}</p>
            <p>
              {vm.seller.address.postalCode} {vm.seller.address.city},{" "}
              {vm.seller.address.country}
            </p>
            {vm.seller.siren && (
              <p className="font-mono">
                SIREN {vm.seller.siren}
                {vm.seller.vatNumber ? ` · TVA ${vm.seller.vatNumber}` : ""}
              </p>
            )}
            {vm.marketScope === "US" && vm.seller.ein && (
              <p className="font-mono">EIN {vm.seller.ein}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className="font-mono text-lg font-bold tracking-tight text-avelonn-ink">
            {vm.docNumber ?? labels.draftWatermark}
          </span>
          <DocumentTripleBadge
            docType={vm.docType}
            operationNature={vm.operationNature}
            status={vm.status}
            balanceDueCents={vm.balanceDueCents}
            currency={vm.currency}
          />
          {vm.poNumber && (
            <span className="font-mono text-xs text-text-secondary">
              PO: {vm.poNumber}
            </span>
          )}
        </div>
      </div>

      {/* Buyer + Dates */}
      <div className="mt-5 grid grid-cols-1 gap-5 border-b border-border-subtle pb-5 sm:grid-cols-2">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              {labels.billTo}
            </p>
            <p className="mt-1 text-sm font-bold text-text-primary">
              {vm.buyer.legalName}
            </p>
            <p className="text-xs text-text-secondary">
              {vm.buyer.billingAddress.line1}
            </p>
            <p className="text-xs text-text-secondary">
              {vm.buyer.billingAddress.postalCode} {vm.buyer.billingAddress.city}
              {vm.buyer.billingAddress.state
                ? `, ${vm.buyer.billingAddress.state}`
                : ""}{" "}
              · {vm.buyer.billingAddress.country}
            </p>
            {vm.buyer.siren && (
              <p className="mt-1 font-mono text-xs text-text-secondary">
                SIREN {vm.buyer.siren}
              </p>
            )}
            {vm.buyer.vatNumber && (
              <p className="font-mono text-xs text-text-secondary">
                VAT {vm.buyer.vatNumber}
              </p>
            )}
            {vm.buyer.taxId && (
              <p className="font-mono text-xs text-text-secondary">
                Tax ID {vm.buyer.taxId}
              </p>
            )}
          </div>

          {vm.buyer.shippingAddress && (
            <div className="rounded-xl bg-surface-frame p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {labels.shipTo}
              </p>
              <p className="mt-1 text-xs text-text-primary">
                {vm.buyer.shippingAddress.line1}
              </p>
              <p className="text-xs text-text-secondary">
                {vm.buyer.shippingAddress.postalCode}{" "}
                {vm.buyer.shippingAddress.city} ·{" "}
                {vm.buyer.shippingAddress.country}
              </p>
            </div>
          )}
        </div>

        <dl className="space-y-2 rounded-xl bg-surface-frame p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-text-secondary">{labels.issueDate}</dt>
            <dd className="font-mono font-semibold text-text-primary tabular-nums">
              {formatIsoDate(vm.issueDate, vm.locale)}
            </dd>
          </div>
          {vm.serviceOrDeliveryDate && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">{labels.serviceDate}</dt>
              <dd className="font-mono font-semibold text-text-primary tabular-nums">
                {formatIsoDate(vm.serviceOrDeliveryDate, vm.locale)}
              </dd>
            </div>
          )}
          {vm.dueDate && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">{labels.dueDate}</dt>
              <dd className="font-mono font-semibold text-text-primary tabular-nums">
                {formatIsoDate(vm.dueDate, vm.locale)}
              </dd>
            </div>
          )}
          {vm.quoteValidUntil && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-text-secondary">{labels.validUntil}</dt>
              <dd className="font-mono font-semibold text-text-primary tabular-nums">
                {formatIsoDate(vm.quoteValidUntil, vm.locale)}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Line Items */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-subtle text-text-secondary">
              <th className="py-2 pr-3 font-semibold">{labels.description}</th>
              <th className="py-2 pr-3 text-right font-semibold">{labels.qty}</th>
              <th className="py-2 pr-3 text-right font-semibold">
                {labels.unitPrice}
              </th>
              <th className="py-2 pr-3 text-right font-semibold">{labels.tax}</th>
              <th className="py-2 text-right font-semibold">{labels.totalHt}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {vm.lines.map((line) => (
              <tr key={line.id}>
                <td className="py-2.5 pr-3">
                  <p className="font-medium text-text-primary">
                    {line.description}
                  </p>
                  <span className="text-xs text-text-secondary">
                    {line.lineType === "GOODS"
                      ? isFr
                        ? "Biens"
                        : "Goods"
                      : "Services"}
                    {line.discountBps > 0
                      ? ` · -${formatPercent(line.discountBps, vm.locale, { isBps: true })}`
                      : ""}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-right font-mono text-text-primary tabular-nums">
                  {line.quantityMilli / 1000} {line.unit}
                </td>
                <td className="py-2.5 pr-3 text-right font-mono text-text-primary tabular-nums">
                  {formatMoney(line.unitPriceCents, vm.currency, vm.locale)}
                </td>
                <td className="py-2.5 pr-3 text-right font-mono text-text-secondary tabular-nums">
                  {formatPercent(line.taxRateBps, vm.locale, { isBps: true })}
                </td>
                <td className="py-2.5 text-right font-mono font-semibold text-text-primary tabular-nums">
                  {formatMoney(line.lineSubtotalCents, vm.currency, vm.locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="mt-5 flex justify-end border-t border-border-subtle pt-4">
        <dl className="w-full max-w-xs space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">{labels.subtotal}</dt>
            <dd className="font-mono font-semibold text-text-primary tabular-nums">
              {formatMoney(vm.subtotalCents, vm.currency, vm.locale)}
            </dd>
          </div>
          {vm.taxBreakdown.map((entry) => (
            <div key={entry.rateBps} className="flex items-center justify-between">
              <dt className="text-text-secondary">
                {labels.taxLabel}{" "}
                {formatPercent(entry.rateBps, vm.locale, { isBps: true })}
              </dt>
              <dd className="font-mono text-text-primary tabular-nums">
                {formatMoney(entry.taxCents, vm.currency, vm.locale)}
              </dd>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-border-subtle pt-2 text-sm">
            <dt className="font-bold text-text-primary">{labels.totalTtc}</dt>
            <dd className="font-mono font-bold text-text-primary tabular-nums">
              {formatMoney(vm.totalCents, vm.currency, vm.locale)}
            </dd>
          </div>
          {vm.amountPaidCents > 0 && (
            <>
              <div className="flex items-center justify-between text-status-paid">
                <dt>{labels.paid}</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  -{formatMoney(vm.amountPaidCents, vm.currency, vm.locale)}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-avelonn-violet-soft px-3 py-2 text-sm font-bold text-avelonn-violet-deep">
                <dt>{labels.balanceDue}</dt>
                <dd className="font-mono tabular-nums">
                  {formatMoney(vm.balanceDueCents, vm.currency, vm.locale)}
                </dd>
              </div>
            </>
          )}
        </dl>
      </div>

      {/* Public notes + Payment + Legal footer */}
      <div className="mt-6 space-y-3 border-t border-border-subtle pt-4 text-xs text-text-secondary">
        {vm.publicNotes && (
          <div>
            <p className="font-semibold text-text-primary">{labels.notes}</p>
            <p className="mt-0.5 whitespace-pre-line">{vm.publicNotes}</p>
          </div>
        )}
        <div>
          <p className="font-semibold text-text-primary">{labels.payment}</p>
          <p className="mt-0.5 font-mono">{vm.paymentInstructions}</p>
        </div>
        {vm.legalFooter && (
          <p className="rounded-xl bg-surface-frame p-3 text-xs leading-relaxed text-text-secondary">
            {vm.legalFooter}
          </p>
        )}
      </div>
    </article>
  );
}
