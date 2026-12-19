"use client";

import React from "react";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { DocumentDetailView } from "@/components/documents/DocumentDetailView";
import { useApp } from "@/components/providers/AppProvider";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const { dict } = useApp();
  return (
    <DashboardShell title={dict.nav.invoices}>
      <DocumentDetailView documentId={params.id} />
    </DashboardShell>
  );
}
