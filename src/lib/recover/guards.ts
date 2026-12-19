export interface GuardCheckInput {
  orgRemindersGlobalEnabled: boolean;
  clientRemindersEnabled: boolean;
  clientEmailBounced: boolean;
  clientEmail: string;
  docType: "QUOTE" | "INVOICE" | "DEPOSIT" | "CREDIT_NOTE";
  docLockedAt: string | null;
  docStatus: string;
  balanceDueCents: number;
  docRemindersPaused: boolean;
  cycleKey: string;
  existingCycleKeys: Set<string>;
}

export type GuardResult =
  | { allowed: true }
  | { allowed: false; guardNumber: number; skipReason: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ELIGIBLE_STATUSES = new Set([
  "SENT",
  "VIEWED",
  "PARTIALLY_PAID",
  "OVERDUE",
]);

/**
 * Evaluates all 8 atomic pre-send guards for Avelonn Recover.
 */
export function evaluateReminderGuards(input: GuardCheckInput): GuardResult {
  // 1. Organization global flag
  if (!input.orgRemindersGlobalEnabled) {
    return {
      allowed: false,
      guardNumber: 1,
      skipReason: "GUARD_1_ORG_REMINDERS_DISABLED",
    };
  }

  // 2. Client flag
  if (!input.clientRemindersEnabled) {
    return {
      allowed: false,
      guardNumber: 2,
      skipReason: "GUARD_2_CLIENT_REMINDERS_DISABLED",
    };
  }

  // 3. No bounce & valid syntax
  if (input.clientEmailBounced || !EMAIL_RE.test(input.clientEmail.trim())) {
    return {
      allowed: false,
      guardNumber: 3,
      skipReason: input.clientEmailBounced
        ? "GUARD_3_CLIENT_EMAIL_BOUNCED"
        : "GUARD_3_INVALID_EMAIL",
    };
  }

  // 4. Eligible document type & locked
  if (
    (input.docType !== "INVOICE" && input.docType !== "DEPOSIT") ||
    input.docLockedAt === null
  ) {
    return {
      allowed: false,
      guardNumber: 4,
      skipReason: "GUARD_4_DOC_NOT_ISSUED_INVOICE",
    };
  }

  // 5. Eligible lifecycle status (excludes DRAFT, PAID, CREDITED, DISPUTED)
  if (!ELIGIBLE_STATUSES.has(input.docStatus)) {
    return {
      allowed: false,
      guardNumber: 5,
      skipReason: `GUARD_5_INELIGIBLE_STATUS_${input.docStatus}`,
    };
  }

  // 6. Positive remaining balance
  if (input.balanceDueCents <= 0) {
    return {
      allowed: false,
      guardNumber: 6,
      skipReason: "GUARD_6_ZERO_BALANCE",
    };
  }

  // 7. Document not paused
  if (input.docRemindersPaused) {
    return {
      allowed: false,
      guardNumber: 7,
      skipReason: "GUARD_7_DOC_PAUSED",
    };
  }

  // 8. Cycle idempotency
  if (input.existingCycleKeys.has(input.cycleKey)) {
    return {
      allowed: false,
      guardNumber: 8,
      skipReason: `GUARD_8_ALREADY_SENT_${input.cycleKey}`,
    };
  }

  return { allowed: true };
}
