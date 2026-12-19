import "server-only";
import {
  buildDocumentViewModel,
  type DocumentViewModel,
  type PostalAddress,
} from "@/lib/billing/view-model";
import { hashPortalToken } from "@/lib/security/tokens";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import {
  DEMO_CLIENTS,
  DEMO_DOCUMENTS,
  DEMO_ORGANIZATION,
} from "@/lib/mocks/demo-data";

export type PortalLookupResult =
  | {
      status: "OK";
      documentId: string;
      viewModel: DocumentViewModel;
      paymentLinkUrl: string | null;
      canRespondQuote: boolean;
    }
  | { status: "EXPIRED" }
  | { status: "NOT_FOUND" };

export async function loadPortalDocument(
  rawToken: string,
  expectedType: "QUOTE" | "INVOICE" | "ANY",
  options: { trackView?: boolean } = {}
): Promise<PortalLookupResult> {
  if (!rawToken || rawToken.length < 12 || rawToken.length > 256) {
    return { status: "NOT_FOUND" };
  }

  // Non-production local demo tokens for E2E verification without live Supabase
  if (
    !isSupabaseConfigured() &&
    process.env.NODE_ENV !== "production" &&
    process.env.AVELONN_LOCAL_DEMO === "1"
  ) {
    if (rawToken === "demo-expired-token-avelonn") {
      return { status: "EXPIRED" };
    }
    const demoDocId =
      rawToken === "demo-quote-alpen-token"
        ? "doc-dv-2026-0019"
        : rawToken === "demo-invoice-nordik-token"
          ? "doc-fa-2026-0041"
          : null;
    if (!demoDocId) return { status: "NOT_FOUND" };

    const doc = DEMO_DOCUMENTS.find((d) => d.id === demoDocId);
    const client = doc
      ? DEMO_CLIENTS.find((c) => c.id === doc.clientId)
      : undefined;
    if (!doc || !client) return { status: "NOT_FOUND" };

    if (expectedType === "QUOTE" && doc.docType !== "QUOTE") {
      return { status: "NOT_FOUND" };
    }
    if (
      expectedType === "INVOICE" &&
      doc.docType !== "INVOICE" &&
      doc.docType !== "DEPOSIT"
    ) {
      return { status: "NOT_FOUND" };
    }

    const vm = buildDocumentViewModel({
      id: doc.id,
      docType: doc.docType,
      docNumber: doc.docNumber,
      status: doc.status,
      locale: doc.locale,
      marketScope: doc.marketScope,
      operationNature: doc.operationNature,
      taxRegime: doc.taxRegime,
      vatOnDebits: doc.vatOnDebits,
      issueDate: doc.issueDate,
      dueDate: doc.dueDate,
      quoteValidUntil: doc.quoteValidUntil,
      serviceOrDeliveryDate: doc.serviceOrDeliveryDate,
      poNumber: doc.poNumber,
      currency: doc.currency,
      fxRateMicro: doc.fxRateMicro,
      reportingCurrency: DEMO_ORGANIZATION.reportingCurrency,
      amountPaidCents: doc.amountPaidCents,
      publicNotes: doc.publicNotes,
      hasDistinctShippingAddress: doc.hasDistinctShippingAddress,
      shippingAddress: doc.shippingAddress,
      paymentInstructions: `IBAN ${DEMO_ORGANIZATION.iban} · BIC ${DEMO_ORGANIZATION.bic}`,
      seller: {
        legalName: DEMO_ORGANIZATION.legalName,
        tradeName: DEMO_ORGANIZATION.tradeName,
        countryCode: DEMO_ORGANIZATION.countryCode,
        legalForm: DEMO_ORGANIZATION.legalForm,
        shareCapitalCents: DEMO_ORGANIZATION.shareCapitalCents,
        rcsCity: DEMO_ORGANIZATION.rcsCity,
        siren: DEMO_ORGANIZATION.siren,
        vatNumber: DEMO_ORGANIZATION.vatNumber,
        address: DEMO_ORGANIZATION.billingAddress,
        latePenaltyRateBps: DEMO_ORGANIZATION.latePenaltyRateBps,
        recoveryIndemnityEnabled: DEMO_ORGANIZATION.recoveryIndemnityEnabled,
        earlyPaymentDiscountNote: DEMO_ORGANIZATION.earlyPaymentDiscountNote,
      },
      buyer: {
        legalName: client.legalName,
        displayName: client.displayName,
        emailPrimary: client.emailPrimary,
        countryCode: client.countryCode,
        clientType: client.clientType,
        siren: client.siren,
        vatNumber: client.vatNumber,
        taxId: client.taxId,
        billingAddress: client.billingAddress,
        paymentTermsDays: client.paymentTermsDays,
      },
      lines: doc.lines,
    });

    return {
      status: "OK",
      documentId: doc.id,
      viewModel: vm,
      paymentLinkUrl: DEMO_ORGANIZATION.paymentLinkUrl,
      canRespondQuote:
        doc.docType === "QUOTE" &&
        ["ISSUED", "SENT", "VIEWED"].includes(doc.status),
    };
  }

  if (!isSupabaseConfigured()) {
    return { status: "NOT_FOUND" };
  }

  const tokenHash = hashPortalToken(rawToken);
  const admin = createSupabaseAdminClient();

  // Explicit column projection strictly excluding internal_notes & w9_storage_path
  const { data: doc } = await admin
    .from("documents")
    .select(
      `
      id, org_id, client_id, doc_type, doc_number, operation_nature, status,
      locale, market_scope, po_number, issue_date, service_or_delivery_date,
      due_date, quote_valid_until, currency, fx_rate_micro, reporting_currency,
      amount_paid_cents, tax_regime, vat_on_debits, org_snapshot_json,
      client_snapshot_json, shipping_address_json, legal_footer_snapshot,
      payment_instructions_snapshot, public_notes, locked_at, view_count,
      viewed_at, public_token_expires_at,
      document_lines(id, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps)
    `
    )
    .eq("public_token_hash", tokenHash)
    .not("locked_at", "is", null)
    .maybeSingle();

  if (!doc) {
    return { status: "NOT_FOUND" };
  }

  if (
    doc.public_token_expires_at &&
    new Date(doc.public_token_expires_at).getTime() < Date.now()
  ) {
    return { status: "EXPIRED" };
  }

  if (expectedType === "QUOTE" && doc.doc_type !== "QUOTE") {
    return { status: "NOT_FOUND" };
  }
  if (
    expectedType === "INVOICE" &&
    doc.doc_type !== "INVOICE" &&
    doc.doc_type !== "DEPOSIT"
  ) {
    return { status: "NOT_FOUND" };
  }

  if (options.trackView) {
    const nextStatus =
      doc.status === "ISSUED" || doc.status === "SENT" ? "VIEWED" : doc.status;
    await admin
      .from("documents")
      .update({
        viewed_at: doc.viewed_at ?? new Date().toISOString(),
        view_count: (doc.view_count ?? 0) + 1,
        status: nextStatus,
      })
      .eq("id", doc.id);
  }

  const orgSnap = (doc.org_snapshot_json ?? {}) as Record<string, unknown>;
  const clientSnap = (doc.client_snapshot_json ?? {}) as Record<string, unknown>;
  const bank = (orgSnap.bank_details_json as Record<string, string> | undefined) ?? {};

  const vm = buildDocumentViewModel({
    id: doc.id,
    docType: doc.doc_type,
    docNumber: doc.doc_number,
    status: doc.status,
    locale: doc.locale,
    marketScope: doc.market_scope,
    operationNature: doc.operation_nature,
    taxRegime: doc.tax_regime,
    vatOnDebits: doc.vat_on_debits,
    issueDate: doc.issue_date,
    dueDate: doc.due_date,
    quoteValidUntil: doc.quote_valid_until,
    serviceOrDeliveryDate: doc.service_or_delivery_date,
    poNumber: doc.po_number,
    currency: doc.currency,
    fxRateMicro: doc.fx_rate_micro,
    reportingCurrency: doc.reporting_currency,
    amountPaidCents: doc.amount_paid_cents,
    publicNotes: doc.public_notes ?? "",
    hasDistinctShippingAddress: Boolean(doc.shipping_address_json),
    shippingAddress: doc.shipping_address_json as PostalAddress | null,
    paymentInstructions:
      doc.payment_instructions_snapshot ??
      `IBAN ${bank.iban ?? ""} · BIC ${bank.bic ?? ""}`,
    seller: {
      legalName: String(orgSnap.legal_name ?? ""),
      tradeName: (orgSnap.trade_name as string | undefined) ?? undefined,
      countryCode: (orgSnap.country_code as "FR" | "EU" | "US") ?? "FR",
      legalForm: (orgSnap.legal_form as string | undefined) ?? undefined,
      shareCapitalCents:
        (orgSnap.share_capital_cents as number | null | undefined) ?? null,
      rcsCity: (orgSnap.rcs_city as string | undefined) ?? undefined,
      siren: (orgSnap.siren as string | undefined) ?? undefined,
      vatNumber: (orgSnap.vat_number as string | undefined) ?? undefined,
      ein: (orgSnap.ein as string | undefined) ?? undefined,
      address: (orgSnap.billing_address_json as PostalAddress) ?? {
        line1: "",
        postalCode: "",
        city: "",
        country: "France",
      },
      latePenaltyRateBps: Number(orgSnap.late_penalty_rate_bps ?? 1000),
      recoveryIndemnityEnabled: Boolean(
        orgSnap.recovery_indemnity_enabled ?? true
      ),
      earlyPaymentDiscountNote:
        (orgSnap.early_payment_discount_note as string | null) ?? null,
    },
    buyer: {
      legalName: String(
        clientSnap.legal_name ?? clientSnap.display_name ?? ""
      ),
      displayName: String(clientSnap.display_name ?? ""),
      emailPrimary: String(clientSnap.email_primary ?? ""),
      countryCode: (clientSnap.country_code as "FR" | "EU" | "US") ?? "FR",
      clientType: (clientSnap.client_type as "B2B" | "B2C") ?? "B2B",
      siren: (clientSnap.siren as string | undefined) ?? undefined,
      vatNumber: (clientSnap.vat_number as string | undefined) ?? undefined,
      taxId: (clientSnap.tax_id as string | undefined) ?? undefined,
      billingAddress: (clientSnap.billing_address_json as PostalAddress) ?? {
        line1: "",
        postalCode: "",
        city: "",
        country: "France",
      },
      paymentTermsDays: Number(clientSnap.payment_terms_days ?? 30),
    },
    lines: Array.isArray(doc.document_lines)
      ? doc.document_lines.map((l: Record<string, unknown>) => ({
          id: String(l.id),
          lineType: (l.line_type as "GOODS" | "SERVICES") ?? "SERVICES",
          description: String(l.description ?? ""),
          quantityMilli: Number(l.quantity_milli ?? 1000),
          unit: String(l.unit ?? "unit"),
          unitPriceCents: Number(l.unit_price_cents ?? 0),
          discountBps: Number(l.discount_bps ?? 0),
          taxRateBps: Number(l.tax_rate_bps ?? 0),
        }))
      : [],
  });

  return {
    status: "OK",
    documentId: doc.id,
    viewModel: vm,
    paymentLinkUrl: (orgSnap.payment_link_url as string | null) ?? null,
    canRespondQuote:
      doc.doc_type === "QUOTE" &&
      ["ISSUED", "SENT", "VIEWED"].includes(doc.status),
  };
}
