"use client";

import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { DocumentsListView } from "@/components/documents/DocumentsListView";
import { useApp } from "@/components/providers/AppProvider";

export default function InvoicesPage() {
  const { dict } = useApp();
  return (
    <DashboardShell title={dict.nav.invoices}>
      <DocumentsListView mode="INVOICES" />
    </DashboardShell>
  );
}
