import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

const signRequestSchema = z.object({
  bucket: z.enum(["org-assets", "private-docs"]),
  path: z.string().trim().min(5).max(300),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = signRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Enforce strict org folder prefix to prevent cross-org traversal
  if (!parsed.data.path.startsWith(`${ctx.orgId}/`)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await ctx.supabase.storage
    .from(parsed.data.bucket)
    .createSignedUrl(parsed.data.path, 60);

  if (error || !data?.signedUrl) {
    console.error("Storage sign error:", error);
    return NextResponse.json(
      { error: "Unable to create signed URL" },
      { status: 500 }
    );
  }

  return NextResponse.json({ signedUrl: data.signedUrl, expiresIn: 60 });
}
