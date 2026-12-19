import { NextResponse } from "next/server";
import JSZip from "jszip";
import { z } from "zod";
import { buildSafeCsv } from "@/lib/billing/csv-safe";
import { buildSafeXlsxBuffer } from "@/lib/billing/xlsx-safe";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

const exportRequestSchema = z.object({
  format: z.enum(["csv", "xlsx", "zip"]),
  clientId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await enforceRateLimit(
    "export",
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

  const parsed = exportRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid export format" }, { status: 400 });
  }

  let query = ctx.supabase
    .from("documents")
    .select(
      "doc_number, doc_type, operation_nature, status, issue_date, currency, total_cents, reporting_total_cents, clients(display_name)"
    )
    .eq("org_id", ctx.orgId)
    .order("issue_date", { ascending: false });

  if (parsed.data.clientId) {
    query = query.eq("client_id", parsed.data.clientId);
  }

  const { data: docs, error } = await query;
  if (error) {
    return NextResponse.json({ error: "Export query failed" }, { status: 500 });
  }

  const headers = [
    "Document",
    "Client",
    "Type",
    "Nature",
    "Status",
    "IssueDate",
    "Currency",
    "TotalNative",
    "TotalReporting",
  ];

  const rows = (docs ?? []).map((d) => {
    const clientObj = Array.isArray(d.clients) ? d.clients[0] : d.clients;
    return [
      d.doc_number ?? "DRAFT",
      (clientObj as { display_name?: string } | null)?.display_name ?? "",
      d.doc_type,
      d.operation_nature,
      d.status,
      d.issue_date,
      d.currency,
      Number((d.total_cents / 100).toFixed(2)),
      Number((d.reporting_total_cents / 100).toFixed(2)),
    ];
  });

  if (parsed.data.format === "csv") {
    const csv = buildSafeCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="avelonn-export.csv"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (parsed.data.format === "xlsx") {
    const xlsxBytes = await buildSafeXlsxBuffer("Avelonn Export", headers, rows);
    return new NextResponse(Buffer.from(xlsxBytes), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="avelonn-export.xlsx"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const zip = new JSZip();
  zip.file("documents.csv", buildSafeCsv(headers, rows));
  const xlsxBytes = await buildSafeXlsxBuffer("Avelonn Export", headers, rows);
  zip.file("documents.xlsx", xlsxBytes);
  const zipBytes = await zip.generateAsync({ type: "uint8array" });

  return new NextResponse(Buffer.from(zipBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="avelonn-export.zip"',
      "Cache-Control": "private, no-store",
    },
  });
}
