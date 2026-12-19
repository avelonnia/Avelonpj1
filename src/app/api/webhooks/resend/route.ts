import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const resendWebhookEventSchema = z.object({
  type: z.string(),
  data: z
    .object({
      email_id: z.string().optional(),
      to: z.array(z.string()).optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 503 }
    );
  }

  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing Svix signature headers" },
      { status: 400 }
    );
  }

  const payload = await request.text();
  let verifiedRaw: unknown;
  try {
    const wh = new Webhook(webhookSecret);
    verifiedRaw = wh.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  const parsedEvent = resendWebhookEventSchema.safeParse(verifiedRaw);
  if (!parsedEvent.success) {
    return NextResponse.json({ received: true });
  }
  const event = parsedEvent.data;

  const messageId = event.data?.email_id;
  if (!messageId) {
    return NextResponse.json({ received: true });
  }

  const admin = createSupabaseAdminClient();
  const { data: log } = await admin
    .from("reminder_logs")
    .select("id, org_id, document_id, recipient_email")
    .eq("resend_message_id", messageId)
    .maybeSingle();

  if (!log) {
    return NextResponse.json({ received: true });
  }

  const nowIso = new Date().toISOString();

  if (event.type === "email.delivered") {
    await admin
      .from("reminder_logs")
      .update({ status: "DELIVERED", delivered_at: nowIso })
      .eq("id", log.id);
  } else if (event.type === "email.opened") {
    await admin
      .from("reminder_logs")
      .update({ status: "OPENED", opened_at: nowIso })
      .eq("id", log.id);
  } else if (
    event.type === "email.bounced" ||
    event.type === "email.complained"
  ) {
    const nextStatus =
      event.type === "email.complained" ? "COMPLAINED" : "BOUNCED";

    await admin
      .from("reminder_logs")
      .update({ status: nextStatus, bounced_at: nowIso })
      .eq("id", log.id);

    const { data: doc } = await admin
      .from("documents")
      .select("client_id, balance_due_cents, currency, fx_rate_micro")
      .eq("id", log.document_id)
      .maybeSingle();

    if (doc?.client_id) {
      await admin
        .from("clients")
        .update({ email_bounced: true, reminders_enabled: false })
        .eq("id", doc.client_id);

      const cycleMonth = nowIso.slice(0, 7);
      const reportingVal = Math.round(
        ((doc.balance_due_cents ?? 0) * (doc.fx_rate_micro ?? 1_000_000)) /
          1_000_000
      );

      await admin.from("commercial_opportunities").upsert(
        {
          org_id: log.org_id,
          client_id: doc.client_id,
          document_id: log.document_id,
          rule_code: "EMAIL_BOUNCED",
          source_entity_id: doc.client_id,
          cycle_month: cycleMonth,
          priority: "HIGH",
          reason_code: "EMAIL_BOUNCED",
          reason_params: { email: log.recipient_email },
          potential_value_cents: doc.balance_due_cents ?? 0,
          currency: doc.currency ?? "EUR",
          reporting_value_cents: reportingVal,
        },
        { onConflict: "org_id,rule_code,source_entity_id,cycle_month" }
      );
    }
  }

  return NextResponse.json({ received: true });
}
