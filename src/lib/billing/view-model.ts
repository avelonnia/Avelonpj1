import type { MarketCode, ClientType } from "./compliance";
import { evaluateCompliance } from "./compliance";
import type {
  LineItemType,
  Locale,
  OperationNature,
  TaxBreakdownEntry,
  TaxRegime,
} from "./money";
import { computeDocumentTotals } from "./money";
import type { DocumentStatus, DocumentType } from "./transitions";

export interface PostalAddress {
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  state?: string;
  country: string;
}

export interface ViewModelLine {
  id: string;
  lineType: LineItemType;
  description: string;
  quantityMilli: number;
  unit: string;
  unitPriceCents: number;
  discountBps: number;
  taxRateBps: number;
  lineSubtotalCents: number;
  lineTaxCents: number;
  lineTotalCents: number;
}

/**
 * Single source of truth consumed by BOTH the interactive LivePreview (screen)
 * and the PDF template (@react-pdf/renderer in Phase 5).
 * Strictly excludes internalNotes and private storage paths (w9_storage_path).
 */
export interface DocumentViewModel {
  id: string;
  docType: DocumentType;
  docNumber: string | null;
  status: DocumentStatus;
  locale: Locale;
  marketScope: MarketCode;
  operationNature: OperationNature;
  taxRegime: TaxRegime;
  vatOnDebits: boolean;
  issueDate: string;
  dueDate: string | null;
  quoteValidUntil: string | null;
  serviceOrDeliveryDate: string | null;
  poNumber: string | null;
  currency: string;
  fxRateMicro: number;
  reportingCurrency: string;
  reportingTotalCents: number;
  subtotalCents: number;
  discountCents: number;
  taxTotalCents: number;
  totalCents: number;
  amountPaidCents: number;
  balanceDueCents: number;
  taxBreakdown: TaxBreakdownEntry[];
  lines: ViewModelLine[];
  seller: {
    legalName: string;
    tradeName?: string;
    countryCode: MarketCode;
    legalForm?: string;
    shareCapitalCents?: number | null;
    rcsCity?: string;
    siren?: string;
    siret?: string;
    vatNumber?: string;
    ein?: string;
    address: PostalAddress;
    replyToEmail?: string;
  };
  buyer: {
    legalName: string;
    displayName: string;
    contactName?: string;
    emailPrimary: string;
    countryCode: MarketCode;
    clientType: ClientType;
    siren?: string;
    vatNumber?: string;
    taxId?: string;
    billingAddress: PostalAddress;
    shippingAddress?: PostalAddress | null;
  };
  publicNotes: string;
  legalFooter: string;
  paymentInstructions: string;
}

export interface BuildViewModelInput {
  id: string;
  docType: DocumentType;
  docNumber: string | null;
  status: DocumentStatus;
  locale: Locale;
  marketScope: MarketCode;
  operationNature: OperationNature;
  taxRegime: TaxRegime;
  vatOnDebits: boolean;
  issueDate: string;
  dueDate: string | null;
  quoteValidUntil: string | null;
  serviceOrDeliveryDate: string | null;
  poNumber?: string | null;
  currency: string;
  fxRateMicro: number;
  reportingCurrency: string;
  amountPaidCents: number;
  publicNotes: string;
  hasDistinctShippingAddress?: boolean;
  shippingAddress?: PostalAddress | null;
  paymentInstructions: string;
  seller: DocumentViewModel["seller"] & {
    latePenaltyRateBps: number;
    recoveryIndemnityEnabled: boolean;
    earlyPaymentDiscountNote?: string | null;
  };
  buyer: DocumentViewModel["buyer"] & {
    paymentTermsDays: number;
  };
  lines: Array<{
    id: string;
    lineType: LineItemType;
    description: string;
    quantityMilli: number;
    unit: string;
    unitPriceCents: number;
    discountBps: number;
    taxRateBps: number;
  }>;
}

export function buildDocumentViewModel(
  input: BuildViewModelInput
): DocumentViewModel {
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

  const compliance = evaluateCompliance({
    org: {
      countryCode: input.seller.countryCode,
      siren: input.seller.siren,
      siret: input.seller.siret,
      vatNumber: input.seller.vatNumber,
      ein: input.seller.ein,
      legalForm: input.seller.legalForm,
      shareCapitalCents: input.seller.shareCapitalCents,
      latePenaltyRateBps: input.seller.latePenaltyRateBps,
      recoveryIndemnityEnabled: input.seller.recoveryIndemnityEnabled,
      earlyPaymentDiscountNote: input.seller.earlyPaymentDiscountNote,
    },
    client: {
      countryCode: input.buyer.countryCode,
      clientType: input.buyer.clientType,
      siren: input.buyer.siren,
      vatNumber: input.buyer.vatNumber,
      taxId: input.buyer.taxId,
      paymentTermsDays: input.buyer.paymentTermsDays,
    },
    document: {
      docType: input.docType,
      operationNature: input.operationNature,
      taxRegime: input.taxRegime,
      vatOnDebits: input.vatOnDebits,
      locale: input.locale,
      lineCount: input.lines.length,
      hasDistinctShippingAddress: input.hasDistinctShippingAddress,
      shippingAddressLine1: input.shippingAddress?.line1,
      poNumber: input.poNumber,
    },
  });

  const mergedLines: ViewModelLine[] = input.lines.map((l, idx) => ({
    id: l.id,
    lineType: l.lineType,
    description: l.description,
    quantityMilli: l.quantityMilli,
    unit: l.unit,
    unitPriceCents: l.unitPriceCents,
    discountBps: l.discountBps,
    taxRateBps: totals.lines[idx]?.effectiveTaxBps ?? l.taxRateBps,
    lineSubtotalCents: totals.lines[idx]?.lineSubtotalCents ?? 0,
    lineTaxCents: totals.lines[idx]?.lineTaxCents ?? 0,
    lineTotalCents: totals.lines[idx]?.lineTotalCents ?? 0,
  }));

  const balanceDueCents = Math.max(0, totals.totalCents - input.amountPaidCents);

  return {
    id: input.id,
    docType: input.docType,
    docNumber: input.docNumber,
    status: input.status,
    locale: input.locale,
    marketScope: input.marketScope,
    operationNature: input.operationNature,
    taxRegime: input.taxRegime,
    vatOnDebits: input.vatOnDebits,
    issueDate: input.issueDate,
    dueDate: input.dueDate,
    quoteValidUntil: input.quoteValidUntil,
    serviceOrDeliveryDate: input.serviceOrDeliveryDate,
    poNumber: input.poNumber ?? null,
    currency: input.currency,
    fxRateMicro: input.fxRateMicro,
    reportingCurrency: input.reportingCurrency,
    reportingTotalCents: totals.reportingTotalCents,
    subtotalCents: totals.subtotalCents,
    discountCents: totals.discountCents,
    taxTotalCents: totals.taxTotalCents,
    totalCents: totals.totalCents,
    amountPaidCents: input.amountPaidCents,
    balanceDueCents,
    taxBreakdown: totals.taxBreakdown,
    lines: mergedLines,
    seller: {
      legalName: input.seller.legalName,
      tradeName: input.seller.tradeName,
      countryCode: input.seller.countryCode,
      legalForm: input.seller.legalForm,
      shareCapitalCents: input.seller.shareCapitalCents,
      rcsCity: input.seller.rcsCity,
      siren: input.seller.siren,
      siret: input.seller.siret,
      vatNumber: input.seller.vatNumber,
      ein: input.seller.ein,
      address: input.seller.address,
      replyToEmail: input.seller.replyToEmail,
    },
    buyer: {
      legalName: input.buyer.legalName,
      displayName: input.buyer.displayName,
      contactName: input.buyer.contactName,
      emailPrimary: input.buyer.emailPrimary,
      countryCode: input.buyer.countryCode,
      clientType: input.buyer.clientType,
      siren: input.buyer.siren,
      vatNumber: input.buyer.vatNumber,
      taxId: input.buyer.taxId,
      billingAddress: input.buyer.billingAddress,
      shippingAddress: input.hasDistinctShippingAddress
        ? input.shippingAddress
        : null,
    },
    publicNotes: input.publicNotes,
    legalFooter: compliance.legalFooter,
    paymentInstructions: input.paymentInstructions,
  };
}
