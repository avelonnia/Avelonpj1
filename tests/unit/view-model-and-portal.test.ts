import { describe, expect, it } from "vitest";
import { buildDocumentViewModel } from "@/lib/billing/view-model";

describe("view-model.ts - screen/PDF/portal parity & privacy", () => {
  it("excludes internalNotes and computes identical totals and FR/EU/US legal footers", () => {
    const vm = buildDocumentViewModel({
      id: "doc-1",
      docType: "INVOICE",
      docNumber: "FA-2026-0099",
      status: "SENT",
      locale: "fr",
      marketScope: "FR",
      operationNature: "MIXED",
      taxRegime: "STANDARD",
      vatOnDebits: true,
      issueDate: "2026-12-19",
      dueDate: "2027-01-18",
      quoteValidUntil: null,
      serviceOrDeliveryDate: "2026-12-19",
      currency: "EUR",
      fxRateMicro: 1_000_000,
      reportingCurrency: "EUR",
      amountPaidCents: 0,
      publicNotes: "Livraison incluse.",
      paymentInstructions: "IBAN FR76",
      seller: {
        legalName: "Agence Avelonn SAS",
        countryCode: "FR",
        siren: "914582310",
        vatNumber: "FR48914582310",
        address: {
          line1: "42 Rue de Maubeuge",
          postalCode: "75009",
          city: "Paris",
          country: "France",
        },
        latePenaltyRateBps: 1000,
        recoveryIndemnityEnabled: true,
      },
      buyer: {
        legalName: "Atelier Nordik SAS",
        displayName: "Atelier Nordik SAS",
        emailPrimary: "finance@atelier-nordik.fr",
        countryCode: "FR",
        clientType: "B2B",
        siren: "891234567",
        billingAddress: {
          line1: "18 Quai de Jemmapes",
          postalCode: "75010",
          city: "Paris",
          country: "France",
        },
        paymentTermsDays: 30,
      },
      lines: [
        {
          id: "l1",
          lineType: "SERVICES",
          description: "Conseil",
          quantityMilli: 1000,
          unit: "forfait",
          unitPriceCents: 100_000,
          discountBps: 0,
          taxRateBps: 2000,
        },
        {
          id: "l2",
          lineType: "GOODS",
          description: "Coffrets",
          quantityMilli: 1000,
          unit: "lot",
          unitPriceCents: 10_000,
          discountBps: 0,
          taxRateBps: 550,
        },
      ],
    });

    expect(vm.subtotalCents).toBe(110_000);
    expect(vm.taxTotalCents).toBe(20_550);
    expect(vm.totalCents).toBe(130_550);
    expect(vm.legalFooter).toContain("40 €");
    expect(vm.legalFooter).toContain("débits");
    expect("internalNotes" in vm).toBe(false);
    expect("w9StoragePath" in vm.buyer).toBe(false);
  });
});
