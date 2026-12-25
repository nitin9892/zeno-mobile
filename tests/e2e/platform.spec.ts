import { expect, test } from "@playwright/test";

test.describe("Multi-Branch Mobile Retail & Repair Platform E2E", () => {
  test("Storefront homepage, catalogue filters, clean empty-stock UX, and contact bar work cleanly", async ({
    page,
  }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    // Security headers check
    expect(res?.headers()["x-frame-options"]).toBe("DENY");
    expect(res?.headers()["x-content-type-options"]).toBe("nosniff");

    await expect(page.getByRole("link", { name: "Shop Phones" }).first()).toBeVisible();
    await expect(page.getByText("32-Point QC", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Popular Repair Services/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Why Choose/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /WhatsApp/i }).first()).toBeVisible();
    const heroLoaded = await page
      .locator('img[src="/images/zeno-hero-showcase.jpg"]')
      .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
    expect(heroLoaded).toBe(true);
    await expect(page.locator("footer").getByRole("link", { name: /Admin/i })).toHaveCount(0);

    // Navigate to Store catalogue filtered by in-stock and check quick filters & fallback
    await page.goto("/store?inStock=1");
    await expect(page.getByRole("link", { name: "Under ₹65,000" })).toBeVisible();
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/\b35[0-9]{13}\b/);

    const hasProducts = (await page.locator('a[href^="/product/"]').count()) > 0;
    if (hasProducts) {
      await page.locator('a[href^="/product/"]').first().click();
      await page.getByRole("button", { name: /Add to Cart/i }).click();
      await expect(page.getByText(/Added to cart/i)).toBeVisible();
      await page.goto("/cart");
      await expect(page.getByRole("button", { name: /Store Collect/i })).toBeVisible();
      await page.getByRole("link", { name: /Proceed to Checkout/i }).click();
      await expect(page).toHaveURL(/\/checkout/);
      await page.locator("#co-pay-method").selectOption("bank_transfer");
      await expect(page.locator("#co-utr")).toBeVisible();
      await expect(page.locator("#co-proof-file")).toBeAttached();
    } else {
      await expect(page.getByText(/No devices listed right now/i)).toBeVisible();
    }
  });

  test("Mobile viewport (375px) renders crisp hero, bottom navigation bar, and collapsible store filters without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /Buy, Repair & Upgrade/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Book Repair/i }).first()).toBeVisible();
    const bottomBar = page.locator('aside[aria-label="Sticky store contact bar"]');
    await expect(bottomBar.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(bottomBar.getByRole("link", { name: "WhatsApp" })).toBeVisible();

    const noHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
    );
    expect(noHorizontalOverflow).toBe(true);

    await page.goto("/store");
    const filterToggle = page.getByRole("button", { name: /Filters/i });
    await expect(filterToggle).toBeVisible();
    await filterToggle.click();
    await expect(page.locator("#filter-brand")).toBeVisible();
  });

  test("Public Repair Booking, Track Repair, Daily Deals, Contact, and Exchange portals enforce real Mumbai/Goa branch rules", async ({
    page,
  }) => {
    await page.goto("/repair");
    await expect(page.getByRole("heading", { name: /Book Smartphone Repair/i })).toBeVisible();
    await page.locator("#rep-brand").selectOption("Samsung");
    await expect(page.locator("#rep-model")).toContainText("Galaxy S24");
    const repBranches = await page.locator("#rep-branch").innerText();
    expect(repBranches).toContain("Borivali");
    expect(repBranches).toContain("Dahisar");
    expect(repBranches).not.toContain("Vile Parle");
    expect(repBranches).not.toContain("Goa");

    await page.goto("/track-repair");
    await page.getByLabel(/Repair ID/i).fill("REP-NOT-FOUND");
    await page.getByLabel(/Mobile/i).fill("9811122233");
    await page.getByRole("button", { name: /^Track$/i }).click();
    await expect(page.getByText(/No repair ticket matched/i)).toBeVisible();

    await page.goto("/deals");
    await expect(page.getByRole("heading", { name: /Today's Deals/i })).toBeVisible();

    await page.goto("/contact");
    await expect(page.getByText(/Borivali/i).first()).toBeVisible();
    await expect(page.getByText(/Dahisar/i).first()).toBeVisible();
    await expect(page.getByText(/Goa/i).first()).toBeVisible();

    await page.goto("/exchange");
    await page.locator("#ex-brand").selectOption("OnePlus");
    await expect(page.locator("#ex-model")).toContainText("OnePlus 12");
    const optionsText = await page.locator("#ex-branch").innerText();
    expect(optionsText).toContain("Borivali");
    expect(optionsText).toContain("Dahisar");
    expect(optionsText).not.toContain("Vile Parle");
    expect(optionsText).not.toContain("Goa");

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
      "/staff/phones",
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

  test("Device selection catalogue (/devices) renders verified Apple & Samsung families, variant sheet, and autocomplete", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/devices", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Select Your Device" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Apple/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Samsung/i })).toBeVisible();

    // Open iPhone 17 variant picker and verify genuine released variants
    await page.getByRole("button", { name: /iPhone 17.*variants/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("iPhone Air", { exact: true })).toBeVisible();
    await expect(dialog.getByText("iPhone 17 Pro Max", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Book Repair" })).toBeVisible();
    await dialog.getByRole("button", { name: "Close variant picker" }).click();

    // Switch to Samsung and verify Galaxy Z / S / A presence + autocomplete
    await page.getByRole("tab", { name: /Samsung/i }).click();
    await expect(page.getByRole("heading", { name: "Galaxy S26", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Galaxy Z Fold", exact: true })).toBeVisible();

    const search = page.getByRole("combobox", { name: "Search by phone model" });
    await search.fill("A56");
    await expect(page.getByRole("option", { name: /Galaxy A56 5G/i })).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();

    // Verify additional Android brand tabs (OnePlus, Google, Xiaomi, Vivo, Realme, Nothing)
    await page.getByRole("tab", { name: /OnePlus/i }).click();
    await expect(page.getByRole("heading", { name: "OnePlus 15", exact: true })).toBeVisible();
    await page.getByRole("tab", { name: /Google/i }).click();
    await expect(page.getByRole("heading", { name: "Pixel 11", exact: true })).toBeVisible();
    await page.getByRole("tab", { name: /Nothing/i }).click();
    await expect(page.getByRole("heading", { name: "CMF by Nothing", exact: true })).toBeVisible();

    // Verify no horizontal overflow on mobile
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBe(false);
  });
});
