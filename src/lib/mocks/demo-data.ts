import type { MarketCode, ClientType } from "@/lib/billing/compliance";
import type {
  LineItemType,
  Locale,
  OperationNature,
  TaxRegime,
} from "@/lib/billing/money";
import {
  computeDocumentTotals,
  convertToReportingCents,
} from "@/lib/billing/money";
import type { PaymentScoreLabel } from "@/lib/billing/scoring";
import type { DocumentStatus, DocumentType } from "@/lib/billing/transitions";
import type { PostalAddress } from "@/lib/billing/view-model";

export interface DemoOrganization {
  id: string;
  legalName: string;
  tradeName: string;
  countryCode: MarketCode;
  defaultCurrency: string;
  reportingCurrency: string;
  defaultLocale: Locale;
  legalForm: string;
  shareCapitalCents: number;
  rcsCity: string;
  siren: string;
  siret: string;
  vatNumber: string;
  ein: string;
  billingAddress: PostalAddress;
  taxRegimeDefault: TaxRegime;
  vatOnDebits: boolean;
  defaultTaxRateBps: number;
  latePenaltyRateBps: number;
  recoveryIndemnityEnabled: boolean;
  earlyPaymentDiscountNote: string;
  iban: string;
  bic: string;
  achRouting: string;
  achAccount: string;
  paymentLinkUrl: string;
  replyToEmail: string;
  reminderTimezone: string;
  reminderSendHour: number;
  reminderWeekdaysOnly: boolean;
  remindersGlobalEnabled: boolean;
}

export interface DemoTeamMember {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "member" | "accountant";
}

export interface DemoCatalogItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  itemType: LineItemType;
  unit: string;
  unitPriceCents: number;
  currency: string;
  defaultTaxRateBps: number;
}

export interface DemoDocumentLine {
  id: string;
  catalogItemId: string | null;
  lineType: LineItemType;
  description: string;
  quantityMilli: number;
  unit: string;
  unitPriceCents: number;
  discountBps: number;
  taxRateBps: number;
}

export interface DemoClient {
  id: string;
  displayName: string;
  legalName: string;
  contactName: string;
  emailPrimary: string;
  emailCc: string[];
  emailBounced: boolean;
  phone: string;
  countryCode: MarketCode;
  countryIso: string;
  clientType: ClientType;
  billingAddress: PostalAddress;
  shippingAddress?: PostalAddress | null;
  siren?: string;
  vatNumber?: string;
  taxId?: string;
  currency: string;
  locale: Locale;
  defaultTaxRegime?: TaxRegime;
  paymentTermsDays: number;
  remindersEnabled: boolean;
  tags: string[];
  internalNotes: string;
  paymentScoreLabel: PaymentScoreLabel;
  avgDaysToPay: number | null;
}

export interface DemoDocument {
  id: string;
  clientId: string;
  parentDocumentId?: string | null;
  docType: DocumentType;
  docNumber: string | null; // NULL for drafts (zero sequence gaps)
  operationNature: OperationNature;
  status: DocumentStatus;
  marketScope: MarketCode;
  locale: Locale;
  poNumber?: string | null;
  issueDate: string; // YYYY-MM-DD
  serviceOrDeliveryDate: string | null;
  dueDate: string | null;
  quoteValidUntil: string | null;
  currency: string;
  fxRateMicro: number;
  subtotalCents: number;
  discountCents: number;
  taxTotalCents: number;
  totalCents: number;
  amountPaidCents: number;
  balanceDueCents: number;
  reportingTotalCents: number;
  reportingPaidCents: number;
  reportingBalanceDueCents: number;
  taxRegime: TaxRegime;
  vatOnDebits: boolean;
  hasDistinctShippingAddress?: boolean;
  shippingAddress?: PostalAddress | null;
  daysOverdue: number;
  viewCount: number;
  lockedAt: string | null;
  remindersPaused: boolean;
  disputeReason?: string | null;
  creditReason?: string | null;
  publicNotes: string;
  internalNotes: string;
  lines: DemoDocumentLine[];
}

export interface DemoPayment {
  id: string;
  documentId: string;
  amountCents: number;
  currency: string;
  reportingAmountCents: number;
  paymentDate: string;
  method:
    | "BANK_TRANSFER"
    | "SEPA"
    | "ACH"
    | "WIRE"
    | "CARD"
    | "STRIPE"
    | "CHECK"
    | "CASH"
    | "OTHER";
  reference: string;
  note: string;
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
  status: "OPEN" | "SNOOZED" | "WON" | "DISMISSED";
  snoozedUntil?: string | null;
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
  category:
    | "SOFTWARE"
    | "SUBCONTRACTING"
    | "MARKETING"
    | "PAYROLL"
    | "TAXES"
    | "OFFICE"
    | "OTHER";
  expenseDate: string;
  marketScope: MarketCode;
  currency: string;
  amountCents: number;
  taxCents: number;
  reportingAmountCents: number;
  status: "PAID" | "SCHEDULED";
  notes: string;
}

export interface DemoReminderRule {
  id: string;
  name: string;
  cycleKey: string;
  offsetDays: number;
  tone: "FRIENDLY" | "NEUTRAL" | "FIRM" | "FINAL";
  marketScope: "ALL" | MarketCode;
  subjectFr: string;
  bodyFr: string;
  subjectEn: string;
  bodyEn: string;
  ccOrgOwner: boolean;
  createFollowupTask: boolean;
  isActive: boolean;
}

export interface DemoReminderLog {
  id: string;
  documentId: string;
  clientId: string;
  cycleKey: string;
  triggerType: "AUTO" | "MANUAL" | "INITIAL_SEND";
  recipientEmail: string;
  subjectRendered: string;
  status:
    | "QUEUED"
    | "SENT"
    | "DELIVERED"
    | "OPENED"
    | "BOUNCED"
    | "COMPLAINED"
    | "FAILED"
    | "SKIPPED";
  skipReason?: string;
  createdAt: string;
}

export interface DemoClientInteraction {
  id: string;
  clientId: string;
  documentId?: string;
  kind:
    | "NOTE"
    | "CALL"
    | "MEETING"
    | "EMAIL_SENT"
    | "REMINDER_SENT"
    | "STATUS_CHANGE"
    | "PAYMENT"
    | "DISPUTE"
    | "FOLLOWUP_TASK";
  summary: string;
  body?: string;
  createdAt: string;
}

export interface CashFlowPoint {
  monthKey: string;
  labelFr: string;
  labelEn: string;
  inflowsCents: number;
  outflowsCents: number;
}

export const DEMO_TODAY_ISO = "2026-12-19";
const USD_TO_EUR_MICRO = 925_000;

export const DEMO_ORGANIZATION: DemoOrganization = {
  id: "org-avelonn-demo",
  legalName: "Agence Avelonn SAS",
  tradeName: "Avelonn",
  countryCode: "FR",
  defaultCurrency: "EUR",
  reportingCurrency: "EUR",
  defaultLocale: "fr",
  legalForm: "SAS",
  shareCapitalCents: 2_500_000,
  rcsCity: "Paris",
  siren: "914582310",
  siret: "91458231000018",
  vatNumber: "FR48914582310",
  ein: "88-4129041",
  billingAddress: {
    line1: "42 Rue de Maubeuge",
    postalCode: "75009",
    city: "Paris",
    country: "France",
  },
  taxRegimeDefault: "STANDARD",
  vatOnDebits: false,
  defaultTaxRateBps: 2000,
  latePenaltyRateBps: 1000,
  recoveryIndemnityEnabled: true,
  earlyPaymentDiscountNote: "néant",
  iban: "FR76 3000 6000 0112 3456 7890 189",
  bic: "AGRIFRPP",
  achRouting: "021000021",
  achAccount: "9842019481",
  paymentLinkUrl: "https://pay.avelonn.com/demo",
  replyToEmail: "finance@avelonn.com",
  reminderTimezone: "Europe/Paris",
  reminderSendHour: 9,
  reminderWeekdaysOnly: true,
  remindersGlobalEnabled: true,
};

export const DEMO_TEAM_MEMBERS: DemoTeamMember[] = [
  { id: "usr-1", name: "Alex Martin", email: "alex@avelonn.com", role: "owner" },
  {
    id: "usr-2",
    name: "Camille Laurent",
    email: "camille@avelonn.com",
    role: "admin",
  },
  {
    id: "usr-3",
    name: "Cabinet Fiduciaire",
    email: "expert@fiduciaire-paris.fr",
    role: "accountant",
  },
];

export const DEMO_CATALOG_ITEMS: DemoCatalogItem[] = [
  {
    id: "cat-1",
    sku: "SRV-ARCH",
    name: "Architecture Produit & Design SaaS",
    description: "Sprint architecture Next.js / Supabase et UI system",
    itemType: "SERVICES",
    unit: "forfait",
    unitPriceCents: 240_000,
    currency: "EUR",
    defaultTaxRateBps: 2000,
  },
  {
    id: "cat-2",
    sku: "SRV-EINV",
    name: "Audit & Déploiement E-Invoicing",
    description: "Mise en conformité Factur-X / EN 16931 et formation équipe",
    itemType: "SERVICES",
    unit: "jour",
    unitPriceCents: 95_000,
    currency: "EUR",
    defaultTaxRateBps: 2000,
  },
  {
    id: "cat-3",
    sku: "GDS-PACK",
    name: "Coffrets & Emballages Éco-conçus",
    description: "Lot de 500 présentoirs & emballages alimentaires",
    itemType: "GOODS",
    unit: "lot",
    unitPriceCents: 120_000,
    currency: "EUR",
    defaultTaxRateBps: 550,
  },
  {
    id: "cat-4",
    sku: "SRV-US-RET",
    name: "Advisory & Revenue Operations Sprint",
    description: "US market billing automation & Recover workflow setup",
    itemType: "SERVICES",
    unit: "sprint",
    unitPriceCents: 600_000,
    currency: "USD",
    defaultTaxRateBps: 825,
  },
];

export const DEMO_CLIENTS: DemoClient[] = [
  {
    id: "cli-nordik",
    displayName: "Atelier Nordik SAS",
    legalName: "Atelier Nordik SAS",
    contactName: "Claire Moreau",
    emailPrimary: "finance@atelier-nordik.fr",
    emailCc: ["claire.moreau@atelier-nordik.fr"],
    emailBounced: false,
    phone: "+33 1 84 60 12 45",
    countryCode: "FR",
    countryIso: "FR",
    clientType: "B2B",
    billingAddress: {
      line1: "18 Quai de Jemmapes",
      postalCode: "75010",
      city: "Paris",
      country: "France",
    },
    siren: "891234567",
    vatNumber: "FR64891234567",
    currency: "EUR",
    locale: "fr",
    defaultTaxRegime: "STANDARD",
    paymentTermsDays: 30,
    remindersEnabled: true,
    tags: ["FR", "SaaS", "B2B"],
    internalNotes:
      "Client stratégique : valider les jalons avec Claire avant envoi de la facture de solde.",
    paymentScoreLabel: "WATCH",
    avgDaysToPay: 38,
  },
  {
    id: "cli-epi",
    displayName: "Boulangerie L'Épi",
    legalName: "SARL Boulangerie L'Épi",
    contactName: "Marc Lefèvre",
    emailPrimary: "compta@boulangerie-lepi.fr",
    emailCc: [],
    emailBounced: false,
    phone: "+33 4 72 18 90 11",
    countryCode: "FR",
    countryIso: "FR",
    clientType: "B2B",
    billingAddress: {
      line1: "7 Rue Mercière",
      postalCode: "69002",
      city: "Lyon",
      country: "France",
    },
    shippingAddress: {
      line1: "Entrepôt Nord, 12 Rue des Docks",
      postalCode: "69009",
      city: "Lyon",
      country: "France",
    },
    siren: "784512369",
    vatNumber: "FR19784512369",
    currency: "EUR",
    locale: "fr",
    defaultTaxRegime: "STANDARD",
    paymentTermsDays: 15,
    remindersEnabled: true,
    tags: ["FR", "Retail"],
    internalNotes: "Livraison directe à l'entrepôt Nord le mardi matin.",
    paymentScoreLabel: "RELIABLE",
    avgDaysToPay: 11,
  },
  {
    id: "cli-alpentech",
    displayName: "AlpenTech GmbH",
    legalName: "AlpenTech Solutions GmbH",
    contactName: "Lukas Weber",
    emailPrimary: "ap@alpentech.de",
    emailCc: ["lukas.weber@alpentech.de"],
    emailBounced: false,
    phone: "+49 89 4120 7740",
    countryCode: "EU",
    countryIso: "DE",
    clientType: "B2B",
    billingAddress: {
      line1: "Maximilianstraße 35",
      postalCode: "80539",
      city: "München",
      country: "Germany",
    },
    vatNumber: "DE298765432",
    currency: "EUR",
    locale: "en",
    defaultTaxRegime: "REVERSE_CHARGE",
    paymentTermsDays: 30,
    remindersEnabled: true,
    tags: ["UE", "DE", "Enterprise"],
    internalNotes: "Auto-liquidation systématique (Reverse Charge DE).",
    paymentScoreLabel: "RELIABLE",
    avgDaysToPay: 22,
  },
  {
    id: "cli-harbor",
    displayName: "Harbor Studio LLC",
    legalName: "Harbor Studio LLC",
    contactName: "Maya Lin",
    emailPrimary: "billing-old@harborstudio.co",
    emailCc: ["maya@harborstudio.co"],
    emailBounced: true,
    phone: "+1 (415) 890-2314",
    countryCode: "US",
    countryIso: "US",
    clientType: "B2B",
    billingAddress: {
      line1: "548 Market St, Suite 41200",
      postalCode: "94104",
      city: "San Francisco",
      state: "CA",
      country: "United States",
    },
    taxId: "94-3829104",
    currency: "USD",
    locale: "en",
    defaultTaxRegime: "US_SALES_TAX",
    paymentTermsDays: 30,
    remindersEnabled: false,
    tags: ["US", "VIP", "Bounce"],
    internalNotes:
      "W-9 archivé. Adresse billing-old@ rebondie : contacter Maya pour confirmer ap@harborstudio.co.",
    paymentScoreLabel: "LATE_PRONE",
    avgDaysToPay: 44,
  },
];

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
    serviceOrDeliveryDate: "2026-11-28",
    dueDate: "2026-12-28",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 400_000,
    discountCents: 0,
    taxTotalCents: 80_000,
    totalCents: 480_000,
    amountPaidCents: 288_000,
    balanceDueCents: 192_000,
    reportingTotalCents: 480_000,
    reportingPaidCents: 288_000,
    reportingBalanceDueCents: 192_000,
    taxRegime: "STANDARD",
    vatOnDebits: false,
    daysOverdue: 0,
    viewCount: 4,
    lockedAt: "2026-11-28T10:15:00Z",
    remindersPaused: false,
    publicNotes: "Acompte 60 % encaissé — solde à la livraison.",
    internalNotes: "Solde prévu fin décembre après recette.",
    lines: [
      {
        id: "l-41-1",
        catalogItemId: "cat-1",
        lineType: "SERVICES",
        description: "Architecture Produit & Design System SaaS",
        quantityMilli: 1000,
        unit: "forfait",
        unitPriceCents: 240_000,
        discountBps: 0,
        taxRateBps: 2000,
      },
      {
        id: "l-41-2",
        catalogItemId: "cat-2",
        lineType: "SERVICES",
        description: "Intégration moteur facturation & conformité",
        quantityMilli: 1000,
        unit: "forfait",
        unitPriceCents: 160_000,
        discountBps: 0,
        taxRateBps: 2000,
      },
    ],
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
    serviceOrDeliveryDate: "2026-11-07",
    dueDate: "2026-12-07",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 290_000,
    discountCents: 0,
    taxTotalCents: 58_000,
    totalCents: 348_000,
    amountPaidCents: 0,
    balanceDueCents: 348_000,
    reportingTotalCents: 348_000,
    reportingPaidCents: 0,
    reportingBalanceDueCents: 348_000,
    taxRegime: "STANDARD",
    vatOnDebits: false,
    daysOverdue: 12,
    viewCount: 2,
    lockedAt: "2026-11-07T09:30:00Z",
    remindersPaused: false,
    publicNotes: "Accompagnement architecture produit Q4.",
    internalNotes: "Relance J+7 envoyée sans réponse, J+15 programmée.",
    lines: [
      {
        id: "l-38-1",
        catalogItemId: "cat-2",
        lineType: "SERVICES",
        description: "Accompagnement architecture produit Q4",
        quantityMilli: 1000,
        unit: "forfait",
        unitPriceCents: 290_000,
        discountBps: 0,
        taxRateBps: 2000,
      },
    ],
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
    serviceOrDeliveryDate: "2026-12-02",
    dueDate: "2026-12-17",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 240_000,
    discountCents: 0,
    taxTotalCents: 13_200,
    totalCents: 253_200,
    amountPaidCents: 253_200,
    balanceDueCents: 0,
    reportingTotalCents: 253_200,
    reportingPaidCents: 253_200,
    reportingBalanceDueCents: 0,
    taxRegime: "STANDARD",
    vatOnDebits: false,
    hasDistinctShippingAddress: true,
    shippingAddress: {
      line1: "Entrepôt Nord, 12 Rue des Docks",
      postalCode: "69009",
      city: "Lyon",
      country: "France",
    },
    daysOverdue: 0,
    viewCount: 1,
    lockedAt: "2026-12-02T11:00:00Z",
    remindersPaused: false,
    publicNotes: "Fourniture emballages & présentoirs (TVA 5,5 %).",
    internalNotes: "Payée par virement SEPA sous 11 jours.",
    lines: [
      {
        id: "l-42-1",
        catalogItemId: "cat-3",
        lineType: "GOODS",
        description: "Coffrets & Emballages Éco-conçus (lot de 500)",
        quantityMilli: 2000,
        unit: "lot",
        unitPriceCents: 120_000,
        discountBps: 0,
        taxRateBps: 550,
      },
    ],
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
    serviceOrDeliveryDate: "2026-12-18",
    dueDate: "2026-12-29",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 145_000,
    discountCents: 0,
    taxTotalCents: 7_975,
    totalCents: 152_975,
    amountPaidCents: 0,
    balanceDueCents: 152_975,
    reportingTotalCents: 152_975,
    reportingPaidCents: 0,
    reportingBalanceDueCents: 152_975,
    taxRegime: "STANDARD",
    vatOnDebits: false,
    daysOverdue: 0,
    viewCount: 0,
    lockedAt: null,
    remindersPaused: false,
    publicNotes: "Réassort décembre — brouillon prêt à vérifier.",
    internalNotes: "Attente confirmation quantité finale avec Marc.",
    lines: [
      {
        id: "l-dr-1",
        catalogItemId: "cat-3",
        lineType: "GOODS",
        description: "Réassort présentoirs comptoir & sachets kraft",
        quantityMilli: 1000,
        unit: "lot",
        unitPriceCents: 145_000,
        discountBps: 0,
        taxRateBps: 550,
      },
    ],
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
    serviceOrDeliveryDate: "2027-01-05",
    dueDate: null,
    quoteValidUntil: "2026-12-31",
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 680_000,
    discountCents: 0,
    taxTotalCents: 0,
    totalCents: 680_000,
    amountPaidCents: 0,
    balanceDueCents: 680_000,
    reportingTotalCents: 680_000,
    reportingPaidCents: 0,
    reportingBalanceDueCents: 680_000,
    taxRegime: "REVERSE_CHARGE",
    vatOnDebits: false,
    daysOverdue: 0,
    viewCount: 3,
    lockedAt: "2026-12-04T14:20:00Z",
    remindersPaused: false,
    publicNotes: "Reverse charge (Art. 196 Directive 2006/112/EC).",
    internalNotes: "Lukas a consulté le devis 3 fois sans signer.",
    lines: [
      {
        id: "l-19-1",
        catalogItemId: "cat-1",
        lineType: "SERVICES",
        description: "Multi-entity EU Billing & ViDA Readiness Blueprint",
        quantityMilli: 1000,
        unit: "package",
        unitPriceCents: 680_000,
        discountBps: 0,
        taxRateBps: 0,
      },
    ],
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
    serviceOrDeliveryDate: "2026-11-15",
    dueDate: "2026-12-15",
    quoteValidUntil: null,
    currency: "EUR",
    fxRateMicro: 1_000_000,
    subtotalCents: 520_000,
    discountCents: 0,
    taxTotalCents: 0,
    totalCents: 520_000,
    amountPaidCents: 520_000,
    balanceDueCents: 0,
    reportingTotalCents: 520_000,
    reportingPaidCents: 520_000,
    reportingBalanceDueCents: 0,
    taxRegime: "REVERSE_CHARGE",
    vatOnDebits: false,
    daysOverdue: 0,
    viewCount: 2,
    lockedAt: "2026-11-15T09:00:00Z",
    remindersPaused: false,
    publicNotes: "EU B2B Reverse charge settled via SEPA.",
    internalNotes: "Réglée à J+22.",
    lines: [
      {
        id: "l-39-1",
        catalogItemId: "cat-2",
        lineType: "SERVICES",
        description: "EU Cross-border Finance Automation Phase 1",
        quantityMilli: 1000,
        unit: "package",
        unitPriceCents: 520_000,
        discountBps: 0,
        taxRateBps: 0,
      },
    ],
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
    poNumber: "PO-2026-52",
    issueDate: "2026-12-10",
    serviceOrDeliveryDate: "2026-12-22",
    dueDate: null,
    quoteValidUntil: "2027-01-10",
    currency: "USD",
    fxRateMicro: USD_TO_EUR_MICRO,
    subtotalCents: 600_000,
    discountCents: 0,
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
    vatOnDebits: false,
    daysOverdue: 0,
    viewCount: 5,
    lockedAt: "2026-12-10T17:00:00Z",
    remindersPaused: false,
    publicNotes: "Net 30 · US Sales Tax 8.25% applied.",
    internalNotes: "Devis accepté le 15/12 — à convertir en facture immédiatement.",
    lines: [
      {
        id: "l-21-1",
        catalogItemId: "cat-4",
        lineType: "SERVICES",
        description: "Advisory & Revenue Operations Sprint",
        quantityMilli: 1000,
        unit: "sprint",
        unitPriceCents: 600_000,
        discountBps: 0,
        taxRateBps: 825,
      },
    ],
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
    poNumber: "PO-2026-44",
    issueDate: "2026-11-10",
    serviceOrDeliveryDate: "2026-11-10",
    dueDate: "2026-12-10",
    quoteValidUntil: null,
    currency: "USD",
    fxRateMicro: USD_TO_EUR_MICRO,
    subtotalCents: 600_000,
    discountCents: 0,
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
    vatOnDebits: false,
    daysOverdue: 9,
    viewCount: 1,
    lockedAt: "2026-11-10T16:10:00Z",
    remindersPaused: true,
    publicNotes: "PO-2026-44 · ACH / Wire instructions attached.",
    internalNotes: "Relance J+7 rebondie — corriger email principal.",
    lines: [
      {
        id: "l-40-1",
        catalogItemId: "cat-4",
        lineType: "SERVICES",
        description: "Advisory & Revenue Operations Sprint (Nov)",
        quantityMilli: 1000,
        unit: "sprint",
        unitPriceCents: 600_000,
        discountBps: 0,
        taxRateBps: 825,
      },
    ],
  },
];

export const DEMO_PAYMENTS: DemoPayment[] = [
  {
    id: "pay-1",
    documentId: "doc-fa-2026-0041",
    amountCents: 288_000,
    currency: "EUR",
    reportingAmountCents: 288_000,
    paymentDate: "2026-12-03",
    method: "SEPA",
    reference: "VIR-NORDIK-60PCT",
    note: "Acompte 60 % reçu",
  },
  {
    id: "pay-2",
    documentId: "doc-fa-2026-0042",
    amountCents: 253_200,
    currency: "EUR",
    reportingAmountCents: 253_200,
    paymentDate: "2026-12-13",
    method: "BANK_TRANSFER",
    reference: "SEPA-LEPI-0042",
    note: "Règlement complet",
  },
  {
    id: "pay-3",
    documentId: "doc-fa-2026-0039",
    amountCents: 520_000,
    currency: "EUR",
    reportingAmountCents: 520_000,
    paymentDate: "2026-12-07",
    method: "SEPA",
    reference: "ALPEN-SEPA-194",
    note: "Settled in full",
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
    status: "OPEN",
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
    status: "OPEN",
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
    status: "OPEN",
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
    status: "OPEN",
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
    status: "OPEN",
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
    amountCents: 73_514,
    taxCents: 0,
    reportingAmountCents: 68_000,
    status: "PAID",
    notes: "Hébergement production & base PostgreSQL",
  },
  {
    id: "exp-2",
    vendorName: "Cabinet Expertise Paris",
    category: "SUBCONTRACTING",
    expenseDate: "2026-12-08",
    marketScope: "FR",
    currency: "EUR",
    amountCents: 185_000,
    taxCents: 37_000,
    reportingAmountCents: 185_000,
    status: "PAID",
    notes: "Revue conformité e-invoicing Q4",
  },
  {
    id: "exp-3",
    vendorName: "Hetzner EU Compute",
    category: "SOFTWARE",
    expenseDate: "2026-12-12",
    marketScope: "EU",
    currency: "EUR",
    amountCents: 42_000,
    taxCents: 0,
    reportingAmountCents: 42_000,
    status: "PAID",
    notes: "Cluster workers UE",
  },
  {
    id: "exp-4",
    vendorName: "LinkedIn Ads Q4",
    category: "MARKETING",
    expenseDate: "2026-12-14",
    marketScope: "FR",
    currency: "EUR",
    amountCents: 95_000,
    taxCents: 19_000,
    reportingAmountCents: 95_000,
    status: "SCHEDULED",
    notes: "Campagne acquisition Agence Avelonn",
  },
];

export const DEMO_REMINDER_RULES: DemoReminderRule[] = [
  {
    id: "rule-j-3",
    name: "Rappel préventif J-3",
    cycleKey: "AUTO_J-3",
    offsetDays: -3,
    tone: "FRIENDLY",
    marketScope: "ALL",
    subjectFr: "Rappel courtois : facture {{doc_number}} à échéance le {{due_date}}",
    bodyFr:
      "Bonjour {{client_name}}, votre facture {{doc_number}} d'un montant de {{balance_due}} arrive à échéance le {{due_date}}. Consulter : {{portal_url}}",
    subjectEn: "Friendly reminder: invoice {{doc_number}} due {{due_date}}",
    bodyEn:
      "Hello {{client_name}}, invoice {{doc_number}} for {{balance_due}} is due on {{due_date}}. View invoice: {{portal_url}}",
    ccOrgOwner: false,
    createFollowupTask: false,
    isActive: true,
  },
  {
    id: "rule-j0",
    name: "Échéance du jour J0",
    cycleKey: "AUTO_J0",
    offsetDays: 0,
    tone: "NEUTRAL",
    marketScope: "ALL",
    subjectFr: "Échéance ce jour : facture {{doc_number}}",
    bodyFr:
      "Bonjour {{client_name}}, la facture {{doc_number}} ({{balance_due}}) arrive à échéance aujourd'hui. {{payment_instructions}} Lien : {{portal_url}}",
    subjectEn: "Due today: invoice {{doc_number}}",
    bodyEn:
      "Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) is due today. {{payment_instructions}} View: {{portal_url}}",
    ccOrgOwner: false,
    createFollowupTask: false,
    isActive: true,
  },
  {
    id: "rule-j7",
    name: "Relance amiable J+7",
    cycleKey: "AUTO_J+7",
    offsetDays: 7,
    tone: "FRIENDLY",
    marketScope: "ALL",
    subjectFr: "Relance amiable : facture {{doc_number}} (retard {{days_overdue}} j)",
    bodyFr:
      "Bonjour {{client_name}}, sauf erreur de notre part, le règlement de la facture {{doc_number}} ({{balance_due}}) reste en attente. Merci de nous tenir informés : {{portal_url}}",
    subjectEn: "Follow-up: invoice {{doc_number}} ({{days_overdue}} days overdue)",
    bodyEn:
      "Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) appears unpaid. Please let us know if you need anything: {{portal_url}}",
    ccOrgOwner: false,
    createFollowupTask: false,
    isActive: true,
  },
  {
    id: "rule-j15",
    name: "Relance ferme J+15",
    cycleKey: "AUTO_J+15",
    offsetDays: 15,
    tone: "FIRM",
    marketScope: "ALL",
    subjectFr: "Second rappel : facture {{doc_number}} impayée ({{days_overdue}} j)",
    bodyFr:
      "Bonjour {{client_name}}, nous vous relançons concernant la facture {{doc_number}} ({{balance_due}}), échue depuis {{days_overdue}} jours. {{legal_late_notice}} Lien : {{portal_url}}",
    subjectEn: "Second notice: invoice {{doc_number}} overdue ({{days_overdue}} days)",
    bodyEn:
      "Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) is now {{days_overdue}} days past due. Please arrange payment promptly: {{portal_url}}",
    ccOrgOwner: false,
    createFollowupTask: false,
    isActive: true,
  },
  {
    id: "rule-j30",
    name: "Dernier rappel J+30",
    cycleKey: "AUTO_J+30",
    offsetDays: 30,
    tone: "FINAL",
    marketScope: "ALL",
    subjectFr: "Dernier rappel avant suivi contentieux : facture {{doc_number}}",
    bodyFr:
      "Bonjour {{client_name}}, malgré nos précédents rappels, la facture {{doc_number}} ({{balance_due}}) demeure impayée ({{days_overdue}} j). {{legal_late_notice}} Lien : {{portal_url}}",
    subjectEn: "Final notice: invoice {{doc_number}}",
    bodyEn:
      "Hello {{client_name}}, despite prior notices, invoice {{doc_number}} ({{balance_due}}) remains unpaid ({{days_overdue}} days overdue). Please settle or contact us urgently: {{portal_url}}",
    ccOrgOwner: true,
    createFollowupTask: true,
    isActive: true,
  },
];

export const DEMO_REMINDER_LOGS: DemoReminderLog[] = [
  {
    id: "rlog-1",
    documentId: "doc-fa-2026-0038",
    clientId: "cli-nordik",
    cycleKey: "AUTO_J+7",
    triggerType: "AUTO",
    recipientEmail: "finance@atelier-nordik.fr",
    subjectRendered: "Relance amiable : facture FA-2026-0038 (retard 7 j)",
    status: "OPENED",
    createdAt: "2026-12-14T09:00:00Z",
  },
  {
    id: "rlog-2",
    documentId: "doc-fa-2026-0040",
    clientId: "cli-harbor",
    cycleKey: "AUTO_J+7",
    triggerType: "AUTO",
    recipientEmail: "billing-old@harborstudio.co",
    subjectRendered: "Follow-up: invoice FA-2026-0040 (7 days overdue)",
    status: "BOUNCED",
    skipReason: "550 5.1.1 Mailbox unavailable — relances en pause",
    createdAt: "2026-12-17T14:00:00Z",
  },
  {
    id: "rlog-3",
    documentId: "doc-fa-2026-0041",
    clientId: "cli-nordik",
    cycleKey: "INITIAL_SEND",
    triggerType: "INITIAL_SEND",
    recipientEmail: "finance@atelier-nordik.fr",
    subjectRendered: "Votre facture FA-2026-0041 — Agence Avelonn",
    status: "DELIVERED",
    createdAt: "2026-11-28T10:18:00Z",
  },
  {
    id: "rlog-4",
    documentId: "doc-fa-2026-0040",
    clientId: "cli-harbor",
    cycleKey: "AUTO_J+9_GUARD",
    triggerType: "AUTO",
    recipientEmail: "billing-old@harborstudio.co",
    subjectRendered: "Second notice: invoice FA-2026-0040",
    status: "SKIPPED",
    skipReason: "Garde-fou #3 : client.email_bounced = true",
    createdAt: "2026-12-19T09:00:00Z",
  },
];

export const DEMO_INTERACTIONS: DemoClientInteraction[] = [
  {
    id: "int-1",
    clientId: "cli-nordik",
    documentId: "doc-fa-2026-0041",
    kind: "PAYMENT",
    summary: "Acompte 60 % encaissé (2 880,00 €)",
    body: "Virement SEPA reçu le 03/12/2026.",
    createdAt: "2026-12-03T11:20:00Z",
  },
  {
    id: "int-2",
    clientId: "cli-nordik",
    documentId: "doc-fa-2026-0038",
    kind: "REMINDER_SENT",
    summary: "Relance J+7 ouverte par finance@atelier-nordik.fr",
    createdAt: "2026-12-14T10:05:00Z",
  },
  {
    id: "int-3",
    clientId: "cli-harbor",
    documentId: "doc-fa-2026-0040",
    kind: "STATUS_CHANGE",
    summary: "Relance automatique mise en pause suite au rebond email",
    createdAt: "2026-12-17T14:02:00Z",
  },
  {
    id: "int-4",
    clientId: "cli-alpentech",
    documentId: "doc-dv-2026-0019",
    kind: "EMAIL_SENT",
    summary: "Devis DV-2026-0019 consulté 3 fois sur le portail",
    createdAt: "2026-12-12T15:30:00Z",
  },
];

export const DEMO_CASHFLOW_BY_MARKET: Record<
  MarketCode | "ALL",
  CashFlowPoint[]
> = {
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
  market: MarketCode | "ALL",
  documentsInput: DemoDocument[] = DEMO_DOCUMENTS,
  expensesInput: DemoExpense[] = DEMO_EXPENSES,
  opportunitiesInput: DemoOpportunity[] = DEMO_OPPORTUNITIES
): PilotAggregates {
  const docs = documentsInput.filter(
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

  const expensesCents = expensesInput
    .filter((e) => market === "ALL" || e.marketScope === market)
    .reduce((s, e) => s + e.reportingAmountCents, 0);

  const opps = opportunitiesInput.filter(
    (o) =>
      (market === "ALL" || o.marketScope === market) && o.status === "OPEN"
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

export function recalcDemoDocument(
  doc: Omit<
    DemoDocument,
    | "subtotalCents"
    | "discountCents"
    | "taxTotalCents"
    | "totalCents"
    | "balanceDueCents"
    | "reportingTotalCents"
    | "reportingPaidCents"
    | "reportingBalanceDueCents"
  >
): DemoDocument {
  const totals = computeDocumentTotals(
    doc.lines.map((l) => ({
      quantityMilli: l.quantityMilli,
      unitPriceCents: l.unitPriceCents,
      discountBps: l.discountBps,
      taxRateBps: l.taxRateBps,
      lineType: l.lineType,
    })),
    doc.taxRegime,
    doc.fxRateMicro
  );
  const balanceDueCents = Math.max(0, totals.totalCents - doc.amountPaidCents);
  return {
    ...doc,
    operationNature: totals.operationNature,
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    taxTotalCents: totals.taxTotalCents,
    totalCents: totals.totalCents,
    balanceDueCents,
    reportingTotalCents: totals.reportingTotalCents,
    reportingPaidCents: convertToReportingCents(
      doc.amountPaidCents,
      doc.fxRateMicro
    ),
    reportingBalanceDueCents: convertToReportingCents(
      balanceDueCents,
      doc.fxRateMicro
    ),
  };
}
