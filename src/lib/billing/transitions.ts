export type DocumentType = "QUOTE" | "INVOICE" | "DEPOSIT" | "CREDIT_NOTE";

export type DocumentStatus =
  | "DRAFT"
  | "ISSUED"
  | "SENT"
  | "VIEWED"
  | "ACCEPTED"
  | "DECLINED"
  | "EXPIRED"
  | "CONVERTED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE"
  | "DISPUTED"
  | "CREDITED";

export const ALLOWED_DOC_TRANSITIONS: Record<DocumentStatus, DocumentStatus[]> = {
  DRAFT: ["ISSUED"],
  ISSUED: [
    "SENT",
    "VIEWED",
    "ACCEPTED",
    "DECLINED",
    "EXPIRED",
    "CONVERTED",
    "PARTIALLY_PAID",
    "PAID",
    "OVERDUE",
    "DISPUTED",
    "CREDITED",
  ],
  SENT: [
    "VIEWED",
    "ACCEPTED",
    "DECLINED",
    "EXPIRED",
    "CONVERTED",
    "PARTIALLY_PAID",
    "PAID",
    "OVERDUE",
    "DISPUTED",
    "CREDITED",
  ],
  VIEWED: [
    "ACCEPTED",
    "DECLINED",
    "EXPIRED",
    "CONVERTED",
    "PARTIALLY_PAID",
    "PAID",
    "OVERDUE",
    "DISPUTED",
    "CREDITED",
  ],
  ACCEPTED: ["CONVERTED", "EXPIRED"],
  EXPIRED: ["ACCEPTED", "DECLINED", "CONVERTED"],
  DECLINED: [],
  CONVERTED: [],
  PARTIALLY_PAID: ["PAID", "OVERDUE", "DISPUTED", "CREDITED"],
  OVERDUE: ["PARTIALLY_PAID", "PAID", "DISPUTED", "CREDITED"],
  DISPUTED: ["SENT", "OVERDUE", "PARTIALLY_PAID", "PAID", "CREDITED"],
  PAID: ["CREDITED"],
  CREDITED: [],
};

const VALID_STATUSES_BY_DOC_TYPE: Record<DocumentType, Set<DocumentStatus>> = {
  QUOTE: new Set([
    "DRAFT",
    "ISSUED",
    "SENT",
    "VIEWED",
    "ACCEPTED",
    "DECLINED",
    "EXPIRED",
    "CONVERTED",
  ]),
  INVOICE: new Set([
    "DRAFT",
    "ISSUED",
    "SENT",
    "VIEWED",
    "PARTIALLY_PAID",
    "PAID",
    "OVERDUE",
    "DISPUTED",
    "CREDITED",
  ]),
  DEPOSIT: new Set([
    "DRAFT",
    "ISSUED",
    "SENT",
    "VIEWED",
    "PARTIALLY_PAID",
    "PAID",
    "OVERDUE",
    "DISPUTED",
    "CREDITED",
  ]),
  CREDIT_NOTE: new Set(["DRAFT", "ISSUED", "SENT", "VIEWED", "PAID"]),
};

export function getAllowedNextStatuses(
  docType: DocumentType,
  currentStatus: DocumentStatus
): DocumentStatus[] {
  const allowedForType = VALID_STATUSES_BY_DOC_TYPE[docType];
  if (!allowedForType.has(currentStatus)) {
    return [];
  }
  return ALLOWED_DOC_TRANSITIONS[currentStatus].filter((next) =>
    allowedForType.has(next)
  );
}

export function canTransitionStatus(
  docType: DocumentType,
  from: DocumentStatus,
  to: DocumentStatus
): boolean {
  return getAllowedNextStatuses(docType, from).includes(to);
}
