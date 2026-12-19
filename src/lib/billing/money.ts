export type Locale = "fr" | "en";
export type TaxRegime =
  | "STANDARD"
  | "EXEMPT_293B"
  | "REVERSE_CHARGE"
  | "EXPORT"
  | "US_SALES_TAX";
export type LineItemType = "GOODS" | "SERVICES";
export type OperationNature = "GOODS" | "SERVICES" | "MIXED";

export interface LineInput {
  quantityMilli: number; // > 0 (e.g. 1.5 -> 1500)
  unitPriceCents: number; // >= 0
  discountBps: number; // 0..10000
  taxRateBps: number; // 0..10000
  lineType?: LineItemType;
}

export interface ComputedLine {
  lineSubtotalCents: number;
  lineTaxCents: number;
  lineTotalCents: number;
  effectiveTaxBps: number;
}

export interface TaxBreakdownEntry {
  rateBps: number;
  baseCents: number;
  taxCents: number;
}

export interface ComputedDocumentTotals {
  lines: ComputedLine[];
  subtotalCents: number;
  discountCents: number;
  taxTotalCents: number;
  totalCents: number;
  reportingTotalCents: number;
  taxBreakdown: TaxBreakdownEntry[];
  operationNature: OperationNature;
}

export function roundDivHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new Error("Denominator must be positive");
  }
  if (numerator < 0n) {
    return -((-numerator + denominator / 2n) / denominator);
  }
  return (numerator + denominator / 2n) / denominator;
}

export function isZeroTaxRegime(taxRegime: TaxRegime): boolean {
  return (
    taxRegime === "EXEMPT_293B" ||
    taxRegime === "REVERSE_CHARGE" ||
    taxRegime === "EXPORT"
  );
}

export function computeLine(
  input: LineInput,
  forceZeroTax: boolean
): ComputedLine {
  if (!Number.isInteger(input.quantityMilli) || input.quantityMilli <= 0) {
    throw new Error("quantityMilli must be a positive integer");
  }
  if (!Number.isInteger(input.unitPriceCents) || input.unitPriceCents < 0) {
    throw new Error("unitPriceCents must be a non-negative integer");
  }
  if (
    !Number.isInteger(input.discountBps) ||
    input.discountBps < 0 ||
    input.discountBps > 10000
  ) {
    throw new Error("discountBps must be an integer between 0 and 10000");
  }
  if (
    !Number.isInteger(input.taxRateBps) ||
    input.taxRateBps < 0 ||
    input.taxRateBps > 10000
  ) {
    throw new Error("taxRateBps must be an integer between 0 and 10000");
  }

  const gross = roundDivHalfUp(
    BigInt(input.quantityMilli) * BigInt(input.unitPriceCents),
    1000n
  );
  const lineDiscount = roundDivHalfUp(
    gross * BigInt(input.discountBps),
    10000n
  );
  const lineSubtotal = gross - lineDiscount;
  const effectiveTaxBps = forceZeroTax ? 0 : input.taxRateBps;
  const lineTax = roundDivHalfUp(
    lineSubtotal * BigInt(effectiveTaxBps),
    10000n
  );
  const lineTotal = lineSubtotal + lineTax;

  return {
    lineSubtotalCents: Number(lineSubtotal),
    lineTaxCents: Number(lineTax),
    lineTotalCents: Number(lineTotal),
    effectiveTaxBps,
  };
}

export function convertToReportingCents(
  amountCents: number,
  fxRateMicro: number
): number {
  if (!Number.isInteger(amountCents)) {
    throw new Error("amountCents must be an integer");
  }
  if (!Number.isInteger(fxRateMicro) || fxRateMicro <= 0) {
    throw new Error("fxRateMicro must be a positive integer");
  }
  return Number(
    roundDivHalfUp(BigInt(amountCents) * BigInt(fxRateMicro), 1_000_000n)
  );
}

export function computeDocumentTotals(
  inputs: LineInput[],
  taxRegime: TaxRegime,
  fxRateMicro = 1_000_000
): ComputedDocumentTotals {
  const forceZeroTax = isZeroTaxRegime(taxRegime);
  const computedLines: ComputedLine[] = [];
  const breakdownMap = new Map<number, { baseCents: number; taxCents: number }>();

  let subtotalCents = 0;
  let discountCents = 0;
  let taxTotalCents = 0;
  let hasGoods = false;
  let hasServices = false;

  for (const line of inputs) {
    const gross = Number(
      roundDivHalfUp(
        BigInt(line.quantityMilli) * BigInt(line.unitPriceCents),
        1000n
      )
    );
    const computed = computeLine(line, forceZeroTax);
    computedLines.push(computed);

    subtotalCents += computed.lineSubtotalCents;
    discountCents += gross - computed.lineSubtotalCents;
    taxTotalCents += computed.lineTaxCents;

    if (line.lineType === "GOODS") hasGoods = true;
    if (line.lineType === "SERVICES") hasServices = true;

    const current = breakdownMap.get(computed.effectiveTaxBps) ?? {
      baseCents: 0,
      taxCents: 0,
    };
    current.baseCents += computed.lineSubtotalCents;
    current.taxCents += computed.lineTaxCents;
    breakdownMap.set(computed.effectiveTaxBps, current);
  }

  const totalCents = subtotalCents + taxTotalCents;
  const reportingTotalCents = convertToReportingCents(totalCents, fxRateMicro);
  const taxBreakdown: TaxBreakdownEntry[] = Array.from(breakdownMap.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([rateBps, vals]) => ({
      rateBps,
      baseCents: vals.baseCents,
      taxCents: vals.taxCents,
    }));

  const operationNature: OperationNature =
    hasGoods && hasServices ? "MIXED" : hasGoods ? "GOODS" : "SERVICES";

  return {
    lines: computedLines,
    subtotalCents,
    discountCents,
    taxTotalCents,
    totalCents,
    reportingTotalCents,
    taxBreakdown,
    operationNature,
  };
}

export function formatMoney(
  cents: number,
  currency: string,
  locale: Locale
): string {
  const intlLocale = locale === "fr" ? "fr-FR" : "en-US";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/**
 * Formats a percentage according to locale conventions:
 * - fr: "92 %" or "5,5 %" (with non-breaking space via Intl.NumberFormat)
 * - en: "92%" or "8.25%"
 */
export function formatPercent(
  value: number,
  locale: Locale,
  options: { isBps?: boolean; maximumFractionDigits?: number } = {}
): string {
  const { isBps = false, maximumFractionDigits = 2 } = options;
  const ratio = isBps ? value / 10_000 : value / 100;
  const intlLocale = locale === "fr" ? "fr-FR" : "en-US";
  return new Intl.NumberFormat(intlLocale, {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(ratio);
}
