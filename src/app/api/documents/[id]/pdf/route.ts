import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildDocumentViewModel,
  type PostalAddress,
} from "@/lib/billing/view-model";
import { renderDocumentPdfBuffer } from "@/lib/pdf/render-document-pdf";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const idParsed = z.string().uuid().safeParse(id);
  if (!idParsed.success) {
    return NextResponse.json({ error: "Invalid document ID" }, { status: 400 });
  }

  const { data: doc } = await ctx.supabase
    .from("documents")
    .select("*, clients(*), document_lines(*)")
    .eq("id", idParsed.data)
    .eq("org_id", ctx.orgId)
    .maybeSingle();

  const { data: org } = await ctx.supabase
    .from("organizations")
    .select("*")
    .eq("id", ctx.orgId)
    .maybeSingle();

  if (!doc || !org || !doc.clients) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const orgSnap = (doc.org_snapshot_json ?? org) as Record<string, unknown>;
  const clientSnap = (doc.client_snapshot_json ?? doc.clients) as Record<
    string,
    unknown
  >;
  const bank = ((orgSnap.bank_details_json as Record<string, string>) ?? {});
  const paymentInstructions =
    doc.payment_instructions_snapshot ??
    (doc.clients.country_code === "US"
      ? `ACH Routing ${bank.ach_routing ?? ""} · Account ${bank.ach_account ?? ""}`
      : `IBAN ${bank.iban ?? ""} · BIC ${bank.bic ?? ""}`);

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
    paymentInstructions,
    seller: {
      legalName: String(orgSnap.legal_name ?? org.legal_name),
      tradeName: (orgSnap.trade_name as string | undefined) ?? undefined,
      countryCode: (orgSnap.country_code as "FR" | "EU" | "US") ?? "FR",
      legalForm: (orgSnap.legal_form as string | undefined) ?? undefined,
      shareCapitalCents:
        (orgSnap.share_capital_cents as number | null | undefined) ?? null,
      rcsCity: (orgSnap.rcs_city as string | undefined) ?? undefined,
      siren: (orgSnap.siren as string | undefined) ?? undefined,
      siret: (orgSnap.siret as string | undefined) ?? undefined,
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
      contactName: (clientSnap.contact_name as string | undefined) ?? undefined,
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

  const pdfBytes = await renderDocumentPdfBuffer(vm);
  const filename = `${(vm.docNumber ?? "draft").replace(/[^a-zA-Z0-9_-]/g, "")}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
