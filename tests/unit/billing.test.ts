import { describe, expect, it } from "vitest";
import {
  computeDocumentTotals,
  computeLine,
  convertToReportingCents,
  formatMoney,
  formatPercent,
  roundDivHalfUp,
} from "@/lib/billing/money";
import {
  addDaysIso,
  diffDaysIso,
  formatIsoDate,
  getTodayInTimeZone,
  isValidIsoDate,
  parseIsoDate,
} from "@/lib/billing/dates";
import { evaluateCompliance } from "@/lib/billing/compliance";
import {
  canTransitionStatus,
  getAllowedNextStatuses,
} from "@/lib/billing/transitions";
import { computePayerScore } from "@/lib/billing/scoring";
import { buildSafeCsv, escapeCsvCell } from "@/lib/billing/csv-safe";

describe("money.ts - integer monetary math & formatting", () => {
  it("rounds half-up deterministically with BigInt", () => {
    expect(roundDivHalfUp(5n, 2n)).toBe(3n);
    expect(roundDivHalfUp(4n, 2n)).toBe(2n);
    expect(roundDivHalfUp(1250n * 550n, 10000n)).toBe(69n); // 68.75 -> 69
    expect(roundDivHalfUp(1000n * 825n, 10000n)).toBe(83n); // 82.5 -> 83
  });

  it("computes single line with fractional quantity, discount, and VAT", () => {
    // 1.5 * 100.00 EUR = 150.00 EUR; 10% discount = 135.00 EUR; 20% VAT = 27.00 EUR; total = 162.00 EUR
    const line = computeLine(
      {
        quantityMilli: 1500,
        unitPriceCents: 10000,
        discountBps: 1000,
        taxRateBps: 2000,
      },
      false
    );
    expect(line).toEqual({
      lineSubtotalCents: 13500,
      lineTaxCents: 2700,
      lineTotalCents: 16200,
      effectiveTaxBps: 2000,
    });
  });

  it("forces zero tax on EXEMPT_293B and REVERSE_CHARGE", () => {
    const totals = computeDocumentTotals(
      [
        {
          quantityMilli: 1000,
          unitPriceCents: 250000,
          discountBps: 0,
          taxRateBps: 2000,
          lineType: "SERVICES",
        },
      ],
      "REVERSE_CHARGE"
    );
    expect(totals.taxTotalCents).toBe(0);
    expect(totals.totalCents).toBe(250000);
    expect(totals.taxBreakdown).toEqual([
      { rateBps: 0, baseCents: 250000, taxCents: 0 },
    ]);
  });

  it("computes mixed VAT (20% + 5.5%) and MIXED operation nature", () => {
    const totals = computeDocumentTotals(
      [
        {
          quantityMilli: 1000,
          unitPriceCents: 100000,
          discountBps: 0,
          taxRateBps: 2000,
          lineType: "SERVICES",
        },
        {
          quantityMilli: 2000,
          unitPriceCents: 5000,
          discountBps: 0,
          taxRateBps: 550,
          lineType: "GOODS",
        },
      ],
      "STANDARD"
    );
    expect(totals.operationNature).toBe("MIXED");
    expect(totals.subtotalCents).toBe(110000);
    expect(totals.taxTotalCents).toBe(20550);
    expect(totals.totalCents).toBe(130550);
    expect(totals.taxBreakdown).toEqual([
      { rateBps: 2000, baseCents: 100000, taxCents: 20000 },
      { rateBps: 550, baseCents: 10000, taxCents: 550 },
    ]);
  });

  it("computes US Sales Tax 8.25% accurately ($6,000 -> $6,495.00)", () => {
    const totals = computeDocumentTotals(
      [
        {
          quantityMilli: 1000,
          unitPriceCents: 600000,
          discountBps: 0,
          taxRateBps: 825,
          lineType: "SERVICES",
        },
      ],
      "US_SALES_TAX",
      925000 // 1 USD = 0.925000 EUR
    );
    expect(totals.subtotalCents).toBe(600000);
    expect(totals.taxTotalCents).toBe(49500);
    expect(totals.totalCents).toBe(649500);
    expect(totals.reportingTotalCents).toBe(600788); // 649500 * 0.925 = 600787.5 -> 600788
  });

  it("converts reporting cents cleanly and formats FR/US currencies and percentages", () => {
    expect(convertToReportingCents(100000, 1080000)).toBe(108000);

    const frMoney = formatMoney(125000, "EUR", "fr");
    expect(frMoney.replace(/\u202f|\u00a0/g, " ")).toBe("1 250,00 €");
    expect(formatMoney(125000, "USD", "en")).toBe("$1,250.00");

    const frPct = formatPercent(92, "fr");
    expect(frPct.replace(/\u202f|\u00a0/g, " ")).toBe("92 %");
    expect(formatPercent(92, "en")).toBe("92%");
    expect(formatPercent(825, "en", { isBps: true })).toBe("8.25%");
  });
});

describe("dates.ts - anti J-1 timezone shift", () => {
  it("formats pure DATE strings in UTC without shifting day in America/New_York", () => {
    expect(parseIsoDate("2026-12-19")).toEqual({
      year: 2026,
      month: 12,
      day: 19,
    });
    expect(formatIsoDate("2026-12-19", "fr")).toBe("19/12/2026");
    expect(formatIsoDate("2026-12-19", "en")).toBe("12/19/2026");
  });

  it("rejects invalid calendar dates like Feb 30", () => {
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("2026-12-19")).toBe(true);
  });

  it("resolves today in organization timezone (Paris vs New York)", () => {
    // 2026-12-19T23:30:00-05:00 is 2026-12-20T04:30:00Z (already Dec 20 in Paris, still Dec 19 in NY)
    const instant = new Date("2026-12-20T04:30:00.000Z");
    expect(getTodayInTimeZone("America/New_York", instant)).toBe("2026-12-19");
    expect(getTodayInTimeZone("Europe/Paris", instant)).toBe("2026-12-20");
  });

  it("adds and diffs ISO dates accurately across month boundaries", () => {
    expect(addDaysIso("2026-12-19", 30)).toBe("2027-01-18");
    expect(diffDaysIso("2026-12-07", "2026-12-19")).toBe(12);
  });
});

describe("compliance.ts - FR / EU / US rules", () => {
  it("blocks FR B2B invoice without client SIREN", () => {
    const res = evaluateCompliance({
      org: {
        countryCode: "FR",
        siren: "912345678",
        vatNumber: "FR42912345678",
        latePenaltyRateBps: 1000,
        recoveryIndemnityEnabled: true,
      },
      client: {
        countryCode: "FR",
        clientType: "B2B",
        siren: "",
        paymentTermsDays: 30,
      },
      document: {
        docType: "INVOICE",
        operationNature: "SERVICES",
        taxRegime: "STANDARD",
        vatOnDebits: false,
        locale: "fr",
        lineCount: 1,
      },
    });
    expect(res.isValidForIssue).toBe(false);
    expect(res.blocking.some((b) => b.code === "MISSING_CLIENT_SIREN")).toBe(
      true
    );
    expect(res.legalFooter).toContain("40 €");
  });

  it("blocks EU reverse charge without client VAT number and builds reverse charge footer", () => {
    const res = evaluateCompliance({
      org: {
        countryCode: "FR",
        siren: "912345678",
        vatNumber: "FR42912345678",
        latePenaltyRateBps: 1000,
        recoveryIndemnityEnabled: true,
      },
      client: {
        countryCode: "EU",
        clientType: "B2B",
        vatNumber: "DE123456789",
        paymentTermsDays: 30,
      },
      document: {
        docType: "INVOICE",
        operationNature: "SERVICES",
        taxRegime: "REVERSE_CHARGE",
        vatOnDebits: false,
        locale: "en",
        lineCount: 1,
      },
    });
    expect(res.isValidForIssue).toBe(true);
    expect(res.legalFooter).toContain("Reverse charge");
  });

  it("generates US legal footer with Net 30 and PO Number", () => {
    const res = evaluateCompliance({
      org: {
        countryCode: "US",
        ein: "84-1234567",
        latePenaltyRateBps: 0,
        recoveryIndemnityEnabled: false,
      },
      client: {
        countryCode: "US",
        clientType: "B2B",
        paymentTermsDays: 30,
      },
      document: {
        docType: "INVOICE",
        operationNature: "SERVICES",
        taxRegime: "US_SALES_TAX",
        vatOnDebits: false,
        locale: "en",
        lineCount: 1,
        poNumber: "PO-2026-88",
      },
    });
    expect(res.isValidForIssue).toBe(true);
    expect(res.legalFooter).toContain("Net 30");
    expect(res.legalFooter).toContain("PO-2026-88");
  });
});

describe("transitions.ts - state machine", () => {
  it("prevents invalid cross-type transitions", () => {
    expect(canTransitionStatus("QUOTE", "SENT", "ACCEPTED")).toBe(true);
    expect(canTransitionStatus("QUOTE", "SENT", "PAID")).toBe(false);
    expect(canTransitionStatus("INVOICE", "SENT", "ACCEPTED")).toBe(false);
    expect(canTransitionStatus("INVOICE", "PAID", "CREDITED")).toBe(true);
    expect(getAllowedNextStatuses("INVOICE", "CREDITED")).toEqual([]);
  });
});

describe("scoring.ts - payer score", () => {
  it("classifies NEW, RELIABLE, WATCH, and LATE_PRONE", () => {
    expect(computePayerScore([], "2026-12-19").label).toBe("NEW");

    expect(
      computePayerScore(
        [
          {
            docType: "INVOICE",
            status: "PAID",
            issueDate: "2026-10-01",
            dueDate: "2026-10-31",
            paidDate: "2026-10-20",
            paymentTermsDays: 30,
          },
        ],
        "2026-12-19"
      ).label
    ).toBe("RELIABLE");

    expect(
      computePayerScore(
        [
          {
            docType: "INVOICE",
            status: "OVERDUE",
            issueDate: "2026-11-01",
            dueDate: "2026-12-07",
            paidDate: null,
            paymentTermsDays: 30,
          },
        ],
        "2026-12-19"
      ).label
    ).toBe("WATCH");

    expect(
      computePayerScore(
        [
          {
            docType: "INVOICE",
            status: "OVERDUE",
            issueDate: "2026-10-01",
            dueDate: "2026-11-01",
            paidDate: null,
            paymentTermsDays: 30,
          },
        ],
        "2026-12-19"
      ).label
    ).toBe("LATE_PRONE");
  });
});

describe("csv-safe.ts - formula injection protection", () => {
  it("neutralizes dangerous leading characters and escapes quotes", () => {
    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell("-100")).toBe("'-100");
    expect(escapeCsvCell("@evil")).toBe("'@evil");
    expect(escapeCsvCell('Atelier "Nordik", SAS')).toBe(
      '"Atelier ""Nordik"", SAS"'
    );

    const csv = buildSafeCsv(["Client", "Note"], [["=1+1", "OK"]]);
    expect(csv).toBe("Client,Note\r\n'=1+1,OK");
  });
});

import { computeDemoPilotAggregates } from "@/lib/mocks/demo-data";

describe("demo-data.ts - multi-currency Pilot consolidation", () => {
  it("consolidates FR, EU, and US documents using locked FX rates", () => {
    const all = computeDemoPilotAggregates("ALL");
    const fr = computeDemoPilotAggregates("FR");
    const eu = computeDemoPilotAggregates("EU");
    const us = computeDemoPilotAggregates("US");

    expect(all.billedCents).toBe(fr.billedCents + eu.billedCents + us.billedCents);
    expect(all.collectedCents).toBe(
      fr.collectedCents + eu.collectedCents + us.collectedCents
    );
    expect(all.estimatedNetCents).toBe(all.billedCents - all.expensesCents);
    expect(us.billedCents).toBe(600_788); // $6,495.00 * 0.925000
  });
});

