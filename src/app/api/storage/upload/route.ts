import { NextResponse } from "next/server";
import { z } from "zod";
import { validateUploadedFile } from "@/lib/security/file-validation";
import { getAuthenticatedOrgContext } from "@/lib/supabase/session";

const uploadMetaSchema = z.object({
  bucket: z.enum(["org-assets", "private-docs"]),
  purpose: z.enum(["logo", "w9", "receipt"]),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedOrgContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data" },
      { status: 400 }
    );
  }

  const meta = uploadMetaSchema.safeParse({
    bucket: formData.get("bucket"),
    purpose: formData.get("purpose"),
  });
  if (!meta.success) {
    return NextResponse.json(
      { error: "Invalid bucket or purpose" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const validation = validateUploadedFile(bytes, meta.data.bucket);

  if (!validation.valid || !validation.detectedMime || !validation.extension) {
    return NextResponse.json(
      { error: validation.error ?? "Invalid file" },
      { status: 400 }
    );
  }

  const objectPath = `${ctx.orgId}/${meta.data.purpose}/${crypto.randomUUID()}.${validation.extension}`;

  const { error: uploadError } = await ctx.supabase.storage
    .from(meta.data.bucket)
    .upload(objectPath, bytes, {
      contentType: validation.detectedMime,
      upsert: false,
    });

  if (uploadError) {
    console.error("Storage upload error:", uploadError);
    return NextResponse.json(
      { error: "Unable to store file" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      bucket: meta.data.bucket,
      path: objectPath,
      mimeType: validation.detectedMime,
    },
    { status: 201 }
  );
}
