import { NextResponse } from "next/server";
import { verifyCronBearer } from "@/lib/security/cron-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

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
  const { data: orgs, error } = await admin
    .from("organizations")
    .select("id");

  if (error) {
    console.error("opportunities cron org lookup error:", error);
    return NextResponse.json(
      { error: "Unable to query organizations" },
      { status: 500 }
    );
  }

  let updatedOrgs = 0;
  for (const org of orgs ?? []) {
    const { error: rpcError } = await admin.rpc(
      "refresh_overdue_and_opportunities",
      { p_org_id: org.id }
    );
    if (!rpcError) {
      updatedOrgs += 1;
    } else {
      console.error(`refresh_overdue_and_opportunities failed for ${org.id}:`, rpcError);
    }
  }

  return NextResponse.json({ ok: true, updatedOrgs });
}
