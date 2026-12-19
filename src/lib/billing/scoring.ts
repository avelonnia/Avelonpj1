import { addDaysIso, diffDaysIso } from "./dates";
import type { DocumentStatus, DocumentType } from "./transitions";

export type PaymentScoreLabel = "NEW" | "RELIABLE" | "WATCH" | "LATE_PRONE";

export interface ScoringInvoiceInput {
  docType: DocumentType;
  status: DocumentStatus;
  issueDate: string;
  dueDate: string | null;
  paidDate: string | null; // ISO "YYYY-MM-DD" when settled
  paymentTermsDays: number;
}

export interface PayerScoreResult {
  label: PaymentScoreLabel;
  avgDaysToPay: number | null;
  overdueCount: number;
  maxCurrentOverdueDays: number;
}

/**
 * Computes client payer score over the last 6 months (180 days) of settled and due invoices.
 */
export function computePayerScore(
  documents: ScoringInvoiceInput[],
  todayIso: string,
  defaultTermsDays = 30
): PayerScoreResult {
  const windowStartIso = addDaysIso(todayIso, -180);

  const relevant = documents.filter(
    (doc) =>
      (doc.docType === "INVOICE" || doc.docType === "DEPOSIT") &&
      doc.status !== "DRAFT" &&
      doc.status !== "CREDITED" &&
      doc.issueDate >= windowStartIso
  );

  const settled = relevant.filter(
    (doc) => doc.status === "PAID" && doc.paidDate !== null
  );
  const openOverdue = relevant.filter(
    (doc) =>
      doc.status === "OVERDUE" ||
      ((doc.status === "SENT" ||
        doc.status === "VIEWED" ||
        doc.status === "PARTIALLY_PAID") &&
        doc.dueDate !== null &&
        diffDaysIso(doc.dueDate, todayIso) > 0)
  );

  if (settled.length === 0 && openOverdue.length === 0) {
    return {
      label: "NEW",
      avgDaysToPay: null,
      overdueCount: 0,
      maxCurrentOverdueDays: 0,
    };
  }

  let totalDaysToPay = 0;
  let recentLateSettledOver7 = 0;

  for (const inv of settled) {
    const paidIso = inv.paidDate!;
    const days = Math.max(0, diffDaysIso(inv.issueDate, paidIso));
    totalDaysToPay += days;
    if (inv.dueDate && diffDaysIso(inv.dueDate, paidIso) > 7) {
      recentLateSettledOver7 += 1;
    }
  }

  const avgDaysToPay =
    settled.length > 0 ? Math.round(totalDaysToPay / settled.length) : null;

  let maxCurrentOverdueDays = 0;
  for (const inv of openOverdue) {
    if (inv.dueDate) {
      const overdueDays = Math.max(0, diffDaysIso(inv.dueDate, todayIso));
      if (overdueDays > maxCurrentOverdueDays) {
        maxCurrentOverdueDays = overdueDays;
      }
    }
  }

  const overdueCount = openOverdue.length;

  let label: PaymentScoreLabel = "RELIABLE";
  if (overdueCount >= 2 || maxCurrentOverdueDays > 30) {
    label = "LATE_PRONE";
  } else if (
    (avgDaysToPay !== null && avgDaysToPay > defaultTermsDays + 5) ||
    recentLateSettledOver7 > 0 ||
    maxCurrentOverdueDays > 7
  ) {
    label = "WATCH";
  }

  return {
    label,
    avgDaysToPay,
    overdueCount,
    maxCurrentOverdueDays,
  };
}
