import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { evaluateReminderGuards } from "@/lib/recover/guards";
import { renderReminderTemplate } from "@/lib/recover/templates";
import { generatePortalToken, hashPortalToken } from "@/lib/security/tokens";
import { verifyCronBearer } from "@/lib/security/cron-auth";
import { buildSafeXlsxBuffer } from "@/lib/billing/xlsx-safe";

describe("recover/guards.ts - 8 atomic pre-send guards", () => {
  const baseInput = {
    orgRemindersGlobalEnabled: true,
    clientRemindersEnabled: true,
    clientEmailBounced: false,
    clientEmail: "finance@atelier-nordik.fr",
    docType: "INVOICE" as const,
    docLockedAt: "2026-11-07T09:30:00Z",
    docStatus: "OVERDUE",
    balanceDueCents: 348000,
    docRemindersPaused: false,
    cycleKey: "AUTO_J+15",
    existingCycleKeys: new Set<string>(),
  };

  it("allows eligible invoice when all 8 guards pass", () => {
    expect(evaluateReminderGuards(baseInput)).toEqual({ allowed: true });
  });

  it("blocks each guard violation cleanly with explicit skipReason", () => {
    expect(
      evaluateReminderGuards({ ...baseInput, orgRemindersGlobalEnabled: false })
    ).toMatchObject({ allowed: false, guardNumber: 1 });

    expect(
      evaluateReminderGuards({ ...baseInput, clientRemindersEnabled: false })
    ).toMatchObject({ allowed: false, guardNumber: 2 });

    expect(
      evaluateReminderGuards({ ...baseInput, clientEmailBounced: true })
    ).toMatchObject({ allowed: false, guardNumber: 3 });

    expect(
      evaluateReminderGuards({ ...baseInput, docType: "QUOTE" })
    ).toMatchObject({ allowed: false, guardNumber: 4 });

    expect(
      evaluateReminderGuards({ ...baseInput, docStatus: "DISPUTED" })
    ).toMatchObject({ allowed: false, guardNumber: 5 });

    expect(
      evaluateReminderGuards({ ...baseInput, docStatus: "PAID" })
    ).toMatchObject({ allowed: false, guardNumber: 5 });

    expect(
      evaluateReminderGuards({ ...baseInput, balanceDueCents: 0 })
    ).toMatchObject({ allowed: false, guardNumber: 6 });

    expect(
      evaluateReminderGuards({ ...baseInput, docRemindersPaused: true })
    ).toMatchObject({ allowed: false, guardNumber: 7 });

    expect(
      evaluateReminderGuards({
        ...baseInput,
        existingCycleKeys: new Set(["AUTO_J+15"]),
      })
    ).toMatchObject({ allowed: false, guardNumber: 8 });
  });
});

describe("recover/templates.ts - HTML escaping", () => {
  it("escapes HTML injection payloads in template variables", () => {
    const rendered = renderReminderTemplate(
      "Bonjour {{client_name}}, facture {{doc_number}}",
      {
        client_name: '<script>alert("xss")</script>',
        org_name: "Avelonn",
        doc_number: "FA-2026-0001",
        balance_due: "1 000,00 €",
        due_date: "19/12/2026",
        days_overdue: "7",
        portal_url: "https://app.avelonn.com/p/invoice/abc",
        payment_instructions: "IBAN",
        legal_late_notice: "40 €",
      },
      "html"
    );
    expect(rendered).not.toContain("<script>");
    expect(rendered).toContain("&lt;script&gt;");
  });
});

describe("security tokens & cron auth", () => {
  it("generates SHA-256 hashed portal tokens and verifies Cron secret in constant time", () => {
    const { token, tokenHash } = generatePortalToken();
    expect(token.length).toBeGreaterThan(30);
    expect(hashPortalToken(token)).toBe(tokenHash);
    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);

    const secret = "a".repeat(64);
    expect(verifyCronBearer(`Bearer ${secret}`, secret)).toBe(true);
    expect(verifyCronBearer(`Bearer ${"b".repeat(64)}`, secret)).toBe(false);
    expect(verifyCronBearer(null, secret)).toBe(false);
  });
});

describe("xlsx-safe.ts - formula injection protection", () => {
  it("builds valid OpenXML xlsx zip neutralizing leading formula characters", async () => {
    const buf = await buildSafeXlsxBuffer(
      "Test",
      ["Client", "Amount"],
      [["=CMD('calc')", 1250]]
    );
    const zip = await JSZip.loadAsync(buf);
    const sheetXml = await zip.file("xl/worksheets/sheet1.xml")?.async("string");
    expect(sheetXml).toBeTruthy();
    expect(sheetXml).toContain("&apos;=CMD(&apos;calc&apos;)");
  });
});
