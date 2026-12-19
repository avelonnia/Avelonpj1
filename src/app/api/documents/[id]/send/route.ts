import { NextResponse } from "next/server";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { z } from "zod";
import { ReminderEmailTemplate } from "@/components/emails/ReminderEmailTemplate";
import { formatMoney } from "@/lib/billing/money";
import {
  buildDocumentViewModel,
  type PostalAddress,
} from "@/lib/billing/view-model";
import { renderDocumentPdfBuffer } from "@/lib/pdf/render-document-pdf";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { generatePortalToken } from "@/lib/security/tokens";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await enforceRateLimit("send", `${ctx.orgId}:${ctx.userId}:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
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

  if (!doc.locked_at || !doc.doc_number) {
    return NextResponse.json(
      { error: "Document must be finalized before sending" },
      { status: 400 }
    );
  }

  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "Avelonn <notifications@mail.avelonn.com>";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!resendKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not configured" },
      { status: 503 }
    );
  }

  const { token, tokenHash } = generatePortalToken();
  const expiresAt = new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString();

  await ctx.supabase
    .from("documents")
    .update({
      public_token_hash: tokenHash,
      public_token_expires_at: expiresAt,
      status: doc.status === "ISSUED" ? "SENT" : doc.status,
      sent_at: doc.sent_at ?? new Date().toISOString(),
    })
    .eq("id", doc.id);

  const portalSegment = doc.doc_type === "QUOTE" ? "quote" : "invoice";
  const portalUrl = `${appUrl}/p/${portalSegment}/${token}`;
  const isFr = doc.locale === "fr";
  const subject = isFr
    ? `Votre document ${doc.doc_number} — ${org.legal_name}`
    : `Your document ${doc.doc_number} — ${org.legal_name}`;
  const amountFormatted = formatMoney(doc.total_cents, doc.currency, doc.locale);

  const bank = (org.bank_details_json ?? {}) as Record<string, string>;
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
    shippingAddress: doc.shipping_address_json as PostalAddress | null,
    hasDistinctShippingAddress: Boolean(doc.shipping_address_json),
    paymentInstructions:
      doc.payment_instructions_snapshot ??
      `IBAN ${bank.iban ?? ""} · BIC ${bank.bic ?? ""}`,
    seller: {
      legalName: org.legal_name,
      countryCode: org.country_code,
      address: org.billing_address_json as PostalAddress,
      siren: org.siren,
      vatNumber: org.vat_number,
      ein: org.ein,
      latePenaltyRateBps: org.late_penalty_rate_bps,
      recoveryIndemnityEnabled: org.recovery_indemnity_enabled,
    },
    buyer: {
      legalName: doc.clients.legal_name ?? doc.clients.display_name,
      displayName: doc.clients.display_name,
      emailPrimary: doc.clients.email_primary,
      countryCode: doc.clients.country_code,
      clientType: doc.clients.client_type,
      siren: doc.clients.siren,
      vatNumber: doc.clients.vat_number,
      taxId: doc.clients.tax_id,
      billingAddress: doc.clients.billing_address_json as PostalAddress,
      paymentTermsDays: doc.clients.payment_terms_days,
    },
    lines: (doc.document_lines ?? []).map((l: Record<string, unknown>) => ({
      id: String(l.id),
      lineType: (l.line_type as "GOODS" | "SERVICES") ?? "SERVICES",
      description: String(l.description ?? ""),
      quantityMilli: Number(l.quantity_milli ?? 1000),
      unit: String(l.unit ?? "unit"),
      unitPriceCents: Number(l.unit_price_cents ?? 0),
      discountBps: Number(l.discount_bps ?? 0),
      taxRateBps: Number(l.tax_rate_bps ?? 0),
    })),
  });

  const pdfBytes = await renderDocumentPdfBuffer(vm);
  const bodyText = isFr
    ? `Bonjour ${doc.clients.display_name},\n\nVeuillez trouver ci-joint votre document ${doc.doc_number} d'un montant de ${amountFormatted}.`
    : `Hello ${doc.clients.display_name},\n\nPlease find attached your document ${doc.doc_number} for ${amountFormatted}.`;

  const html = await render(
    ReminderEmailTemplate({
      locale: doc.locale,
      orgName: org.legal_name,
      subject,
      bodyText,
      docNumber: doc.doc_number,
      amountFormatted,
      portalUrl,
    })
  );

  const resend = new Resend(resendKey);
  const { data: sent, error: sendErr } = await resend.emails.send({
    from: fromEmail,
    to: [doc.clients.email_primary],
    cc: Array.isArray(doc.clients.email_cc) ? doc.clients.email_cc : undefined,
    replyTo: org.reply_to_email ?? undefined,
    subject,
    html,
    text: `${bodyText}\n\n${portalUrl}`,
    attachments: [
      {
        filename: `${doc.doc_number}.pdf`,
        content: Buffer.from(pdfBytes),
      },
    ],
  });

  if (sendErr) {
    console.error("Resend document send error:", sendErr);
    return NextResponse.json(
      { error: "Unable to send email" },
      { status: 502 }
    );
  }

  await ctx.supabase.from("reminder_logs").insert({
    org_id: ctx.orgId,
    document_id: doc.id,
    cycle_key: `INITIAL_SEND_${new Date().toISOString()}`,
    trigger_type: "INITIAL_SEND",
    recipient_email: doc.clients.email_primary,
    cc_emails: doc.clients.email_cc ?? [],
    subject_rendered: subject,
    resend_message_id: sent?.id ?? null,
    status: "SENT",
    sent_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, messageId: sent?.id ?? null });
}
