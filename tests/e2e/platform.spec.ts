import { expect, test } from "@playwright/test";

test.describe("Multi-Branch Mobile Retail & Repair Platform E2E", () => {
  test("Storefront homepage, catalogue filters, certified unit integrity, and cart flow work cleanly", async ({
    page,
  }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    // Security headers check
    expect(res?.headers()["x-frame-options"]).toBe("DENY");
    expect(res?.headers()["x-content-type-options"]).toBe("nosniff");

    await expect(page.getByRole("link", { name: "Explore Smartphones" })).toBeVisible();
    await expect(page.getByText("32-Point QC Audit")).toBeVisible();
    await expect(page.getByRole("link", { name: "Under ₹30,000" })).toBeVisible();
    await expect(page.locator('aside[aria-label="Sticky store contact bar"]')).toBeVisible();
    await expect(page.getByRole("link", { name: /WhatsApp/i })).toBeVisible();
    const heroLoaded = await page
      .locator('img[src="/images/hero-flagship.jpg"]')
      .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
    expect(heroLoaded).toBe(true);
    await expect(page.locator("footer").getByRole("link", { name: /Admin/i })).toHaveCount(0);

    // Navigate to Store catalogue filtered by in-stock and check quick filters & big product cards
    await page.goto("/store?inStock=1");
    await expect(page.getByRole("link", { name: "Under ₹65,000" })).toBeVisible();
    await expect(page.getByText("iPhone 15").first()).toBeVisible();
    await expect(page.getByText("iPhone 14 Pro (Certified Pre-Owned)").first()).toBeVisible();
    const productImgLoaded = await page
      .locator('img[src="/images/product-iphone-15.jpg"]')
      .first()
      .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
    expect(productImgLoaded).toBe(true);

    // Open product detail page for Certified Pre-Owned device and assert no full 15-digit IMEI leakage
    await page.goto("/product/iphone-14-pro-certified-pre-owned");
    await expect(page.getByText("UNT-IP14P-001")).toBeVisible();
    await expect(page.getByText("Grade A+")).toBeVisible();
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/\b35[0-9]{13}\b/);

    // Add standard iPhone 15 to Cart and verify Cart & Checkout preview
    await page.goto("/product/iphone-15");
    await page.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(page.getByText(/Added to cart/i)).toBeVisible();

    await page.goto("/cart");
    await expect(page.getByText("iPhone 15")).toBeVisible();
    await expect(page.getByRole("button", { name: /Store Collect/i })).toBeVisible();
    await page.getByRole("link", { name: /Proceed to Checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);

    await page.locator("#co-pay-method").selectOption("bank_transfer");
    await expect(page.locator("#co-utr")).toBeVisible();
    await expect(page.locator("#co-proof-file")).toBeAttached();
    await expect(page.getByText(/Choose Screenshot/i)).toBeVisible();
  });

  test("Public Repair Booking, Track Repair, Daily Deals, and Exchange portals render and enforce branch rules", async ({
    page,
  }) => {
    await page.goto("/repair");
    await expect(page.getByRole("heading", { name: /Book Smartphone Repair/i })).toBeVisible();
    await page.locator("#rep-brand").selectOption("Samsung");
    await expect(page.locator("#rep-model")).toContainText("Galaxy S24");

    await page.goto("/track-repair");
    await page.getByLabel(/Repair ID/i).fill("REP-NOT-FOUND");
    await page.getByLabel(/Mobile/i).fill("9811122233");
    await page.getByRole("button", { name: /^Track$/i }).click();
    await expect(page.getByText(/No repair ticket matched/i)).toBeVisible();

    await page.goto("/deals");
    await expect(page.getByRole("heading", { name: /Today's Deals/i })).toBeVisible();

    await page.goto("/exchange");
    await page.locator("#ex-brand").selectOption("OnePlus");
    await expect(page.locator("#ex-model")).toContainText("OnePlus 12");
    const optionsText = await page.locator("#ex-branch").innerText();
    expect(optionsText).toContain("Mumbai Flagship");
    expect(optionsText).not.toContain("Central Refurbishment");

    await page.getByRole("button", { name: /Track & Respond to Offer/i }).click();
    await page.getByLabel(/Exchange ID/i).fill("EXC-TEST-000");
    await page.getByLabel(/Registered Mobile/i).fill("9811122233");
    await page.getByRole("button", { name: /Verify & View/i }).click();
    await expect(page.getByText(/No exchange request matched/i)).toBeVisible();
  });

  test("Health endpoint and unconfigured/tampered webhook reject unsigned requests securely", async ({
    request,
  }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const healthJson = (await health.json()) as { ok?: boolean };
    expect(healthJson.ok).toBe(true);

    const badWebhook = await request.post("/api/webhooks/razorpay", {
      headers: { "x-razorpay-signature": "invalid-sig", "content-type": "application/json" },
      data: JSON.stringify({ event: "payment.captured" }),
    });
    expect([401, 503]).toContain(badWebhook.status());

    const badDealSync = await request.post("/api/internal/deals/sync");
    expect(badDealSync.status()).toBe(401);

    const badCheckout = await request.post("/api/checkout", {
      headers: { "content-type": "application/json" },
      data: JSON.stringify({ branchId: "invalid" }),
    });
    expect(badCheckout.status()).toBe(400);
  });

  test("All Admin, Staff, Technician, and Customer Account routes enforce server-side auth redirects", async ({
    request,
  }) => {
    const protectedRoutes = [
      "/account",
      "/admin",
      "/admin/analytics",
      "/admin/audit-logs",
      "/admin/branches",
      "/admin/customers",
      "/admin/deals",
      "/admin/expenses",
      "/admin/inventory",
      "/admin/orders",
      "/admin/payments",
      "/admin/products",
      "/admin/purchases",
      "/admin/repairs",
      "/admin/sales",
      "/admin/settings",
      "/admin/settings/payments",
      "/admin/settings/couriers",
      "/admin/staff",
      "/admin/transfers",
      "/staff",
      "/staff/customers",
      "/staff/inventory",
      "/staff/orders",
      "/staff/quotations",
      "/staff/sales",
      "/technician",
      "/technician/jobs",
    ];

    for (const route of protectedRoutes) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), `Route ${route} should redirect unauthenticated user`).toBe(307);
      expect(res.headers()["location"]).toContain(`/login?next=${encodeURIComponent(route)}`);
    }
  });
});
