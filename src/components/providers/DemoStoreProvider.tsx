"use client";

import React, { createContext, useContext, useState } from "react";
import { addDaysIso } from "@/lib/billing/dates";
import {
  computeDocumentTotals,
  convertToReportingCents,
} from "@/lib/billing/money";
import type { DocumentType } from "@/lib/billing/transitions";
import {
  DEMO_CATALOG_ITEMS,
  DEMO_CLIENTS,
  DEMO_DOCUMENTS,
  DEMO_EXPENSES,
  DEMO_INTERACTIONS,
  DEMO_OPPORTUNITIES,
  DEMO_ORGANIZATION,
  DEMO_PAYMENTS,
  DEMO_REMINDER_LOGS,
  DEMO_REMINDER_RULES,
  DEMO_TEAM_MEMBERS,
  DEMO_TODAY_ISO,
  type DemoCatalogItem,
  type DemoClient,
  type DemoClientInteraction,
  type DemoDocument,
  type DemoDocumentLine,
  type DemoExpense,
  type DemoOpportunity,
  type DemoOrganization,
  type DemoPayment,
  type DemoReminderLog,
  type DemoReminderRule,
  type DemoTeamMember,
} from "@/lib/mocks/demo-data";

export interface AgencyRequestRecord {
  id: string;
  serviceType: string;
  marketScope: string;
  preferredLocale: string;
  notes: string;
  createdAt: string;
}

interface SaveDocumentInput {
  id?: string;
  docType: DocumentType;
  clientId: string;
  issueDate: string;
  dueDate: string | null;
  quoteValidUntil: string | null;
  serviceOrDeliveryDate: string | null;
  operationNature: DemoDocument["operationNature"];
  taxRegime: DemoDocument["taxRegime"];
  vatOnDebits: boolean;
  currency: string;
  fxRateMicro: number;
  poNumber?: string | null;
  hasDistinctShippingAddress?: boolean;
  shippingAddress?: DemoDocument["shippingAddress"];
  publicNotes: string;
  internalNotes: string;
  lines: DemoDocumentLine[];
}

interface DemoStoreContextValue {
  organization: DemoOrganization;
  teamMembers: DemoTeamMember[];
  clients: DemoClient[];
  catalogItems: DemoCatalogItem[];
  documents: DemoDocument[];
  payments: DemoPayment[];
  expenses: DemoExpense[];
  opportunities: DemoOpportunity[];
  reminderRules: DemoReminderRule[];
  reminderLogs: DemoReminderLog[];
  interactions: DemoClientInteraction[];
  agencyRequests: AgencyRequestRecord[];

  createClient: (
    client: Omit<
      DemoClient,
      "id" | "emailBounced" | "paymentScoreLabel" | "avgDaysToPay"
    >
  ) => DemoClient;
  updateClient: (id: string, patch: Partial<DemoClient>) => void;
  toggleClientReminders: (id: string) => void;
  addClientInteraction: (
    interaction: Omit<DemoClientInteraction, "id" | "createdAt">
  ) => void;

  saveDraftDocument: (input: SaveDocumentInput) => DemoDocument;
  issueDocument: (id: string, docOverride?: DemoDocument) => DemoDocument | null;
  recordPayment: (
    documentId: string,
    input: Omit<
      DemoPayment,
      "id" | "documentId" | "currency" | "reportingAmountCents"
    >
  ) => DemoDocument | null;
  convertQuoteToInvoice: (
    quoteId: string,
    isDeposit?: boolean,
    depositBps?: number
  ) => DemoDocument | null;
  createCreditNote: (invoiceId: string, reason: string) => DemoDocument | null;
  markDocumentDisputed: (documentId: string, reason: string) => void;
  toggleDocumentRemindersPaused: (documentId: string) => void;

  addCatalogItem: (item: Omit<DemoCatalogItem, "id">) => DemoCatalogItem;
  removeCatalogItem: (id: string) => void;

  addExpense: (
    expense: Omit<DemoExpense, "id" | "reportingAmountCents">
  ) => DemoExpense;
  removeExpense: (id: string) => void;

  sendManualReminder: (documentId: string) => DemoReminderLog | null;
  updateOpportunityStatus: (
    id: string,
    status: DemoOpportunity["status"]
  ) => void;
  toggleReminderRule: (id: string) => void;
  updateReminderRule: (id: string, patch: Partial<DemoReminderRule>) => void;

  updateOrganization: (patch: Partial<DemoOrganization>) => void;
  submitAgencyRequest: (
    req: Omit<AgencyRequestRecord, "id" | "createdAt">
  ) => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

const DOC_PREFIX: Record<DocumentType, string> = {
  QUOTE: "DV",
  INVOICE: "FA",
  DEPOSIT: "AC",
  CREDIT_NOTE: "AV",
};

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [organization, setOrganization] =
    useState<DemoOrganization>(DEMO_ORGANIZATION);
  const [teamMembers] = useState<DemoTeamMember[]>(DEMO_TEAM_MEMBERS);
  const [clients, setClients] = useState<DemoClient[]>(DEMO_CLIENTS);
  const [catalogItems, setCatalogItems] =
    useState<DemoCatalogItem[]>(DEMO_CATALOG_ITEMS);
  const [documents, setDocuments] = useState<DemoDocument[]>(DEMO_DOCUMENTS);
  const [payments, setPayments] = useState<DemoPayment[]>(DEMO_PAYMENTS);
  const [expenses, setExpenses] = useState<DemoExpense[]>(DEMO_EXPENSES);
  const [opportunities, setOpportunities] =
    useState<DemoOpportunity[]>(DEMO_OPPORTUNITIES);
  const [reminderRules, setReminderRules] =
    useState<DemoReminderRule[]>(DEMO_REMINDER_RULES);
  const [reminderLogs, setReminderLogs] =
    useState<DemoReminderLog[]>(DEMO_REMINDER_LOGS);
  const [interactions, setInteractions] =
    useState<DemoClientInteraction[]>(DEMO_INTERACTIONS);
  const [agencyRequests, setAgencyRequests] = useState<AgencyRequestRecord[]>(
    []
  );
  const [sequences, setSequences] = useState<Record<DocumentType, number>>({
    QUOTE: 22,
    INVOICE: 43,
    DEPOSIT: 5,
    CREDIT_NOTE: 2,
  });

  const createClient: DemoStoreContextValue["createClient"] = (input) => {
    const created: DemoClient = {
      ...input,
      id: `cli-${crypto.randomUUID().slice(0, 8)}`,
      emailBounced: false,
      paymentScoreLabel: "NEW",
      avgDaysToPay: null,
    };
    setClients((prev) => [created, ...prev]);
    return created;
  };

  const updateClient: DemoStoreContextValue["updateClient"] = (id, patch) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const emailChanged =
          patch.emailPrimary !== undefined &&
          patch.emailPrimary !== c.emailPrimary;
        return {
          ...c,
          ...patch,
          emailBounced: emailChanged ? false : (patch.emailBounced ?? c.emailBounced),
        };
      })
    );
    if (patch.emailPrimary) {
      setOpportunities((prev) =>
        prev.map((o) =>
          o.clientId === id &&
          o.ruleCode === "EMAIL_BOUNCED" &&
          o.status === "OPEN"
            ? { ...o, status: "WON" }
            : o
        )
      );
    }
  };

  const toggleClientReminders = (id: string) => {
    setClients((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, remindersEnabled: !c.remindersEnabled } : c
      )
    );
  };

  const addClientInteraction: DemoStoreContextValue["addClientInteraction"] = (
    interaction
  ) => {
    setInteractions((prev) => [
      {
        ...interaction,
        id: `int-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const saveDraftDocument: DemoStoreContextValue["saveDraftDocument"] = (
    input
  ) => {
    const client = clients.find((c) => c.id === input.clientId);
    const totals = computeDocumentTotals(
      input.lines.map((l) => ({
        quantityMilli: l.quantityMilli,
        unitPriceCents: l.unitPriceCents,
        discountBps: l.discountBps,
        taxRateBps: l.taxRateBps,
        lineType: l.lineType,
      })),
      input.taxRegime,
      input.fxRateMicro
    );

    const existing = input.id
      ? documents.find((d) => d.id === input.id)
      : undefined;
    if (existing && existing.lockedAt) {
      return existing;
    }

    const docId = existing?.id ?? `doc-${crypto.randomUUID().slice(0, 8)}`;
    const nextDoc: DemoDocument = {
      id: docId,
      clientId: input.clientId,
      docType: input.docType,
      docNumber: existing?.docNumber ?? null,
      operationNature: input.operationNature,
      status: "DRAFT",
      marketScope: client?.countryCode ?? organization.countryCode,
      locale: client?.locale ?? organization.defaultLocale,
      poNumber: input.poNumber || null,
      issueDate: input.issueDate,
      serviceOrDeliveryDate: input.serviceOrDeliveryDate,
      dueDate: input.dueDate,
      quoteValidUntil: input.quoteValidUntil,
      currency: input.currency,
      fxRateMicro: input.fxRateMicro,
      subtotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
      taxTotalCents: totals.taxTotalCents,
      totalCents: totals.totalCents,
      amountPaidCents: 0,
      balanceDueCents: totals.totalCents,
      reportingTotalCents: totals.reportingTotalCents,
      reportingPaidCents: 0,
      reportingBalanceDueCents: totals.reportingTotalCents,
      taxRegime: input.taxRegime,
      vatOnDebits: input.vatOnDebits,
      hasDistinctShippingAddress: input.hasDistinctShippingAddress,
      shippingAddress: input.shippingAddress,
      daysOverdue: 0,
      viewCount: 0,
      lockedAt: null,
      remindersPaused: false,
      publicNotes: input.publicNotes,
      internalNotes: input.internalNotes,
      lines: input.lines,
    };

    setDocuments((prev) =>
      existing
        ? prev.map((d) => (d.id === existing.id ? nextDoc : d))
        : [nextDoc, ...prev]
    );
    return nextDoc;
  };

  const issueDocument: DemoStoreContextValue["issueDocument"] = (
    id,
    docOverride
  ) => {
    const target = docOverride ?? documents.find((d) => d.id === id);
    if (!target || target.lockedAt) return target ?? null;

    const seqNum = sequences[target.docType];
    const docNumber = `${DOC_PREFIX[target.docType]}-2026-${String(seqNum).padStart(4, "0")}`;
    setSequences((prev) => ({
      ...prev,
      [target.docType]: prev[target.docType] + 1,
    }));

    const issued: DemoDocument = {
      ...target,
      docNumber,
      status: "SENT",
      lockedAt: new Date().toISOString(),
    };

    setDocuments((prev) =>
      prev.some((d) => d.id === id)
        ? prev.map((d) => (d.id === id ? issued : d))
        : [issued, ...prev]
    );
    setOpportunities((prev) =>
      prev.map((o) =>
        o.documentId === id &&
        o.ruleCode === "DRAFT_ABANDONED" &&
        o.status === "OPEN"
          ? { ...o, status: "WON" }
          : o
      )
    );
    addClientInteraction({
      clientId: target.clientId,
      documentId: target.id,
      kind: "STATUS_CHANGE",
      summary: `Document finalisé et émis : ${docNumber}`,
    });
    return issued;
  };

  const recordPayment: DemoStoreContextValue["recordPayment"] = (
    documentId,
    input
  ) => {
    const doc = documents.find((d) => d.id === documentId);
    if (!doc || !doc.lockedAt || input.amountCents <= 0) return null;

    const reportingAmountCents = convertToReportingCents(
      input.amountCents,
      doc.fxRateMicro
    );
    const payment: DemoPayment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      documentId,
      amountCents: input.amountCents,
      currency: doc.currency,
      reportingAmountCents,
      paymentDate: input.paymentDate,
      method: input.method,
      reference: input.reference,
      note: input.note,
    };

    const nextPaid = Math.min(doc.totalCents, doc.amountPaidCents + input.amountCents);
    const nextBalance = Math.max(0, doc.totalCents - nextPaid);
    const nextStatus = nextBalance === 0 ? "PAID" : "PARTIALLY_PAID";

    const updated: DemoDocument = {
      ...doc,
      amountPaidCents: nextPaid,
      balanceDueCents: nextBalance,
      reportingPaidCents: convertToReportingCents(nextPaid, doc.fxRateMicro),
      reportingBalanceDueCents: convertToReportingCents(
        nextBalance,
        doc.fxRateMicro
      ),
      status: nextStatus,
      daysOverdue: nextStatus === "PAID" ? 0 : doc.daysOverdue,
    };

    setPayments((prev) => [payment, ...prev]);
    setDocuments((prev) =>
      prev.map((d) => (d.id === documentId ? updated : d))
    );
    if (nextStatus === "PAID") {
      setOpportunities((prev) =>
        prev.map((o) =>
          o.documentId === documentId && o.status === "OPEN"
            ? { ...o, status: "WON" }
            : o
        )
      );
    }
    addClientInteraction({
      clientId: doc.clientId,
      documentId: doc.id,
      kind: "PAYMENT",
      summary: `Paiement enregistré (${doc.docNumber})`,
    });
    return updated;
  };

  const convertQuoteToInvoice: DemoStoreContextValue["convertQuoteToInvoice"] = (
    quoteId,
    isDeposit = false,
    depositBps = 3000
  ) => {
    const quote = documents.find((d) => d.id === quoteId && d.docType === "QUOTE");
    if (!quote) return null;
    const client = clients.find((c) => c.id === quote.clientId);
    const dueDate = addDaysIso(DEMO_TODAY_ISO, client?.paymentTermsDays ?? 30);

    const lines: DemoDocumentLine[] = isDeposit
      ? [
          {
            id: `l-${crypto.randomUUID().slice(0, 6)}`,
            catalogItemId: null,
            lineType: quote.operationNature === "GOODS" ? "GOODS" : "SERVICES",
            description: `Acompte ${Math.round(depositBps / 100)}% sur devis ${quote.docNumber ?? ""}`,
            quantityMilli: 1000,
            unit: "forfait",
            unitPriceCents: Math.round((quote.subtotalCents * depositBps) / 10000),
            discountBps: 0,
            taxRateBps: quote.lines[0]?.taxRateBps ?? 2000,
          },
        ]
      : quote.lines.map((l) => ({
          ...l,
          id: `l-${crypto.randomUUID().slice(0, 6)}`,
        }));

    const created = saveDraftDocument({
      docType: isDeposit ? "DEPOSIT" : "INVOICE",
      clientId: quote.clientId,
      issueDate: DEMO_TODAY_ISO,
      dueDate,
      quoteValidUntil: null,
      serviceOrDeliveryDate: DEMO_TODAY_ISO,
      operationNature: quote.operationNature,
      taxRegime: quote.taxRegime,
      vatOnDebits: quote.vatOnDebits,
      currency: quote.currency,
      fxRateMicro: quote.fxRateMicro,
      poNumber: quote.poNumber,
      hasDistinctShippingAddress: quote.hasDistinctShippingAddress,
      shippingAddress: quote.shippingAddress,
      publicNotes: quote.publicNotes,
      internalNotes: quote.internalNotes,
      lines,
    });

    if (!isDeposit) {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === quote.id ? { ...d, status: "CONVERTED" } : d
        )
      );
      setOpportunities((prev) =>
        prev.map((o) =>
          o.documentId === quote.id && o.status === "OPEN"
            ? { ...o, status: "WON" }
            : o
        )
      );
    }
    return created;
  };

  const createCreditNote: DemoStoreContextValue["createCreditNote"] = (
    invoiceId,
    reason
  ) => {
    const inv = documents.find((d) => d.id === invoiceId);
    if (!inv || !inv.lockedAt) return null;

    const seqNum = sequences.CREDIT_NOTE;
    const creditNumber = `AV-2026-${String(seqNum).padStart(4, "0")}`;
    setSequences((prev) => ({ ...prev, CREDIT_NOTE: prev.CREDIT_NOTE + 1 }));

    const creditDoc: DemoDocument = {
      ...inv,
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      parentDocumentId: inv.id,
      docType: "CREDIT_NOTE",
      docNumber: creditNumber,
      status: "ISSUED",
      issueDate: DEMO_TODAY_ISO,
      dueDate: null,
      amountPaidCents: 0,
      balanceDueCents: 0,
      reportingPaidCents: 0,
      reportingBalanceDueCents: 0,
      lockedAt: new Date().toISOString(),
      creditReason: reason,
      publicNotes: `Avoir sur facture ${inv.docNumber} — ${reason}`,
      lines: inv.lines.map((l) => ({
        ...l,
        id: `l-${crypto.randomUUID().slice(0, 6)}`,
      })),
    };

    setDocuments((prev) => [
      creditDoc,
      ...prev.map((d) =>
        d.id === invoiceId
          ? {
              ...d,
              status: "CREDITED" as const,
              remindersPaused: true,
              balanceDueCents: 0,
              reportingBalanceDueCents: 0,
            }
          : d
      ),
    ]);

    addClientInteraction({
      clientId: inv.clientId,
      documentId: creditDoc.id,
      kind: "STATUS_CHANGE",
      summary: `Avoir ${creditNumber} émis sur ${inv.docNumber}`,
      body: reason,
    });

    return creditDoc;
  };

  const markDocumentDisputed = (documentId: string, reason: string) => {
    const doc = documents.find((d) => d.id === documentId);
    if (!doc) return;
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === documentId
          ? {
              ...d,
              status: "DISPUTED",
              remindersPaused: true,
              disputeReason: reason,
            }
          : d
      )
    );
    addClientInteraction({
      clientId: doc.clientId,
      documentId: doc.id,
      kind: "DISPUTE",
      summary: `Litige signalé sur ${doc.docNumber} (relances coupées)`,
      body: reason,
    });
  };

  const toggleDocumentRemindersPaused = (documentId: string) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === documentId ? { ...d, remindersPaused: !d.remindersPaused } : d
      )
    );
  };

  const addCatalogItem: DemoStoreContextValue["addCatalogItem"] = (item) => {
    const created: DemoCatalogItem = {
      ...item,
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
    };
    setCatalogItems((prev) => [created, ...prev]);
    return created;
  };

  const removeCatalogItem = (id: string) => {
    setCatalogItems((prev) => prev.filter((c) => c.id !== id));
  };

  const addExpense: DemoStoreContextValue["addExpense"] = (expense) => {
    const fx = expense.currency === "USD" ? 925_000 : 1_000_000;
    const created: DemoExpense = {
      ...expense,
      id: `exp-${crypto.randomUUID().slice(0, 8)}`,
      reportingAmountCents: convertToReportingCents(expense.amountCents, fx),
    };
    setExpenses((prev) => [created, ...prev]);
    return created;
  };

  const removeExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const sendManualReminder = (documentId: string) => {
    const doc = documents.find((d) => d.id === documentId);
    const client = doc ? clients.find((c) => c.id === doc.clientId) : null;
    if (!doc || !client) return null;

    const log: DemoReminderLog = {
      id: `rlog-${crypto.randomUUID().slice(0, 8)}`,
      documentId: doc.id,
      clientId: client.id,
      cycleKey: `MANUAL_${new Date().toISOString().slice(0, 16)}`,
      triggerType: "MANUAL",
      recipientEmail: client.emailPrimary,
      subjectRendered:
        doc.locale === "fr"
          ? `Relance manuelle : ${doc.docNumber ?? "Document"}`
          : `Manual follow-up: ${doc.docNumber ?? "Document"}`,
      status: client.emailBounced ? "SKIPPED" : "SENT",
      skipReason: client.emailBounced
        ? "Email marqué en rebond — corrigez l'adresse client"
        : undefined,
      createdAt: new Date().toISOString(),
    };

    setReminderLogs((prev) => [log, ...prev]);
    addClientInteraction({
      clientId: client.id,
      documentId: doc.id,
      kind: "REMINDER_SENT",
      summary: `Relance manuelle envoyée à ${client.emailPrimary}`,
    });
    return log;
  };

  const updateOpportunityStatus = (
    id: string,
    status: DemoOpportunity["status"]
  ) => {
    setOpportunities((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              snoozedUntil:
                status === "SNOOZED"
                  ? addDaysIso(DEMO_TODAY_ISO, 7)
                  : null,
            }
          : o
      )
    );
  };

  const toggleReminderRule = (id: string) => {
    setReminderRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r))
    );
  };

  const updateReminderRule = (id: string, patch: Partial<DemoReminderRule>) => {
    setReminderRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const updateOrganization = (patch: Partial<DemoOrganization>) => {
    setOrganization((prev) => ({ ...prev, ...patch }));
  };

  const submitAgencyRequest: DemoStoreContextValue["submitAgencyRequest"] = (
    req
  ) => {
    setAgencyRequests((prev) => [
      {
        ...req,
        id: `agr-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  return (
    <DemoStoreContext.Provider
      value={{
        organization,
        teamMembers,
        clients,
        catalogItems,
        documents,
        payments,
        expenses,
        opportunities,
        reminderRules,
        reminderLogs,
        interactions,
        agencyRequests,
        createClient,
        updateClient,
        toggleClientReminders,
        addClientInteraction,
        saveDraftDocument,
        issueDocument,
        recordPayment,
        convertQuoteToInvoice,
        createCreditNote,
        markDocumentDisputed,
        toggleDocumentRemindersPaused,
        addCatalogItem,
        removeCatalogItem,
        addExpense,
        removeExpense,
        sendManualReminder,
        updateOpportunityStatus,
        toggleReminderRule,
        updateReminderRule,
        updateOrganization,
        submitAgencyRequest,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
