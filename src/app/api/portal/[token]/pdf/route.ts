import { NextResponse } from "next/server";
import { loadPortalDocument } from "@/lib/portal/load-portal-document";
import { renderDocumentPdfBuffer } from "@/lib/pdf/render-document-pdf";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const result = await loadPortalDocument(token, "ANY", { trackView: false });

  if (result.status !== "OK") {
    return NextResponse.json(
      { error: result.status === "EXPIRED" ? "Link expired" : "Not found" },
      { status: result.status === "EXPIRED" ? 410 : 404 }
    );
  }

  const pdfBytes = await renderDocumentPdfBuffer(result.viewModel);
  const filename = `${(result.viewModel.docNumber ?? "document").replace(/[^a-zA-Z0-9_-]/g, "")}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
