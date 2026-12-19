import { NextResponse } from "next/server";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { ReminderEmailTemplate } from "@/components/emails/ReminderEmailTemplate";
import { diffDaysIso, formatIsoDate, getTodayInTimeZone } from "@/lib/billing/dates";
import { formatMoney } from "@/lib/billing/money";
import { evaluateReminderGuards } from "@/lib/recover/guards";
import { renderReminderTemplate } from "@/lib/recover/templates";
import { verifyCronBearer } from "@/lib/security/cron-auth";
import { generatePortalToken } from "@/lib/security/tokens";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function getLocalHourAndWeekday(timeZone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    hour: "2-digit",
    weekday: "short",
  }).formatToParts(now);

  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hour = Number(hourStr) % 24;
  const isWeekend = weekday === "Sat" || weekday === "Sun";
  return { hour, isWeekend };
}

export async function GET(request: Request) {
  if (
    !verifyCronBearer(
      request.headers.get("authorization"),
      process.env.CRON_SECRET
    )
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const resendKey = process.env.RESEND_API_KEY;
  const resend = resendKey ? new Resend(resendKey) : null;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "Avelonn <notifications@mail.avelonn.com>";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { data: orgs } = await admin.from("organizations").select("*");
  const now = new Date();
  let sentCount = 0;
  let skippedCount = 0;

  const enforceSendHour = process.env.CRON_ENFORCE_SEND_HOUR === "1";

  for (const org of orgs ?? []) {
    const { hour, isWeekend } = getLocalHourAndWeekday(
      org.reminder_timezone || "Europe/Paris",
      now
    );

    // On Vercel Hobby, crons run once daily (0 8 * * *); only filter by local hour
    // when running an hourly schedule (Vercel Pro or external scheduler with CRON_ENFORCE_SEND_HOUR=1).
    if (enforceSendHour && hour !== org.reminder_send_hour) continue;
    if (org.reminder_weekdays_only && isWeekend) continue;

    const todayIso = getTodayInTimeZone(
      org.reminder_timezone || "Europe/Paris",
      now
    );

    const [{ data: rules }, { data: docs }] = await Promise.all([
      admin
        .from("reminder_rules")
        .select("*")
        .eq("org_id", org.id)
        .eq("is_active", true)
        .order("sort_order"),
      admin
        .from("documents")
        .select("*, clients(*)")
        .eq("org_id", org.id)
        .in("doc_type", ["INVOICE", "DEPOSIT"])
        .not("locked_at", "is", null)
        .not("due_date", "is", null)
        .gt("balance_due_cents", 0),
    ]);

    if (!rules?.length || !docs?.length) continue;

    const docIds = docs.map((d) => d.id);
    const { data: existingLogs } = await admin
      .from("reminder_logs")
      .select("document_id, cycle_key")
      .in("document_id", docIds);

    const cyclesByDoc = new Map<string, Set<string>>();
    for (const log of existingLogs ?? []) {
      const set = cyclesByDoc.get(log.document_id) ?? new Set<string>();
      set.add(log.cycle_key);
      cyclesByDoc.set(log.document_id, set);
    }

    for (const doc of docs) {
      if (!doc.due_date || !doc.clients) continue;
      const daysSinceDue = diffDaysIso(doc.due_date, todayIso);

      const matchingRule = rules.find(
        (r) =>
          r.offset_days === daysSinceDue &&
          (r.market_scope === "ALL" || r.market_scope === doc.market_scope)
      );
      if (!matchingRule) continue;

      const existingKeys = cyclesByDoc.get(doc.id) ?? new Set<string>();
      const guard = evaluateReminderGuards({
        orgRemindersGlobalEnabled: Boolean(org.reminders_global_enabled),
        clientRemindersEnabled: Boolean(doc.clients.reminders_enabled),
        clientEmailBounced: Boolean(doc.clients.email_bounced),
        clientEmail: doc.clients.email_primary,
        docType: doc.doc_type,
        docLockedAt: doc.locked_at,
        docStatus: doc.status,
        balanceDueCents: doc.balance_due_cents,
        docRemindersPaused: Boolean(doc.reminders_paused),
        cycleKey: matchingRule.cycle_key,
        existingCycleKeys: existingKeys,
      });

      if (!guard.allowed) {
        if (!existingKeys.has(matchingRule.cycle_key)) {
          await admin
            .from("reminder_logs")
            .upsert(
              {
                org_id: org.id,
                document_id: doc.id,
                rule_id: matchingRule.id,
                cycle_key: matchingRule.cycle_key,
                trigger_type: "AUTO",
                recipient_email: doc.clients.email_primary,
                subject_rendered: matchingRule.name,
                status: "SKIPPED",
                skip_reason: guard.skipReason,
              },
              { onConflict: "document_id,cycle_key", ignoreDuplicates: true }
            );
          skippedCount += 1;
        }
        continue;
      }

      if (!resend) continue;

      const { token, tokenHash } = generatePortalToken();
      await admin
        .from("documents")
        .update({
          public_token_hash: tokenHash,
          public_token_expires_at: new Date(
            Date.now() + 90 * 24 * 3600 * 1000
          ).toISOString(),
        })
        .eq("id", doc.id);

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
        due_date: formatIsoDate(doc.due_date, doc.locale),
        days_overdue: String(Math.max(0, daysSinceDue)),
        portal_url: portalUrl,
        payment_instructions: doc.payment_instructions_snapshot ?? "",
        legal_late_notice: doc.legal_footer_snapshot ?? "",
      };

      const rawSubject =
        doc.locale === "fr" ? matchingRule.subject_fr : matchingRule.subject_en;
      const rawBody =
        doc.locale === "fr" ? matchingRule.body_fr : matchingRule.body_en;

      const subject = renderReminderTemplate(rawSubject, vars, "text");
      const bodyText = renderReminderTemplate(rawBody, vars, "text");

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

      const { data: sent, error: sendErr } = await resend.emails.send({
        from: fromEmail,
        to: [doc.clients.email_primary],
        replyTo: org.reply_to_email ?? undefined,
        subject,
        html,
        text: `${bodyText}\n\n${portalUrl}`,
      });

      await admin.from("reminder_logs").upsert(
        {
          org_id: org.id,
          document_id: doc.id,
          rule_id: matchingRule.id,
          cycle_key: matchingRule.cycle_key,
          trigger_type: "AUTO",
          recipient_email: doc.clients.email_primary,
          subject_rendered: subject,
          resend_message_id: sent?.id ?? null,
          status: sendErr ? "FAILED" : "SENT",
          error_message: sendErr ? String(sendErr.message) : null,
          sent_at: sendErr ? null : new Date().toISOString(),
        },
        { onConflict: "document_id,cycle_key", ignoreDuplicates: true }
      );

      if (!sendErr) {
        sentCount += 1;
      }
    }
  }

  return NextResponse.json({ ok: true, sentCount, skippedCount });
}
