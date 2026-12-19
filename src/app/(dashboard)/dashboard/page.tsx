"use client";

import React, { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/components/providers/AppProvider";
import { useDemoStore } from "@/components/providers/DemoStoreProvider";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { KpiCards, type DocQuickFilter } from "@/components/pilot/KpiCards";
import { CashFlowChart } from "@/components/pilot/CashFlowChart";
import { AllocationAndNetCard } from "@/components/pilot/AllocationAndNetCard";
import { PriorityActions } from "@/components/pilot/PriorityActions";
import { RecentDocumentsTable } from "@/components/pilot/RecentDocumentsTable";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import {
  computeDemoPilotAggregates,
  DEMO_CASHFLOW_BY_MARKET,
} from "@/lib/mocks/demo-data";

export default function DashboardPage() {
  const { dict, market, setMarket } = useApp();
  const { documents, clients, expenses, opportunities } = useDemoStore();
  const [quickFilter, setQuickFilter] = useState<DocQuickFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSkeletonPreview, setShowSkeletonPreview] = useState(false);

  const aggregates = useMemo(
    () =>
      computeDemoPilotAggregates(market, documents, expenses, opportunities),
    [market, documents, expenses, opportunities]
  );

  const cashFlowData = DEMO_CASHFLOW_BY_MARKET[market];

  const marketOpportunities = useMemo(
    () =>
      opportunities.filter(
        (o) =>
          (market === "ALL" || o.marketScope === market) &&
          o.status === "OPEN"
      ),
    [market, opportunities]
  );

  const marketDocuments = useMemo(
    () =>
      documents.filter((d) => market === "ALL" || d.marketScope === market),
    [market, documents]
  );

  const filteredDocuments = useMemo(() => {
    const clientById = new Map(clients.map((c) => [c.id, c]));
    const q = searchQuery.trim().toLowerCase();

    return marketDocuments.filter((doc) => {
      if (
        quickFilter === "INVOICES" &&
        doc.docType !== "INVOICE" &&
        doc.docType !== "DEPOSIT"
      ) {
        return false;
      }
      if (quickFilter === "QUOTES" && doc.docType !== "QUOTE") {
        return false;
      }
      if (quickFilter === "DRAFTS" && doc.status !== "DRAFT") {
        return false;
      }
      if (quickFilter === "OVERDUE" && doc.status !== "OVERDUE") {
        return false;
      }

      if (q) {
        const client = clientById.get(doc.clientId);
        const matchesDoc = doc.docNumber?.toLowerCase().includes(q) ?? false;
        const matchesClient =
          client?.displayName.toLowerCase().includes(q) ?? false;
        const matchesNotes = doc.publicNotes.toLowerCase().includes(q);
        return matchesDoc || matchesClient || matchesNotes;
      }
      return true;
    });
  }, [marketDocuments, clients, quickFilter, searchQuery]);

  const handleResetAll = () => {
    setQuickFilter("ALL");
    setSearchQuery("");
    if (market !== "ALL") {
      setMarket("ALL");
    }
    toast.info(dict.toasts.filtersReset);
  };

  const handleSelectKpiFilter = (filter: DocQuickFilter) => {
    setQuickFilter(filter);
    const el = document.getElementById("recent-documents");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleFocusActions = () => {
    const el = document.getElementById("priority-actions");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <DashboardShell title={dict.pilot.title}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text-secondary">{dict.pilot.subtitle}</p>
          <button
            type="button"
            onClick={() => setShowSkeletonPreview((prev) => !prev)}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-secondary transition hover:bg-surface-hover hover:text-text-primary"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{dict.topbar.skeletonToggle}</span>
          </button>
        </div>

        {showSkeletonPreview ? (
          <DashboardSkeleton />
        ) : (
          <>
            <KpiCards
              aggregates={aggregates}
              onSelectFilter={handleSelectKpiFilter}
              onFocusActions={handleFocusActions}
            />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <CashFlowChart data={cashFlowData} />
              </div>
              <div className="lg:col-span-4">
                <AllocationAndNetCard aggregates={aggregates} />
              </div>
            </div>

            <PriorityActions opportunities={marketOpportunities} />

            <RecentDocumentsTable
              documents={filteredDocuments}
              clients={clients}
              activeFilter={quickFilter}
              onFilterChange={setQuickFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onResetAll={handleResetAll}
              totalBeforeFilter={marketDocuments.length}
            />
          </>
        )}
      </div>
    </DashboardShell>
  );
}
