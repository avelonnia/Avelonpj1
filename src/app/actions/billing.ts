"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { evaluateCompliance } from "@/lib/billing/compliance";
import { computeDocumentTotals } from "@/lib/billing/money";
import {
  clientFormSchema,
  documentEditorSchema,
  paymentFormSchema,
} from "@/lib/schemas";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

function revalidateBillingViews() {
  revalidateTag("documents", "max");
  revalidateTag("clients", "max");
  revalidatePath("/dashboard");
  revalidatePath("/invoices");
  revalidatePath("/quotes");
  revalidatePath("/clients");
}

export async function createClientAction(rawInput: unknown) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) return { error: "Unauthorized" };

  const parsed = clientFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation error" };
  }

  const d = parsed.data;
  const emailCc = d.emailCcRaw
    ? d.emailCcRaw
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean)
    : [];
  const tags = d.tagsRaw
    ? d.tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const { data, error } = await ctx.supabase
    .from("clients")
    .insert({
      org_id: ctx.orgId,
      client_type: d.clientType,
      display_name: d.displayName,
      legal_name: d.legalName || d.displayName,
      contact_name: d.contactName || null,
      email_primary: d.emailPrimary,
      email_cc: emailCc,
      phone: d.phone || null,
      country_code: d.countryCode,
      country_iso: d.countryIso,
      billing_address_json: d.billingAddress,
      siren: d.siren || null,
      vat_number: d.vatNumber || null,
      tax_id: d.taxId || null,
      default_currency: d.currency,
      locale: d.locale,
      payment_terms_days: d.paymentTermsDays,
      reminders_enabled: d.remindersEnabled,
      tags,
      internal_notes: d.internalNotes || null,
    })
    .select("*")
    .single();

  if (error) {
    console.error("createClientAction error:", error);
    return { error: "Unable to create client" };
  }

  revalidateBillingViews();
  return { data };
}

export async function saveDraftDocumentAction(
  rawInput: unknown,
  existingId?: string
) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) return { error: "Unauthorized" };

  const parsed = documentEditorSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation error" };
  }

  const d = parsed.data;
  const { data: client } = await ctx.supabase
    .from("clients")
    .select("id, country_code, locale")
    .eq("id", d.clientId)
    .eq("org_id", ctx.orgId)
    .maybeSingle();

  if (!client) {
    return { error: "Client not found" };
  }

  const { data: org } = await ctx.supabase
    .from("organizations")
    .select("reporting_currency")
    .eq("id", ctx.orgId)
    .single();

  const fxRateMicro = Math.max(1, Math.round(d.fxRate * 1_000_000));
  const lineInputs = d.lines.map((l) => ({
    quantityMilli: Math.max(1, Math.round(l.quantity * 1000)),
    unitPriceCents: Math.max(0, Math.round(l.unitPrice * 100)),
    discountBps: Math.round(l.discountPercent * 100),
    taxRateBps: Math.round(l.taxRatePercent * 100),
    lineType: l.lineType,
  }));

  const totals = computeDocumentTotals(lineInputs, d.taxRegime, fxRateMicro);

  const payload = {
    org_id: ctx.orgId,
    client_id: d.clientId,
    doc_type: d.docType,
    operation_nature: d.operationNature,
    status: "DRAFT",
    locale: client.locale,
    market_scope: client.country_code,
    po_number: d.poNumber || null,
    issue_date: d.issueDate,
    due_date: d.dueDate,
    quote_valid_until: d.quoteValidUntil,
    service_or_delivery_date: d.serviceOrDeliveryDate,
    currency: d.currency,
    subtotal_cents: totals.subtotalCents,
    discount_cents: totals.discountCents,
    tax_total_cents: totals.taxTotalCents,
    total_cents: totals.totalCents,
    reporting_currency: org?.reporting_currency ?? "EUR",
    fx_rate_micro: fxRateMicro,
    reporting_total_cents: totals.reportingTotalCents,
    tax_regime: d.taxRegime,
    vat_on_debits: d.vatOnDebits,
    shipping_address_json: d.hasDistinctShippingAddress
      ? d.shippingAddress ?? null
      : null,
    tax_breakdown_json: totals.taxBreakdown,
    public_notes: d.publicNotes || null,
    internal_notes: d.internalNotes || null,
    created_by: ctx.userId,
  };

  let docId = existingId;
  if (docId) {
    const { error: updateErr } = await ctx.supabase
      .from("documents")
      .update(payload)
      .eq("id", docId)
      .eq("org_id", ctx.orgId)
      .is("locked_at", null);
    if (updateErr) {
      console.error("saveDraftDocumentAction update error:", updateErr);
      return { error: "Unable to update draft document" };
    }
    await ctx.supabase.from("document_lines").delete().eq("document_id", docId);
  } else {
    const { data: inserted, error: insertErr } = await ctx.supabase
      .from("documents")
      .insert(payload)
      .select("id")
      .single();
    if (insertErr || !inserted) {
      console.error("saveDraftDocumentAction insert error:", insertErr);
      return { error: "Unable to create draft document" };
    }
    docId = inserted.id;
  }

  const linesToInsert = d.lines.map((l, idx) => {
    const computed = totals.lines[idx];
    return {
      document_id: docId,
      org_id: ctx.orgId,
      catalog_item_id: l.catalogItemId ?? null,
      sort_order: idx,
      line_type: l.lineType,
      description: l.description,
      quantity_milli: lineInputs[idx].quantityMilli,
      unit: l.unit,
      unit_price_cents: lineInputs[idx].unitPriceCents,
      discount_bps: lineInputs[idx].discountBps,
      tax_rate_bps: computed?.effectiveTaxBps ?? 0,
      line_subtotal_cents: computed?.lineSubtotalCents ?? 0,
      line_tax_cents: computed?.lineTaxCents ?? 0,
      line_total_cents: computed?.lineTotalCents ?? 0,
    };
  });

  const { error: linesErr } = await ctx.supabase
    .from("document_lines")
    .insert(linesToInsert);

  if (linesErr) {
    console.error("saveDraftDocumentAction lines error:", linesErr);
    return { error: "Unable to save document lines" };
  }

  revalidateBillingViews();
  return { id: docId };
}

export async function issueDocumentAction(documentId: string) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) return { error: "Unauthorized" };

  const idParsed = z.string().uuid().safeParse(documentId);
  if (!idParsed.success) return { error: "Invalid document ID" };

  const { data: doc } = await ctx.supabase
    .from("documents")
    .select("*, clients(*), document_lines(*)")
    .eq("id", idParsed.data)
    .eq("org_id", ctx.orgId)
    .single();

  const { data: org } = await ctx.supabase
    .from("organizations")
    .select("*")
    .eq("id", ctx.orgId)
    .single();

  if (!doc || !org || !doc.clients) {
    return { error: "Document or organization not found" };
  }

  const compliance = evaluateCompliance({
    org: {
      countryCode: org.country_code,
      siren: org.siren,
      siret: org.siret,
      vatNumber: org.vat_number,
      ein: org.ein,
      legalForm: org.legal_form,
      shareCapitalCents: org.share_capital_cents,
      latePenaltyRateBps: org.late_penalty_rate_bps,
      recoveryIndemnityEnabled: org.recovery_indemnity_enabled,
      earlyPaymentDiscountNote: org.early_payment_discount_note,
    },
    client: {
      countryCode: doc.clients.country_code,
      clientType: doc.clients.client_type,
      siren: doc.clients.siren,
      vatNumber: doc.clients.vat_number,
      taxId: doc.clients.tax_id,
      paymentTermsDays: doc.clients.payment_terms_days,
    },
    document: {
      docType: doc.doc_type,
      operationNature: doc.operation_nature,
      taxRegime: doc.tax_regime,
      vatOnDebits: doc.vat_on_debits,
      locale: doc.locale,
      lineCount: Array.isArray(doc.document_lines)
        ? doc.document_lines.length
        : 0,
      hasDistinctShippingAddress: Boolean(doc.shipping_address_json),
      shippingAddressLine1: doc.shipping_address_json?.line1,
      poNumber: doc.po_number,
    },
  });

  if (!compliance.isValidForIssue) {
    return {
      error:
        compliance.blocking[0]?.messageFr ??
        "Document does not meet legal compliance requirements",
    };
  }

  const bank = (org.bank_details_json ?? {}) as Record<string, string | null>;
  const paymentInstructions =
    doc.clients.country_code === "US"
      ? `ACH Routing ${bank.ach_routing ?? ""} · Account ${bank.ach_account ?? ""}`
      : `IBAN ${bank.iban ?? ""} · BIC ${bank.bic ?? ""}`;

  const { data: issued, error: rpcErr } = await ctx.supabase.rpc(
    "issue_document",
    {
      p_document_id: idParsed.data,
      p_legal_footer: compliance.legalFooter,
      p_payment_instructions: paymentInstructions,
    }
  );

  if (rpcErr) {
    console.error("issue_document RPC error:", rpcErr);
    return { error: "Unable to issue document" };
  }

  revalidateBillingViews();
  return { data: issued };
}

export async function recordPaymentAction(
  documentId: string,
  rawInput: unknown
) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) return { error: "Unauthorized" };

  const idParsed = z.string().uuid().safeParse(documentId);
  const parsed = paymentFormSchema.safeParse(rawInput);
  if (!idParsed.success || !parsed.success) {
    return { error: "Invalid payment input" };
  }

  const amountCents = Math.round(parsed.data.amount * 100);
  const { data, error } = await ctx.supabase.rpc("record_payment", {
    p_document_id: idParsed.data,
    p_amount_cents: amountCents,
    p_payment_date: parsed.data.paymentDate,
    p_method: parsed.data.method,
    p_reference: parsed.data.reference || null,
    p_note: parsed.data.note || null,
  });

  if (error) {
    console.error("record_payment RPC error:", error);
    return { error: "Unable to record payment" };
  }

  revalidateBillingViews();
  return { data };
}

export async function convertQuoteAction(
  quoteId: string,
  isDeposit = false,
  depositBps = 10000
) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) return { error: "Unauthorized" };

  const idParsed = z.string().uuid().safeParse(quoteId);
  if (!idParsed.success) return { error: "Invalid quote ID" };

  const { data, error } = await ctx.supabase.rpc("convert_quote_to_invoice", {
    p_quote_id: idParsed.data,
    p_is_deposit: isDeposit,
    p_deposit_bps: depositBps,
  });

  if (error) {
    console.error("convert_quote_to_invoice RPC error:", error);
    return { error: "Unable to convert quote" };
  }

  revalidateBillingViews();
  return { data };
}
