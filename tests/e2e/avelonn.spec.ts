import { expect, test } from "@playwright/test";

test.describe("Avelonn SaaS E2E - Public, Security, Portal & Multi-Market FR/EU/US", () => {
  test("Landing page / and /pricing render cleanly in FR and EN", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Facturez conforme, encaissez plus vite/i,
      })
    ).toBeVisible();

    // Verify FR percentage formatting ("92 %", never "%92")
    await expect(page.getByText("92 %")).toBeVisible();

    // Switch micro-UI artifacts
    await page.getByRole("button", { name: "Relance Recover" }).click();
    await expect(page.getByText(/Atelier Nordik SAS/)).toBeVisible();

    // Switch compliance matrix tabs (FR -> US)
    await page.getByRole("button", { name: "United States" }).click();
    await expect(page.getByText("$1,250.00 · 12/19/2026")).toBeVisible();

    // Switch language to EN
    await page.getByRole("button", { name: "en", exact: true }).click();
    await expect(page.getByText("92%")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /Bill compliantly, recover faster/i,
      })
    ).toBeVisible();

    await page.goto("/pricing");
    await expect(
      page.getByRole("heading", { name: "Starter", exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pro", exact: true })
    ).toBeVisible();
  });

  test("Default-deny proxy.ts blocks unauthenticated private pages and APIs", async ({
    page,
    request,
  }) => {
    // Unauthenticated /dashboard redirects to /login?next=%2Fdashboard
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);

    // Unauthenticated API calls return 401
    const uploadRes = await request.post("/api/storage/upload");
    expect(uploadRes.status()).toBe(401);

    const exportRes = await request.post("/api/exports", {
      data: { format: "csv" },
    });
    expect(exportRes.status()).toBe(401);

    const cronRes = await request.get("/api/cron/recover-reminders");
    expect(cronRes.status()).toBe(401);
  });

  test("Public client portal validates tokens, prevents internal note leakage, serves PDF, and accepts quotes", async ({
    page,
    request,
  }) => {
    // Forged token
    await page.goto("/p/quote/forged-invalid-token-123456");
    await expect(page.getByText("Document introuvable")).toBeVisible();

    // Expired token
    await page.goto("/p/quote/demo-expired-token-avelonn");
    await expect(page.getByText("Ce lien sécurisé a expiré")).toBeVisible();

    // Valid EU quote token
    await page.goto("/p/quote/demo-quote-alpen-token");
    await expect(page.getByText("DV-2026-0019").first()).toBeVisible();
    await expect(page.getByText("AlpenTech Solutions GmbH")).toBeVisible();

    // PDF download returns valid PDF signature
    const pdfRes = await request.get("/api/portal/demo-quote-alpen-token/pdf");
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    const pdfBuf = await pdfRes.body();
    expect(pdfBuf.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    // Accept quote via portal UI
    await page.getByRole("button", { name: "Accept quote" }).click();
    await expect(
      page.getByText(/timestamped quote acceptance has been recorded/i)
    ).toBeVisible();

    // Valid FR invoice token never leaks internalNotes
    await page.goto("/p/invoice/demo-invoice-nordik-token");
    await expect(page.getByText("FA-2026-0041").first()).toBeVisible();
    await expect(
      page.getByText("Solde prévu fin décembre après recette.")
    ).toHaveCount(0);
  });

  test("Authenticated FR / EU / US end-to-end workflows (Pilot, Invoice, Client 360, Recover, Mobile)", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /aperçu démo local/i }).click();
    await page.waitForURL("**/dashboard");

    // Verify Pilot Dashboard & Draft visibility
    await expect(
      page.getByRole("heading", { name: "Tableau de bord Pilot" })
    ).toBeVisible();
    await expect(page.getByText("Brouillon (non numéroté)").first()).toBeVisible();
    await expect(page.getByText("FA-2026-0041").first()).toBeVisible();
    await expect(page.getByText("$6,495.00").first()).toBeVisible();

    // Test market filter + Reset
    await page.getByRole("button", { name: "US", exact: true }).click();
    await expect(page.getByText("Harbor Studio LLC").first()).toBeVisible();
    await page
      .getByRole("group", { name: "Market scope" })
      .getByRole("button", { name: "Tous" })
      .click();

    // Create a new FR invoice via Topbar + Créer -> Nouvelle facture
    await page.getByRole("button", { name: "Créer" }).click();
    await page.getByRole("menuitem", { name: "Nouvelle facture" }).click();
    await page.waitForURL("**/invoices/new");

    await expect(
      page.getByText(
        /Contrôleur de conformité : toutes les mentions obligatoires sont prêtes/i
      )
    ).toBeVisible();
    await page.getByRole("button", { name: "Finaliser & envoyer" }).click();
    await page.getByRole("button", { name: "Émettre maintenant" }).click();
    await page.waitForURL(/\/invoices\/doc-/);
    await expect(page.getByText("FA-2026-0043").first()).toBeVisible();

    // Record full payment on newly issued invoice
    await page
      .getByRole("button", { name: "Enregistrer un paiement" })
      .click();
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.getByText("Payée").first()).toBeVisible();

    // Navigate to Clients -> Harbor Studio LLC Client 360° (US) and fix bounced email
    await page.getByRole("link", { name: "Clients" }).click();
    await page.waitForURL("**/clients");
    await page.getByRole("link", { name: /Harbor Studio LLC/ }).first().click();
    await page.waitForURL("**/clients/cli-harbor");
    await expect(page.getByText("Harbor Studio LLC").first()).toBeVisible();

    await page.getByRole("button", { name: "Contacts" }).click();
    await page.locator('input[type="email"]').fill("ap@harborstudio.co");
    await page.getByRole("button", { name: "Enregistrer l'email" }).click();
    await expect(page.getByText("ap@harborstudio.co").first()).toBeVisible();

    // Check Recover hub
    await page.getByRole("link", { name: /Opportunités/ }).click();
    await page.waitForURL("**/recover/opportunities");
    await expect(page.getByText(/DV-2026-0021/).first()).toBeVisible();

    // Mobile viewport check (375x812)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(
      page.getByRole("button", { name: "Close navigation menu" })
    ).toBeVisible();
  });
});
