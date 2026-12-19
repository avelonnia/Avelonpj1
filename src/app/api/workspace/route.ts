import { NextResponse } from "next/server";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "demo" }, { status: 200 });
  }

  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    orgRes,
    clientsRes,
    catalogRes,
    docsRes,
    paymentsRes,
    expensesRes,
    oppsRes,
    rulesRes,
    logsRes,
  ] = await Promise.all([
    ctx.supabase.from("organizations").select("*").eq("id", ctx.orgId).single(),
    ctx.supabase
      .from("clients")
      .select("*")
      .eq("org_id", ctx.orgId)
      .is("archived_at", null)
      .order("display_name"),
    ctx.supabase
      .from("catalog_items")
      .select("*")
      .eq("org_id", ctx.orgId)
      .is("archived_at", null),
    ctx.supabase
      .from("documents")
      .select("*, document_lines(*)")
      .eq("org_id", ctx.orgId)
      .order("created_at", { ascending: false }),
    ctx.supabase
      .from("payments")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("payment_date", { ascending: false }),
    ctx.supabase
      .from("expenses")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("expense_date", { ascending: false }),
    ctx.supabase
      .from("commercial_opportunities")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("reporting_value_cents", { ascending: false }),
    ctx.supabase
      .from("reminder_rules")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("sort_order"),
    ctx.supabase
      .from("reminder_logs")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return NextResponse.json({
    mode: "supabase",
    organization: orgRes.data,
    clients: clientsRes.data ?? [],
    catalogItems: catalogRes.data ?? [],
    documents: docsRes.data ?? [],
    payments: paymentsRes.data ?? [],
    expenses: expensesRes.data ?? [],
    opportunities: oppsRes.data ?? [],
    reminderRules: rulesRes.data ?? [],
    reminderLogs: logsRes.data ?? [],
  });
}
