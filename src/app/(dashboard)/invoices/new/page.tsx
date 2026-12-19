"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SplitDocumentEditor } from "@/components/documents/SplitDocumentEditor";
import { useApp } from "@/components/providers/AppProvider";

export default function NewInvoicePage() {
  const { dict } = useApp();
  return (
    <DashboardShell title={dict.topbar.createInvoice}>
      <SplitDocumentEditor docType="INVOICE" />
    </DashboardShell>
  );
}
