import "server-only";
import React from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { DocumentViewModel } from "@/lib/billing/view-model";
import { InvoicePdfTemplate } from "@/components/pdf/InvoicePdfTemplate";

export async function renderDocumentPdfBuffer(
  vm: DocumentViewModel
): Promise<Uint8Array> {
  const element = React.createElement(
    InvoicePdfTemplate,
    { vm }
  ) as unknown as React.ReactElement<DocumentProps>;
  const buffer = await renderToBuffer(element);
  return new Uint8Array(buffer);
}
