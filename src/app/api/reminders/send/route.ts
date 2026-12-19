import { NextResponse } from "next/server";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { z } from "zod";
import { ReminderEmailTemplate } from "@/components/emails/ReminderEmailTemplate";
import { formatIsoDate } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { evaluateReminderGuards } from "@/lib/recover/guards";
import { renderReminderTemplate } from "@/lib/recover/templates";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { generatePortalToken } from "@/lib/security/tokens";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

const manualReminderSchema = z.object({
  documentId: z.string().uuid(),
  subject: z.string().trim().min(2).max(200).optional(),
  body: z.string().trim().min(5).max(4000).optional(),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await enforceRateLimit(
    "reminder",
    `${ctx.orgId}:${ctx.userId}:${ip}`
  );
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = manualReminderSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { data: doc } = await ctx.supabase
    .from("documents")
    .select("*, clients(*)")
    .eq("id", parsed.data.documentId)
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

  const cycleKey = `MANUAL_${new Date().toISOString().slice(0, 16)}`;
  const guardResult = evaluateReminderGuards({
    orgRemindersGlobalEnabled: true, // manual send overrides global switch, still enforces client/bounce/status/balance
    clientRemindersEnabled: doc.clients.reminders_enabled,
    clientEmailBounced: doc.clients.email_bounced,
    clientEmail: doc.clients.email_primary,
    docType: doc.doc_type,
    docLockedAt: doc.locked_at,
    docStatus: doc.status,
    balanceDueCents: doc.balance_due_cents,
    docRemindersPaused: doc.reminders_paused,
    cycleKey,
    existingCycleKeys: new Set(),
  });

  if (!guardResult.allowed) {
    return NextResponse.json(
      { error: "Reminder blocked by safety guard", reason: guardResult.skipReason },
      { status: 409 }
    );
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY not configured" },
      { status: 503 }
    );
  }

  const { token, tokenHash } = generatePortalToken();
  await ctx.supabase
    .from("documents")
    .update({
      public_token_hash: tokenHash,
      public_token_expires_at: new Date(
        Date.now() + 90 * 24 * 3600 * 1000
      ).toISOString(),
    })
    .eq("id", doc.id);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const portalUrl = `${appUrl}/p/invoice/${token}`;
  const amountFormatted = formatMoney(
    doc.balance_due_cents,
    doc.currency,
    doc.locale
  );

  const vars = {
    client_name: doc.clients.display_name,
    org_name: org.legal_name,
    doc_number: doc.doc_number ?? "",
    balance_due: amountFormatted,
    due_date: doc.due_date ? formatIsoDate(doc.due_date, doc.locale) : "",
    days_overdue: "0",
    portal_url: portalUrl,
    payment_instructions: doc.payment_instructions_snapshot ?? "",
    legal_late_notice: doc.legal_footer_snapshot ?? "",
  };

  const subject = renderReminderTemplate(
    parsed.data.subject ??
      (doc.locale === "fr"
        ? "Relance : facture {{doc_number}} ({{balance_due}})"
        : "Follow-up: invoice {{doc_number}} ({{balance_due}})"),
    vars,
    "text"
  );
  const bodyText = renderReminderTemplate(
    parsed.data.body ??
      (doc.locale === "fr"
        ? "Bonjour {{client_name}}, merci de bien vouloir consulter votre facture {{doc_number}} d'un solde de {{balance_due}}."
        : "Hello {{client_name}}, please review your invoice {{doc_number}} with balance due {{balance_due}}."),
    vars,
    "text"
  );

  const html = await render(
    ReminderEmailTemplate({
      locale: doc.locale,
      orgName: org.legal_name,
      subject,
      bodyText,
      docNumber: doc.doc_number ?? "",
      amountFormatted,
      portalUrl,
    })
  );

  const resend = new Resend(resendKey);
  const { data: sent, error: sendErr } = await resend.emails.send({
    from:
      process.env.RESEND_FROM_EMAIL ??
      "Avelonn <notifications@mail.avelonn.com>",
    to: [doc.clients.email_primary],
    replyTo: org.reply_to_email ?? undefined,
    subject,
    html,
    text: `${bodyText}\n\n${portalUrl}`,
  });

  if (sendErr) {
    console.error("Manual reminder send error:", sendErr);
    return NextResponse.json({ error: "Unable to send email" }, { status: 502 });
  }

  await ctx.supabase.from("reminder_logs").insert({
    org_id: ctx.orgId,
    document_id: doc.id,
    cycle_key: cycleKey,
    trigger_type: "MANUAL",
    recipient_email: doc.clients.email_primary,
    subject_rendered: subject,
    resend_message_id: sent?.id ?? null,
    status: "SENT",
    sent_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, messageId: sent?.id ?? null });
}
