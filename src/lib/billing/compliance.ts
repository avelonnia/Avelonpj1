import type { Locale, OperationNature, TaxRegime } from "./money";
import { formatPercent } from "./money";

export type MarketCode = "FR" | "EU" | "US";
export type ClientType = "B2B" | "B2C";

export interface ComplianceIssue {
  code: string;
  field: string;
  severity: "blocking" | "warning";
  messageFr: string;
  messageEn: string;
}

export interface ComplianceInput {
  org: {
    countryCode: MarketCode;
    siren?: string | null;
    siret?: string | null;
    vatNumber?: string | null;
    ein?: string | null;
    legalForm?: string | null;
    shareCapitalCents?: number | null;
    latePenaltyRateBps: number;
    recoveryIndemnityEnabled: boolean;
    earlyPaymentDiscountNote?: string | null;
  };
  client: {
    countryCode: MarketCode;
    clientType: ClientType;
    siren?: string | null;
    vatNumber?: string | null;
    taxId?: string | null;
    paymentTermsDays: number;
  };
  document: {
    docType: "QUOTE" | "INVOICE" | "DEPOSIT" | "CREDIT_NOTE";
    operationNature?: OperationNature | null;
    taxRegime: TaxRegime;
    vatOnDebits: boolean;
    locale: Locale;
    lineCount: number;
    hasDistinctShippingAddress?: boolean;
    shippingAddressLine1?: string | null;
    poNumber?: string | null;
    taxExemptionNote?: string | null;
  };
}

export interface ComplianceResult {
  blocking: ComplianceIssue[];
  warnings: ComplianceIssue[];
  legalFooter: string;
  isValidForIssue: boolean;
}

export function evaluateCompliance(input: ComplianceInput): ComplianceResult {
  const blocking: ComplianceIssue[] = [];
  const warnings: ComplianceIssue[] = [];
  const { org, client, document } = input;

  if (document.lineCount <= 0) {
    blocking.push({
      code: "NO_LINES",
      field: "lines",
      severity: "blocking",
      messageFr: "Ajoutez au moins une ligne de facturation avant l'émission.",
      messageEn: "Add at least one line item before issuing this document.",
    });
  }

  if (!document.operationNature) {
    blocking.push({
      code: "MISSING_OPERATION_NATURE",
      field: "operationNature",
      severity: "blocking",
      messageFr:
        "La nature de l'opération (Biens, Services ou Mixte) est obligatoire.",
      messageEn:
        "Operation nature (Goods, Services, or Mixed) is required.",
    });
  }

  if (
    document.hasDistinctShippingAddress &&
    !document.shippingAddressLine1?.trim()
  ) {
    blocking.push({
      code: "MISSING_SHIPPING_ADDRESS",
      field: "shippingAddress",
      severity: "blocking",
      messageFr:
        "Renseignez l'adresse de livraison si elle diffère de l'adresse de facturation.",
      messageEn:
        "Provide the shipping address when marked as different from billing.",
    });
  }

  // France checks
  if (org.countryCode === "FR") {
    if (!org.siren?.trim()) {
      blocking.push({
        code: "MISSING_ORG_SIREN",
        field: "org.siren",
        severity: "blocking",
        messageFr: "Le numéro SIREN de votre organisation est obligatoire en France.",
        messageEn: "Your organization SIREN number is required in France.",
      });
    }

    if (
      client.countryCode === "FR" &&
      client.clientType === "B2B" &&
      !client.siren?.trim()
    ) {
      blocking.push({
        code: "MISSING_CLIENT_SIREN",
        field: "client.siren",
        severity: "blocking",
        messageFr:
          "Le SIREN du client professionnel français (B2B) est obligatoire.",
        messageEn: "French B2B client SIREN number is required.",
      });
    }

    if (
      document.taxRegime === "STANDARD" &&
      !org.vatNumber?.trim()
    ) {
      warnings.push({
        code: "MISSING_ORG_VAT",
        field: "org.vatNumber",
        severity: "warning",
        messageFr:
          "Pensez à renseigner votre numéro de TVA intracommunautaire si vous êtes assujetti.",
        messageEn:
          "Add your VAT identification number if your business is VAT-registered.",
      });
    }
  }

  // EU Intra-community Reverse Charge checks
  if (
    (org.countryCode === "FR" || org.countryCode === "EU") &&
    client.countryCode === "EU" &&
    document.taxRegime === "REVERSE_CHARGE"
  ) {
    if (!org.vatNumber?.trim()) {
      blocking.push({
        code: "MISSING_ORG_EU_VAT",
        field: "org.vatNumber",
        severity: "blocking",
        messageFr:
          "Votre numéro de TVA intracommunautaire est requis pour l'autoliquidation.",
        messageEn:
          "Your EU VAT number is required for reverse charge invoices.",
      });
    }
    if (!client.vatNumber?.trim()) {
      blocking.push({
        code: "MISSING_CLIENT_EU_VAT",
        field: "client.vatNumber",
        severity: "blocking",
        messageFr:
          "Le numéro de TVA intracommunautaire du client UE est requis pour l'autoliquidation.",
        messageEn:
          "Client EU VAT number is required for reverse charge.",
      });
    }
  }

  // US checks
  if (org.countryCode === "US") {
    if (!org.ein?.trim()) {
      warnings.push({
        code: "MISSING_ORG_EIN",
        field: "org.ein",
        severity: "warning",
        messageFr:
          "Ajoutez votre EIN / Tax ID dans les paramètres de l'organisation.",
        messageEn:
          "Add your business EIN / Tax ID in organization settings.",
      });
    }
  }

  const legalFooter = buildLegalFooter(input);

  return {
    blocking,
    warnings,
    legalFooter,
    isValidForIssue: blocking.length === 0,
  };
}

export function buildLegalFooter(input: ComplianceInput): string {
  const { org, client, document } = input;
  const parts: string[] = [];
  const locale = document.locale;

  if (org.countryCode === "FR") {
    if (document.taxRegime === "EXEMPT_293B") {
      parts.push("TVA non applicable, art. 293 B du CGI.");
    } else if (document.taxRegime === "REVERSE_CHARGE") {
      parts.push(
        locale === "fr"
          ? "Autoliquidation de la TVA par le preneur (art. 283-2 / directive 2006/112/CE)."
          : "Reverse charge — VAT to be accounted for by the recipient."
      );
    } else if (document.taxRegime === "EXPORT") {
      parts.push("Exonération de TVA, art. 262 I du CGI.");
    }

    if (document.vatOnDebits && document.taxRegime === "STANDARD") {
      parts.push("Option pour le paiement de la taxe d'après les débits.");
    }

    if (
      document.docType === "INVOICE" ||
      document.docType === "DEPOSIT"
    ) {
      const penaltyFormatted = formatPercent(org.latePenaltyRateBps, "fr", {
        isBps: true,
      });
      parts.push(`Pénalités de retard : ${penaltyFormatted} annuel.`);
      if (client.clientType === "B2B" && org.recoveryIndemnityEnabled) {
        parts.push(
          "Indemnité forfaitaire pour frais de recouvrement de 40 € (art. L441-10 du Code de commerce)."
        );
      }
      const discountText = org.earlyPaymentDiscountNote?.trim() || "néant";
      parts.push(`Escompte pour paiement anticipé : ${discountText}.`);
    }
  } else if (org.countryCode === "EU") {
    if (document.taxRegime === "REVERSE_CHARGE") {
      parts.push(
        locale === "fr"
          ? "Auto-liquidation — Reverse charge (art. 196 Directive 2006/112/CE)."
          : "Reverse charge — Customer to account for VAT (Art. 196 Council Directive 2006/112/EC)."
      );
    }
    const termsLabel =
      client.paymentTermsDays === 0
        ? locale === "fr"
          ? "Paiement à réception"
          : "Due on receipt"
        : locale === "fr"
          ? `Conditions de paiement : ${client.paymentTermsDays} jours`
          : `Payment terms: Net ${client.paymentTermsDays}`;
    parts.push(termsLabel + ".");
  } else {
    // US
    const termsLabel =
      client.paymentTermsDays === 0
        ? "Payment terms: Due on receipt."
        : `Payment terms: Net ${client.paymentTermsDays}.`;
    parts.push(termsLabel);
    if (document.poNumber?.trim()) {
      parts.push(`PO Number: ${document.poNumber.trim()}.`);
    }
    if (document.taxExemptionNote?.trim()) {
      parts.push(`Tax note: ${document.taxExemptionNote.trim()}.`);
    }
  }

  return parts.join(" ");
}
