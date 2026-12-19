import { NextResponse } from "next/server";
import { z } from "zod";
import { loadPortalDocument } from "@/lib/portal/load-portal-document";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { hashPortalToken } from "@/lib/security/tokens";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/server";

const decisionSchema = z.object({
  decision: z.enum(["ACCEPTED", "DECLINED"]),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const tokenHash = hashPortalToken(token);

  const rl = await enforceRateLimit(
    "portal_accept",
    `${tokenHash.slice(0, 16)}:${ip}`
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

  const parsed = decisionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
  }

  const lookup = await loadPortalDocument(token, "QUOTE", { trackView: false });
  if (lookup.status !== "OK") {
    return NextResponse.json(
      { error: lookup.status === "EXPIRED" ? "Link expired" : "Not found" },
      { status: lookup.status === "EXPIRED" ? 410 : 404 }
    );
  }

  if (!lookup.canRespondQuote) {
    return NextResponse.json(
      { error: "Quote can no longer be modified" },
      { status: 409 }
    );
  }

  if (
    !isSupabaseConfigured() &&
    process.env.NODE_ENV !== "production" &&
    process.env.AVELONN_LOCAL_DEMO === "1"
  ) {
    return NextResponse.json({
      ok: true,
      status: parsed.data.decision,
      timestamp: new Date().toISOString(),
    });
  }

  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();

  const updatePatch =
    parsed.data.decision === "ACCEPTED"
      ? { status: "ACCEPTED", accepted_at: nowIso }
      : { status: "DECLINED", declined_at: nowIso };

  const { data: updated, error } = await admin
    .from("documents")
    .update(updatePatch)
    .eq("id", lookup.documentId)
    .eq("public_token_hash", tokenHash)
    .select("id, org_id, client_id, doc_number")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Unable to record decision" },
      { status: 500 }
    );
  }

  await admin.from("client_interactions").insert({
    org_id: updated.org_id,
    client_id: updated.client_id,
    document_id: updated.id,
    kind: "STATUS_CHANGE",
    summary:
      parsed.data.decision === "ACCEPTED"
        ? `Devis ${updated.doc_number} accepté via portail client`
        : `Devis ${updated.doc_number} refusé via portail client`,
  });

  await admin.from("audit_logs").insert({
    org_id: updated.org_id,
    entity_type: "document",
    entity_id: updated.id,
    action: `PORTAL_QUOTE_${parsed.data.decision}`,
    metadata: { doc_number: updated.doc_number },
  });

  return NextResponse.json({
    ok: true,
    status: parsed.data.decision,
    timestamp: nowIso,
  });
}
