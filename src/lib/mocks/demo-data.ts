import type { MarketCode, ClientType } from "@/lib/billing/compliance";
import type {
  Locale,
  OperationNature,
  TaxRegime,
} from "@/lib/billing/money";
import { convertToReportingCents } from "@/lib/billing/money";
import type { PaymentScoreLabel } from "@/lib/billing/scoring";
import type { DocumentStatus, DocumentType } from "@/lib/billing/transitions";

export interface DemoClient {
  id: string;
  displayName: string;
  legalName: string;
  contactName: string;
  emailPrimary: string;
  emailBounced: boolean;
  countryCode: MarketCode;
  countryIso: string;
  clientType: ClientType;
  siren?: string;
  vatNumber?: string;
  taxId?: string;
  currency: string;
  locale: Locale;
  paymentTermsDays: number;
  remindersEnabled: boolean;
  tags: string[];
  paymentScoreLabel: PaymentScoreLabel;
  avgDaysToPay: number | null;
}

export interface DemoDocument {
  id: string;
  clientId: string;
  docType: DocumentType;
  docNumber: string | null; // NULL for drafts (zero sequence gaps)
  operationNature: OperationNature;
  status: DocumentStatus;
  marketScope: MarketCode;
  locale: Locale;
  issueDate: string; // YYYY-MM-DD
  dueDate: string | null;
  quoteValidUntil: string | null;
  currency: string;
  fxRateMicro: number;
  subtotalCents: number;
  taxTotalCents: number;
  totalCents: number;
  amountPaidCents: number;
  balanceDueCents: number;
  reportingTotalCents: number;
  reportingPaidCents: number;
  reportingBalanceDueCents: number;
  taxRegime: TaxRegime;
  daysOverdue: number;
  viewCount: number;
  publicNotes: string;
}

export interface DemoOpportunity {
  id: string;
  clientId: string;
  documentId: string | null;
  marketScope: MarketCode;
  ruleCode:
    | "QUOTE_UNVIEWED"
    | "QUOTE_STALLED"
    | "QUOTE_EXPIRED_OPEN"
    | "ACCEPTED_NOT_BILLED"
    | "CLIENT_DORMANT"
    | "DRAFT_ABANDONED"
    | "EMAIL_BOUNCED";
  priority: "HIGH" | "MEDIUM" | "LOW";
  titleFr: string;
  titleEn: string;
  detailFr: string;
  detailEn: string;
  potentialValueCents: number;
  currency: string;
  reportingValueCents: number;
  actionType: "REMIND" | "CONVERT" | "FIX_EMAIL" | "RESUME";
}

export interface DemoExpense {
  id: string;
  vendorName: string;
  category: string;
  expenseDate: string;
  marketScope: MarketCode;
  currency: string;
  reportingAmountCents: number;
}

export interface CashFlowPoint {
  monthKey: string;
  labelFr: string;
  labelEn: string;
  inflowsCents: number;
  outflowsCents: number;
}

export const DEMO_TODAY_ISO = "2026-12-19";

export const DEMO_CLIENTS: DemoClient[] = [
  {
    id: "cli-nordik",
    displayName: "Atelier Nordik SAS",
    legalName: "Atelier Nordik SAS",
    contactName: "Claire Moreau",
    emailPrimary: "finance@atelier-nordik.fr",
    emailBounced: false,
    countryCode: "FR",
    countryIso: "FR",
    clientType: "B2B",
    siren: "891234567",
    vatNumber: "FR64891234567",
    currency: "EUR",
    locale: "fr",
    paymentTermsDays: 30,
    remindersEnabled: true,
    tags: ["FR", "SaaS", "B2B"],
    paymentScoreLabel: "WATCH",
    avgDaysToPay: 38,
  },
  {
    id: "cli-epi",
    displayName: "Boulangerie L'Épi",
    legalName: "SARL Boulangerie L'Épi",
    contactName: "Marc Lefèvre",
    emailPrimary: "compta@boulangerie-lepi.fr",
    emailBounced: false,
    countryCode: "FR",
    countryIso: "FR",
    clientType: "B2B",
    siren: "784512369",
    vatNumber: "FR19784512369",
    currency: "EUR",
    locale: "fr",
    paymentTermsDays: 15,
    remindersEnabled: true,
    tags: ["FR", "Retail"],
    paymentScoreLabel: "RELIABLE",
    avgDaysToPay: 11,
  },
  {
    id: "cli-alpentech",
    displayName: "AlpenTech GmbH",
    legalName: "AlpenTech Solutions GmbH",
    contactName: "Lukas Weber",
    emailPrimary: "ap@alpentech.de",
    emailBounced: false,
    countryCode: "EU",
    countryIso: "DE",
    clientType: "B2B",
    vatNumber: "DE298765432",
    currency: "EUR",
    locale: "en",
    paymentTermsDays: 30,
    remindersEnabled: true,
    tags: ["UE", "DE", "Enterprise"],
    paymentScoreLabel: "RELIABLE",
    avgDaysToPay: 22,
  },
  {
    id: "cli-harbor",
    displayName: "Harbor Studio LLC",
    legalName: "Harbor Studio LLC",
    contactName: "Maya Lin",
    emailPrimary: "billing-old@harborstudio.co",
    emailBounced: true,
    countryCode: "US",
    countryIso: "US",
    clientType: "B2B",
    taxId: "94-3829104",
    currency: "USD",
    locale: "en",
    paymentTermsDays: 30,
    remindersEnabled: false,
    tags: ["US", "VIP", "Bounce"],
    paymentScoreLabel: "LATE_PRONE",
    avgDaysToPay: 44,
  },
];

// 1 USD = 0.925000 EUR
const USD_TO_EUR_MICRO = 925_000;

export const DEMO_DOCUMENTS: DemoDocument[] = [
  {
    id: "doc-fa-2026-0041",
    clientId: "cli-nordik",
    docType: "INVOICE",
    docNumber: "FA-2026-0041",
    operationNature: "SERVICES",
    status: "PARTIALLY_PAID",
    marketScope: "FR",
    locale: "fr",
    issueDate: "2026-11-28",
    dueDate: "2026-12-28",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 400_000,
    taxTotalCents: 80_000,
    totalCents: 480_000,
    amountPaidCents: 288_000,
    balanceDueCents: 192_000,
    reportingTotalCents: 480_000,
    reportingPaidCents: 288_000,
    reportingBalanceDueCents: 192_000,
    taxRegime: "STANDARD",
    daysOverdue: 0,
    viewCount: 4,
    publicNotes: "Acompte 60 % encaissé — solde à la livraison.",
  },
  {
    id: "doc-fa-2026-0038",
    clientId: "cli-nordik",
    docType: "INVOICE",
    docNumber: "FA-2026-0038",
    operationNature: "SERVICES",
    status: "OVERDUE",
    marketScope: "FR",
    locale: "fr",
    issueDate: "2026-11-07",
    dueDate: "2026-12-07",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 290_000,
    taxTotalCents: 58_000,
    totalCents: 348_000,
    amountPaidCents: 0,
    balanceDueCents: 348_000,
    reportingTotalCents: 348_000,
    reportingPaidCents: 0,
    reportingBalanceDueCents: 348_000,
    taxRegime: "STANDARD",
    daysOverdue: 12,
    viewCount: 2,
    publicNotes: "Accompagnement architecture produit Q4.",
  },
  {
    id: "doc-fa-2026-0042",
    clientId: "cli-epi",
    docType: "INVOICE",
    docNumber: "FA-2026-0042",
    operationNature: "GOODS",
    status: "PAID",
    marketScope: "FR",
    locale: "fr",
    issueDate: "2026-12-02",
    dueDate: "2026-12-17",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 240_000,
    taxTotalCents: 13_200, // TVA 5,5 %
    totalCents: 253_200,
    amountPaidCents: 253_200,
    balanceDueCents: 0,
    reportingTotalCents: 253_200,
    reportingPaidCents: 253_200,
    reportingBalanceDueCents: 0,
    taxRegime: "STANDARD",
    daysOverdue: 0,
    viewCount: 1,
    publicNotes: "Fourniture emballages & présentoirs (TVA 5,5 %).",
  },
  {
    id: "doc-draft-epi",
    clientId: "cli-epi",
    docType: "INVOICE",
    docNumber: null,
    operationNature: "GOODS",
    status: "DRAFT",
    marketScope: "FR",
    locale: "fr",
    issueDate: "2026-12-14",
    dueDate: "2026-12-29",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 145_000,
    taxTotalCents: 7_975,
    totalCents: 152_975,
    amountPaidCents: 0,
    balanceDueCents: 152_975,
    reportingTotalCents: 152_975,
    reportingPaidCents: 0,
    reportingBalanceDueCents: 152_975,
    taxRegime: "STANDARD",
    daysOverdue: 0,
    viewCount: 0,
    publicNotes: "Réassort décembre — brouillon prêt à vérifier.",
  },
  {
    id: "doc-dv-2026-0019",
    clientId: "cli-alpentech",
    docType: "QUOTE",
    docNumber: "DV-2026-0019",
    operationNature: "SERVICES",
    status: "VIEWED",
    marketScope: "EU",
    locale: "en",
    issueDate: "2026-12-04",
    dueDate: null,
    quoteValidUntil: "2026-12-31",
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 680_000,
    taxTotalCents: 0,
    totalCents: 680_000,
    amountPaidCents: 0,
    balanceDueCents: 680_000,
    reportingTotalCents: 680_000,
    reportingPaidCents: 0,
    reportingBalanceDueCents: 680_000,
    taxRegime: "REVERSE_CHARGE",
    daysOverdue: 0,
    viewCount: 3,
    publicNotes: "Reverse charge (Art. 196 Directive 2006/112/EC).",
  },
  {
    id: "doc-fa-2026-0039",
    clientId: "cli-alpentech",
    docType: "INVOICE",
    docNumber: "FA-2026-0039",
    operationNature: "SERVICES",
    status: "PAID",
    marketScope: "EU",
    locale: "en",
    issueDate: "2026-11-15",
    dueDate: "2026-12-15",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 520_000,
    taxTotalCents: 0,
    totalCents: 520_000,
    amountPaidCents: 520_000,
    balanceDueCents: 0,
    reportingTotalCents: 520_000,
    reportingPaidCents: 520_000,
    reportingBalanceDueCents: 0,
    taxRegime: "REVERSE_CHARGE",
    daysOverdue: 0,
    viewCount: 2,
    publicNotes: "EU B2B Reverse charge settled via SEPA.",
  },
  {
    id: "doc-dv-2026-0021",
    clientId: "cli-harbor",
    docType: "QUOTE",
    docNumber: "DV-2026-0021",
    operationNature: "SERVICES",
    status: "ACCEPTED",
    marketScope: "US",
    locale: "en",
    issueDate: "2026-12-10",
    dueDate: null,
    quoteValidUntil: "2027-01-10",
    currency: "USD",
    fxRateMicro: USD_TO_EUR_MICRO,
    subtotalCents: 600_000,
    taxTotalCents: 49_500, // 8.25% US Sales Tax -> $6,495.00
    totalCents: 649_500,
    amountPaidCents: 0,
    balanceDueCents: 649_500,
    reportingTotalCents: convertToReportingCents(649_500, USD_TO_EUR_MICRO),
    reportingPaidCents: 0,
    reportingBalanceDueCents: convertToReportingCents(
      649_500,
      USD_TO_EUR_MICRO
    ),
    taxRegime: "US_SALES_TAX",
    daysOverdue: 0,
    viewCount: 5,
    publicNotes: "Net 30 · US Sales Tax 8.25% applied.",
  },
  {
    id: "doc-fa-2026-0040",
    clientId: "cli-harbor",
    docType: "INVOICE",
    docNumber: "FA-2026-0040",
    operationNature: "SERVICES",
    status: "OVERDUE",
    marketScope: "US",
    locale: "en",
    issueDate: "2026-11-10",
    dueDate: "2026-12-10",
    quoteValidUntil: null,
    currency: "USD",
    fxRateMicro: USD_TO_EUR_MICRO,
    subtotalCents: 600_000,
    taxTotalCents: 49_500,
    totalCents: 649_500,
    amountPaidCents: 0,
    balanceDueCents: 649_500,
    reportingTotalCents: convertToReportingCents(649_500, USD_TO_EUR_MICRO),
    reportingPaidCents: 0,
    reportingBalanceDueCents: convertToReportingCents(
      649_500,
      USD_TO_EUR_MICRO
    ),
    taxRegime: "US_SALES_TAX",
    daysOverdue: 9,
    viewCount: 1,
    publicNotes: "PO-2026-44 · ACH / Wire instructions attached.",
  },
];

export const DEMO_OPPORTUNITIES: DemoOpportunity[] = [
  {
    id: "opp-harbor-bounce",
    clientId: "cli-harbor",
    documentId: "doc-fa-2026-0040",
    marketScope: "US",
    ruleCode: "EMAIL_BOUNCED",
    priority: "HIGH",
    titleFr: "Email rebondi · Harbor Studio LLC",
    titleEn: "Bounced email · Harbor Studio LLC",
    detailFr:
      "La relance sur FA-2026-0040 a rebondi (billing-old@harborstudio.co). Mettez à jour le contact pour réactiver Recover.",
    detailEn:
      "Reminder for FA-2026-0040 bounced (billing-old@harborstudio.co). Update email to resume Recover.",
    potentialValueCents: 649_500,
    currency: "USD",
    reportingValueCents: convertToReportingCents(649_500, USD_TO_EUR_MICRO),
    actionType: "FIX_EMAIL",
  },
  {
    id: "opp-harbor-accepted",
    clientId: "cli-harbor",
    documentId: "doc-dv-2026-0021",
    marketScope: "US",
    ruleCode: "ACCEPTED_NOT_BILLED",
    priority: "HIGH",
    titleFr: "Devis accepté non facturé · Harbor Studio LLC",
    titleEn: "Accepted quote unbilled · Harbor Studio LLC",
    detailFr:
      "DV-2026-0021 accepté depuis 4 jours ($6,495.00) sans facture générée.",
    detailEn:
      "DV-2026-0021 accepted 4 days ago ($6,495.00) with no invoice issued yet.",
    potentialValueCents: 649_500,
    currency: "USD",
    reportingValueCents: convertToReportingCents(649_500, USD_TO_EUR_MICRO),
    actionType: "CONVERT",
  },
  {
    id: "opp-alpentech-stalled",
    clientId: "cli-alpentech",
    documentId: "doc-dv-2026-0019",
    marketScope: "EU",
    ruleCode: "QUOTE_STALLED",
    priority: "HIGH",
    titleFr: "Devis chaud sans réponse · AlpenTech GmbH",
    titleEn: "Hot quote stalled · AlpenTech GmbH",
    detailFr:
      "DV-2026-0019 consulté 3 fois mais sans réponse depuis 9 jours (6 800,00 €).",
    detailEn:
      "DV-2026-0019 viewed 3 times with no reply for 9 days (€6,800.00).",
    potentialValueCents: 680_000,
    currency: "EUR",
    reportingValueCents: 680_000,
    actionType: "REMIND",
  },
  {
    id: "opp-nordik-overdue",
    clientId: "cli-nordik",
    documentId: "doc-fa-2026-0038",
    marketScope: "FR",
    ruleCode: "QUOTE_UNVIEWED",
    priority: "MEDIUM",
    titleFr: "Retard J+12 · Atelier Nordik SAS",
    titleEn: "12 days overdue · Atelier Nordik SAS",
    detailFr:
      "FA-2026-0038 échue depuis 12 jours (3 480,00 €) — relance ferme J+15 prête.",
    detailEn:
      "FA-2026-0038 is 12 days past due (€3,480.00) — firm J+15 follow-up ready.",
    potentialValueCents: 348_000,
    currency: "EUR",
    reportingValueCents: 348_000,
    actionType: "REMIND",
  },
  {
    id: "opp-epi-draft",
    clientId: "cli-epi",
    documentId: "doc-draft-epi",
    marketScope: "FR",
    ruleCode: "DRAFT_ABANDONED",
    priority: "LOW",
    titleFr: "Brouillon en attente · Boulangerie L'Épi",
    titleEn: "Pending draft · Boulangerie L'Épi",
    detailFr:
      "Facture brouillon créée il y a 5 jours (1 529,75 €) non finalisée.",
    detailEn:
      "Draft invoice created 5 days ago (€1,529.75) still unissued.",
    potentialValueCents: 152_975,
    currency: "EUR",
    reportingValueCents: 152_975,
    actionType: "RESUME",
  },
];

export const DEMO_EXPENSES: DemoExpense[] = [
  {
    id: "exp-1",
    vendorName: "Vercel & Supabase Cloud",
    category: "SOFTWARE",
    expenseDate: "2026-12-05",
    marketScope: "US",
    currency: "USD",
    reportingAmountCents: 68_000,
  },
  {
    id: "exp-2",
    vendorName: "Cabinet Expertise Paris",
    category: "SUBCONTRACTING",
    expenseDate: "2026-12-08",
    marketScope: "FR",
    currency: "EUR",
    reportingAmountCents: 185_000,
  },
  {
    id: "exp-3",
    vendorName: "Hetzner EU Compute",
    category: "SOFTWARE",
    expenseDate: "2026-12-12",
    marketScope: "EU",
    currency: "EUR",
    reportingAmountCents: 42_000,
  },
  {
    id: "exp-4",
    vendorName: "LinkedIn Ads Q4",
    category: "MARKETING",
    expenseDate: "2026-12-14",
    marketScope: "FR",
    currency: "EUR",
    reportingAmountCents: 95_000,
  },
];

export const DEMO_CASHFLOW_BY_MARKET: Record<MarketCode | "ALL", CashFlowPoint[]> = {
  ALL: [
    { monthKey: "2026-07", labelFr: "Juil", labelEn: "Jul", inflowsCents: 920_000, outflowsCents: 310_000 },
    { monthKey: "2026-08", labelFr: "Août", labelEn: "Aug", inflowsCents: 840_000, outflowsCents: 290_000 },
    { monthKey: "2026-09", labelFr: "Sept", labelEn: "Sep", inflowsCents: 1_190_000, outflowsCents: 360_000 },
    { monthKey: "2026-10", labelFr: "Oct", labelEn: "Oct", inflowsCents: 1_340_000, outflowsCents: 410_000 },
    { monthKey: "2026-11", labelFr: "Nov", labelEn: "Nov", inflowsCents: 1_480_000, outflowsCents: 495_000 },
    { monthKey: "2026-12", labelFr: "Déc", labelEn: "Dec", inflowsCents: 1_692_000, outflowsCents: 390_000 },
  ],
  FR: [
    { monthKey: "2026-07", labelFr: "Juil", labelEn: "Jul", inflowsCents: 460_000, outflowsCents: 160_000 },
    { monthKey: "2026-08", labelFr: "Août", labelEn: "Aug", inflowsCents: 390_000, outflowsCents: 145_000 },
    { monthKey: "2026-09", labelFr: "Sept", labelEn: "Sep", inflowsCents: 540_000, outflowsCents: 185_000 },
    { monthKey: "2026-10", labelFr: "Oct", labelEn: "Oct", inflowsCents: 610_000, outflowsCents: 210_000 },
    { monthKey: "2026-11", labelFr: "Nov", labelEn: "Nov", inflowsCents: 680_000, outflowsCents: 280_000 },
    { monthKey: "2026-12", labelFr: "Déc", labelEn: "Dec", inflowsCents: 741_200, outflowsCents: 280_000 },
  ],
  EU: [
    { monthKey: "2026-07", labelFr: "Juil", labelEn: "Jul", inflowsCents: 250_000, outflowsCents: 75_000 },
    { monthKey: "2026-08", labelFr: "Août", labelEn: "Aug", inflowsCents: 260_000, outflowsCents: 70_000 },
    { monthKey: "2026-09", labelFr: "Sept", labelEn: "Sep", inflowsCents: 340_000, outflowsCents: 90_000 },
    { monthKey: "2026-10", labelFr: "Oct", labelEn: "Oct", inflowsCents: 390_000, outflowsCents: 95_000 },
    { monthKey: "2026-11", labelFr: "Nov", labelEn: "Nov", inflowsCents: 450_000, outflowsCents: 105_000 },
    { monthKey: "2026-12", labelFr: "Déc", labelEn: "Dec", inflowsCents: 520_000, outflowsCents: 42_000 },
  ],
  US: [
    { monthKey: "2026-07", labelFr: "Juil", labelEn: "Jul", inflowsCents: 210_000, outflowsCents: 75_000 },
    { monthKey: "2026-08", labelFr: "Août", labelEn: "Aug", inflowsCents: 190_000, outflowsCents: 75_000 },
    { monthKey: "2026-09", labelFr: "Sept", labelEn: "Sep", inflowsCents: 310_000, outflowsCents: 85_000 },
    { monthKey: "2026-10", labelFr: "Oct", labelEn: "Oct", inflowsCents: 340_000, outflowsCents: 105_000 },
    { monthKey: "2026-11", labelFr: "Nov", labelEn: "Nov", inflowsCents: 350_000, outflowsCents: 110_000 },
    { monthKey: "2026-12", labelFr: "Déc", labelEn: "Dec", inflowsCents: 430_800, outflowsCents: 68_000 },
  ],
};

export interface PilotAggregates {
  billedCents: number;
  collectedCents: number;
  pendingCents: number;
  overdueCents: number;
  expensesCents: number;
  estimatedNetCents: number;
  recoveryRatePercent: number;
  opportunitiesValueCents: number;
  opportunitiesCount: number;
  activeInvoiceCount: number;
}

export function computeDemoPilotAggregates(
  market: MarketCode | "ALL"
): PilotAggregates {
  const docs = DEMO_DOCUMENTS.filter(
    (d) =>
      (market === "ALL" || d.marketScope === market) &&
      (d.docType === "INVOICE" || d.docType === "DEPOSIT") &&
      d.status !== "DRAFT" &&
      d.status !== "CREDITED"
  );

  const billedCents = docs.reduce((s, d) => s + d.reportingTotalCents, 0);
  const collectedCents = docs.reduce((s, d) => s + d.reportingPaidCents, 0);
  const overdueCents = docs
    .filter((d) => d.status === "OVERDUE")
    .reduce((s, d) => s + d.reportingBalanceDueCents, 0);
  const pendingCents = docs
    .filter((d) => d.status !== "OVERDUE" && d.status !== "PAID")
    .reduce((s, d) => s + d.reportingBalanceDueCents, 0);

  const expensesCents = DEMO_EXPENSES.filter(
    (e) => market === "ALL" || e.marketScope === market
  ).reduce((s, e) => s + e.reportingAmountCents, 0);

  const opps = DEMO_OPPORTUNITIES.filter(
    (o) => market === "ALL" || o.marketScope === market
  );

  const recoveryRatePercent =
    billedCents > 0 ? Math.round((collectedCents / billedCents) * 100) : 0;

  return {
    billedCents,
    collectedCents,
    pendingCents,
    overdueCents,
    expensesCents,
    estimatedNetCents: billedCents - expensesCents,
    recoveryRatePercent,
    opportunitiesValueCents: opps.reduce((s, o) => s + o.reportingValueCents, 0),
    opportunitiesCount: opps.length,
    activeInvoiceCount: docs.length,
  };
}
