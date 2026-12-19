import React from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney, formatPercent } from "@/lib/billing/money";
import type { DocumentViewModel } from "@/lib/billing/view-model";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 9.5,
    fontFamily: "Helvetica",
    color: "#141720",
    backgroundColor: "#FFFFFF",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#E6E8F0",
    paddingBottom: 14,
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#111318",
  },
  mutedText: {
    fontSize: 8.5,
    color: "#5C6475",
    marginTop: 2,
  },
  docNumber: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#5B46F6",
    textAlign: "right",
  },
  badgeLine: {
    fontSize: 8.5,
    color: "#4332C8",
    marginTop: 4,
    textAlign: "right",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 16,
  },
  colHalf: {
    width: "48%",
  },
  sectionLabel: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#5C6475",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  buyerName: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  dateBox: {
    backgroundColor: "#F4F5F9",
    padding: 10,
    borderRadius: 6,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E6E8F0",
    paddingBottom: 6,
    marginBottom: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    color: "#5C6475",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E6E8F0",
    paddingVertical: 6,
  },
  colDesc: { width: "44%", paddingRight: 6 },
  colQty: { width: "14%", textAlign: "right", paddingRight: 6 },
  colPu: { width: "16%", textAlign: "right", paddingRight: 6 },
  colTax: { width: "10%", textAlign: "right", paddingRight: 6 },
  colTotal: { width: "16%", textAlign: "right" },
  totalsWrap: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 12,
  },
  totalsBox: {
    width: "46%",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2.5,
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#141720",
    marginTop: 4,
    paddingTop: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 10.5,
  },
  footerBox: {
    marginTop: 18,
    borderTopWidth: 1,
    borderTopColor: "#E6E8F0",
    paddingTop: 10,
  },
  legalBox: {
    marginTop: 8,
    backgroundColor: "#F4F5F9",
    padding: 8,
    borderRadius: 4,
    fontSize: 8,
    color: "#5C6475",
    lineHeight: 1.4,
  },
});

export function InvoicePdfTemplate({ vm }: { vm: DocumentViewModel }) {
  const isFr = vm.locale === "fr";
  const docTypeLabel =
    vm.docType === "QUOTE"
      ? isFr
        ? "DEVIS"
        : "QUOTE"
      : vm.docType === "DEPOSIT"
        ? isFr
          ? "FACTURE D'ACOMPTE"
          : "DEPOSIT INVOICE"
        : vm.docType === "CREDIT_NOTE"
          ? isFr
            ? "AVOIR"
            : "CREDIT NOTE"
          : isFr
            ? "FACTURE"
            : "INVOICE";

  const natureLabel =
    vm.operationNature === "GOODS"
      ? isFr
        ? "Biens"
        : "Goods"
      : vm.operationNature === "MIXED"
        ? isFr
          ? "Mixte"
          : "Mixed"
        : "Services";

  return (
    <Document
      title={`${docTypeLabel} ${vm.docNumber ?? "BROUILLON"}`}
      author={vm.seller.legalName}
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brandTitle}>{vm.seller.legalName}</Text>
            {vm.seller.legalForm && (
              <Text style={styles.mutedText}>
                {vm.seller.legalForm}
                {vm.seller.shareCapitalCents
                  ? ` · Capital ${formatMoney(vm.seller.shareCapitalCents, "EUR", vm.locale)}`
                  : ""}
                {vm.seller.rcsCity ? ` · RCS ${vm.seller.rcsCity}` : ""}
              </Text>
            )}
            <Text style={styles.mutedText}>{vm.seller.address.line1}</Text>
            <Text style={styles.mutedText}>
              {vm.seller.address.postalCode} {vm.seller.address.city},{" "}
              {vm.seller.address.country}
            </Text>
            {vm.seller.siren && (
              <Text style={styles.mutedText}>
                SIREN {vm.seller.siren}
                {vm.seller.vatNumber ? ` · TVA ${vm.seller.vatNumber}` : ""}
              </Text>
            )}
            {vm.marketScope === "US" && vm.seller.ein && (
              <Text style={styles.mutedText}>EIN {vm.seller.ein}</Text>
            )}
          </View>

          <View>
            <Text style={styles.docNumber}>
              {vm.docNumber ??
                (isFr ? "BROUILLON NON NUMÉROTÉ" : "UNNUMBERED DRAFT")}
            </Text>
            <Text style={styles.badgeLine}>
              {docTypeLabel} · {natureLabel}
            </Text>
            {vm.poNumber && (
              <Text style={styles.mutedText}>PO: {vm.poNumber}</Text>
            )}
          </View>
        </View>

        {/* Buyer & Dates */}
        <View style={styles.metaRow}>
          <View style={styles.colHalf}>
            <Text style={styles.sectionLabel}>
              {isFr ? "Client" : "Bill to"}
            </Text>
            <Text style={styles.buyerName}>{vm.buyer.legalName}</Text>
            <Text style={styles.mutedText}>
              {vm.buyer.billingAddress.line1}
            </Text>
            <Text style={styles.mutedText}>
              {vm.buyer.billingAddress.postalCode}{" "}
              {vm.buyer.billingAddress.city} · {vm.buyer.billingAddress.country}
            </Text>
            {vm.buyer.siren && (
              <Text style={styles.mutedText}>SIREN {vm.buyer.siren}</Text>
            )}
            {vm.buyer.vatNumber && (
              <Text style={styles.mutedText}>VAT {vm.buyer.vatNumber}</Text>
            )}
            {vm.buyer.taxId && (
              <Text style={styles.mutedText}>Tax ID {vm.buyer.taxId}</Text>
            )}
            {vm.buyer.shippingAddress && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.sectionLabel}>
                  {isFr ? "Adresse de livraison" : "Ship to"}
                </Text>
                <Text style={styles.mutedText}>
                  {vm.buyer.shippingAddress.line1},{" "}
                  {vm.buyer.shippingAddress.postalCode}{" "}
                  {vm.buyer.shippingAddress.city}
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.colHalf, styles.dateBox]}>
            <View style={styles.dateRow}>
              <Text style={styles.mutedText}>
                {isFr ? "Date d'émission" : "Issue date"}
              </Text>
              <Text>{formatIsoDate(vm.issueDate, vm.locale)}</Text>
            </View>
            {vm.serviceOrDeliveryDate && (
              <View style={styles.dateRow}>
                <Text style={styles.mutedText}>
                  {isFr ? "Date prestation" : "Service date"}
                </Text>
                <Text>
                  {formatIsoDate(vm.serviceOrDeliveryDate, vm.locale)}
                </Text>
              </View>
            )}
            {vm.dueDate && (
              <View style={styles.dateRow}>
                <Text style={styles.mutedText}>
                  {isFr ? "Échéance" : "Due date"}
                </Text>
                <Text>{formatIsoDate(vm.dueDate, vm.locale)}</Text>
              </View>
            )}
            {vm.quoteValidUntil && (
              <View style={styles.dateRow}>
                <Text style={styles.mutedText}>
                  {isFr ? "Valable jusqu'au" : "Valid until"}
                </Text>
                <Text>{formatIsoDate(vm.quoteValidUntil, vm.locale)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Table Header */}
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>
            {isFr ? "Désignation" : "Description"}
          </Text>
          <Text style={styles.colQty}>{isFr ? "Qté" : "Qty"}</Text>
          <Text style={styles.colPu}>{isFr ? "PU HT" : "Unit price"}</Text>
          <Text style={styles.colTax}>{isFr ? "Taxe" : "Tax"}</Text>
          <Text style={styles.colTotal}>{isFr ? "Total HT" : "Subtotal"}</Text>
        </View>

        {/* Line Rows */}
        {vm.lines.map((line) => (
          <View key={line.id} style={styles.tableRow}>
            <View style={styles.colDesc}>
              <Text>{line.description}</Text>
              <Text style={styles.mutedText}>
                {line.lineType === "GOODS"
                  ? isFr
                    ? "Biens"
                    : "Goods"
                  : "Services"}
              </Text>
            </View>
            <Text style={styles.colQty}>
              {line.quantityMilli / 1000} {line.unit}
            </Text>
            <Text style={styles.colPu}>
              {formatMoney(line.unitPriceCents, vm.currency, vm.locale)}
            </Text>
            <Text style={styles.colTax}>
              {formatPercent(line.taxRateBps, vm.locale, { isBps: true })}
            </Text>
            <Text style={styles.colTotal}>
              {formatMoney(line.lineSubtotalCents, vm.currency, vm.locale)}
            </Text>
          </View>
        ))}

        {/* Totals */}
        <View style={styles.totalsWrap}>
          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text style={styles.mutedText}>
                {isFr ? "Sous-total HT" : "Subtotal"}
              </Text>
              <Text>
                {formatMoney(vm.subtotalCents, vm.currency, vm.locale)}
              </Text>
            </View>
            {vm.taxBreakdown.map((entry) => (
              <View key={entry.rateBps} style={styles.totalRow}>
                <Text style={styles.mutedText}>
                  {vm.marketScope === "US"
                    ? "Sales Tax"
                    : isFr
                      ? "TVA"
                      : "VAT"}{" "}
                  {formatPercent(entry.rateBps, vm.locale, { isBps: true })}
                </Text>
                <Text>
                  {formatMoney(entry.taxCents, vm.currency, vm.locale)}
                </Text>
              </View>
            ))}
            <View style={styles.grandTotalRow}>
              <Text>{isFr ? "Total TTC" : "Total"}</Text>
              <Text>{formatMoney(vm.totalCents, vm.currency, vm.locale)}</Text>
            </View>
            {vm.amountPaidCents > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.mutedText}>
                  {isFr ? "Net à payer" : "Balance due"}
                </Text>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>
                  {formatMoney(vm.balanceDueCents, vm.currency, vm.locale)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Footer (Public Notes + Payment + Legal Mentions) */}
        <View style={styles.footerBox}>
          {vm.publicNotes ? (
            <Text style={styles.mutedText}>{vm.publicNotes}</Text>
          ) : null}
          <Text style={[styles.mutedText, { marginTop: 4 }]}>
            {vm.paymentInstructions}
          </Text>
          {vm.legalFooter ? (
            <Text style={styles.legalBox}>{vm.legalFooter}</Text>
          ) : null}
        </View>
      </Page>
    </Document>
  );
}
