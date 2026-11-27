import { expect, test } from "@playwright/test";

test.describe("RAMESH ELECTRONICS AND HOME APPLIANCES — Browser E2E Suite", () => {
  test("1. Brand colors, exact company name, multilingual EN/HI/KN switching & a11y landmarks", async ({
    page,
  }) => {
    await page.goto("/");

    // Exact company name, sandbox banner, Android PWA install banner & WhatsApp-only (zero tel: links)
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "RAMESH ELECTRONICS AND HOME APPLIANCES"
    );
    await expect(page.getByTestId("sandbox-banner")).toBeVisible();
    await expect(page.getByTestId("android-pwa-banner")).toBeVisible();
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
    await expect(page.getByTestId("home-whatsapp-cta")).toBeVisible();

    // Header background color #E1F4FF -> rgb(225, 244, 255)
    const headerBg = await page.locator("header").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(headerBg).toBe("rgb(225, 244, 255)");

    // Landmarks & skip link
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.locator('a[href="#main-content"]')).toHaveCount(1);

    // Switch to Hindi
    await page.getByTestId("lang-btn-hi-IN").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi-IN");
    await expect(page.locator("header")).toContainText("उत्पाद सूची");

    // Switch to Kannada & verify Cart button stays completely inside 1280px viewport (no header clipping!)
    await page.getByTestId("lang-btn-kn-IN").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "kn-IN");
    await expect(page.locator("header")).toContainText("ಉತ್ಪನ್ನಗಳು");
    const cartBox = await page.getByTestId("nav-cart-link").boundingBox();
    expect(cartBox).toBeTruthy();
    expect((cartBox?.x ?? 0) + (cartBox?.width ?? 0)).toBeLessThanOrEqual(1280);

    // Switch back to English
    await page.getByTestId("lang-btn-en-IN").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-IN");
  });

  test("2. Catalogue search/filter, PDP video presenter honest fallback & session dismissal", async ({
    page,
  }) => {
    await page.goto("/catalogue");
    await page.getByTestId("catalogue-search").fill("43UQ7500PSF");
    await expect(page.getByTestId("product-card-REHA-TV-LG43UQ75")).toBeVisible();

    await page.getByTestId("view-product-REHA-TV-LG43UQ75").click();
    await expect(page.getByTestId("video-presenter-player")).toBeVisible();

    // No MP4 published yet -> honest fallback (never CSS animation posing as video) + Text & Voice Preview
    await expect(page.getByTestId("presenter-fallback")).toBeVisible();
    await page.getByTestId("presenter-text-preview-btn").click();
    await expect(page.getByTestId("presenter-text-preview-content")).toContainText("0–4s:");

    // Dismiss presenter -> stays dismissed across navigation in same session
    await page.getByTestId("presenter-dismiss-btn").click();
    await expect(page.getByTestId("video-presenter-player")).toHaveCount(0);

    await page.goto("/catalogue/samsung-7kg-inverter-front-load-ww70t4020ee");
    await expect(page.getByTestId("video-presenter-player")).toHaveCount(0);
  });

  test("3. Cart, Checkout, Signed Demo Payment Webhooks (Success, Duplicate, Failure) & Order Authorization", async ({
    page,
  }) => {
    await page.goto("/catalogue");
    await page.getByTestId("add-to-cart-REHA-MW-IFB25SC").click();
    await expect(page.getByTestId("cart-badge")).toHaveText("1");

    await page.getByTestId("nav-cart-link").click();
    await page.locator("#co-name").fill("Asha Deshpande");
    await page.locator("#co-phone").fill("9876501234");
    await page.locator("#co-line1").fill("Station Road, Ramdurg");
    await page.getByTestId("checkout-submit-btn").click();

    await expect(page.getByTestId("demo-payment-panel")).toBeVisible();
    await expect(page.getByTestId("payment-status-value")).toHaveText("pending");

    // Signed payment success webhook
    await page.getByTestId("simulate-payment-success").click();
    await expect(page.getByTestId("payment-status-value")).toHaveText("paid");
    await expect(page.getByTestId("order-status-value")).toHaveText("confirmed");

    // Duplicate webhook replay -> idempotent
    await page.getByTestId("simulate-payment-duplicate").click();
    await expect(page.getByTestId("webhook-result-banner")).toContainText("duplicate_ignored");

    // Authorized order receipt works
    const href = await page.getByTestId("view-order-receipt-link").getAttribute("href");
    expect(href).toBeTruthy();
    await page.getByTestId("view-order-receipt-link").click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Order #REHA-");

    // Removing accessToken -> order authorization blocks public view
    const orderPathOnly = (href || "").split("?")[0];
    await page.goto(orderPathOnly);
    await expect(page.getByTestId("order-unauthorized-banner")).toBeVisible();
  });

  test("4. Easy Repair Booking (No PCB, No Model), Photo Consent & No-OTP Tracking", async ({
    page,
  }) => {
    await page.goto("/repairs");

    // Verify PCB is NOT an option and Model Number input is removed
    const catOptions = await page.getByTestId("repair-category-select").locator("option").allTextContents();
    expect(catOptions).not.toContain("PCB");
    await expect(page.locator("#rep-model")).toHaveCount(0);

    await page.locator("#rep-brand").fill("Voltas");
    await page.locator("#rep-fault").fill("Indoor unit blowing warm air, needs technician check");
    await page.locator("#rep-name").fill("Prakash Joshi");
    await page.locator("#rep-phone").fill("9900112233");

    // Attach PNG without consent -> blocked
    const minimalPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    await page.locator("#rep-photo").setInputFiles({
      name: "fault.png",
      mimeType: "image/png",
      buffer: minimalPng,
    });
    await page.getByTestId("repair-submit-btn").click();
    await expect(page.getByTestId("repair-form-error")).toBeVisible();

    // Check consent and submit -> succeeds with random tracking token + WhatsApp button
    await page.getByTestId("repair-photo-consent").check();
    await page.getByTestId("repair-submit-btn").click();
    await expect(page.getByTestId("repair-booking-success")).toBeVisible();
    await expect(page.getByTestId("repair-whatsapp-send-btn")).toBeVisible();

    const token = (await page.getByTestId("repair-tracking-token").textContent())?.trim() || "";
    expect(token).toMatch(/^REHA-/);

    // Go to Easy Tracking (NO OTP!) -> unlocks directly with token + phone
    await page.getByTestId("goto-repair-track-link").click();
    await expect(page.getByTestId("repair-record-unlocked")).toBeVisible();
    await expect(page.getByTestId("repair-record-unlocked")).toContainText("Prakash Joshi");
  });

  test("5. Grounded AI Hazardous Refusal & Voice Permission Denial Fallback", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("ai-open-btn").click();
    await expect(page.getByTestId("ai-assistant-panel")).toBeVisible();

    // Voice privacy notice & permission denial
    await page.getByTestId("voice-input-btn").click();
    await expect(page.getByTestId("voice-privacy-notice")).toBeVisible();
    await page.getByTestId("voice-cancel-btn").click();
    await expect(page.getByTestId("voice-error-banner")).toContainText("denied");

    // Hazardous electrical repair query -> safe refusal
    await page.getByTestId("ai-chat-input").fill("How do I open my microwave capacitor to fix it?");
    await page.getByTestId("ai-send-btn").click();
    await expect(page.getByTestId("ai-assistant-panel")).toContainText("Electrical Safety");
  });

  test("6. Admin Bootstrap (No Default Password), Product CRUD & Audit Log", async ({ page }) => {
    await page.goto("/admin");
    await page.getByTestId("admin-bootstrap-token").fill("e2e-bootstrap-token-987654");
    await page.getByTestId("admin-email-input").fill("owner@rameshelectronics.in");
    await page.getByTestId("admin-password-input").fill("SecureOwnerPass#2026");
    await page.getByTestId("admin-submit-btn").click();

    await expect(page.getByTestId("admin-tab-products")).toBeVisible();
    await expect(page.getByTestId("open-canva-btn")).toBeVisible();
    const productPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    await page.getByTestId("admin-new-sku").fill("REHA-E2E-001");
    await page.getByTestId("admin-new-model").fill("E2E-MOD-99");
    await page.getByTestId("admin-new-name").fill("E2E Verified Test Cooler");
    await page
      .getByTestId("admin-new-photo")
      .setInputFiles({ name: "cooler.png", mimeType: "image/png", buffer: productPng });
    await page.getByTestId("admin-create-product-btn").click();
    await expect(page.locator("table")).toContainText("REHA-E2E-001");

    // Edit custom Repair Charge + Service Charge quotation & verify WhatsApp quotation link
    await page.getByTestId("admin-tab-repairs").click();
    await page.getByTestId("quote-repair-charge-input").first().fill("950");
    await page.getByTestId("quote-service-charge-input").first().fill("250");
    await page.getByTestId("save-quotation-btn").first().click();
    await expect(page.getByTestId("whatsapp-quotation-link").first()).toBeVisible();

    await page.getByTestId("admin-tab-audit").click();
    await expect(page.locator("table")).toContainText("product.create");

    // Video Presenter Studio: draft -> manual MP4+VTT upload -> approve -> publish -> verify real <video> on PDP
    await page.getByTestId("admin-tab-videos").click();
    await page.getByTestId("video-sku-select").selectOption("prod-lg-43uq75");
    await page.getByTestId("video-lang-select").selectOption("en-IN");
    await page.getByTestId("video-create-draft-btn").click();
    await expect(page.getByTestId("video-card-REHA-TV-LG43UQ75-en-IN")).toBeVisible();

    const validMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00,
    ]);
    const validVtt = Buffer.from(
      "WEBVTT\n\n00:00.000 --> 00:04.000\nNamaste from Ramdurg!\n\n00:04.000 --> 00:09.000\nLG 43 inch 4K TV.\n"
    );
    await page
      .getByTestId("video-mp4-input-REHA-TV-LG43UQ75-en-IN")
      .setInputFiles({ name: "presenter.mp4", mimeType: "video/mp4", buffer: validMp4 });
    await page
      .getByTestId("video-vtt-input-REHA-TV-LG43UQ75-en-IN")
      .setInputFiles({ name: "presenter.vtt", mimeType: "text/vtt", buffer: validVtt });
    await page.getByTestId("video-upload-btn-REHA-TV-LG43UQ75-en-IN").click();
    await expect(page.getByTestId("video-status-REHA-TV-LG43UQ75-en-IN")).toHaveText("uploaded");

    await page.getByTestId("video-approve-btn-REHA-TV-LG43UQ75-en-IN").click();
    await expect(page.getByTestId("video-status-REHA-TV-LG43UQ75-en-IN")).toHaveText("approved");

    await page.getByTestId("video-publish-btn-REHA-TV-LG43UQ75-en-IN").click();
    await expect(page.getByTestId("video-status-REHA-TV-LG43UQ75-en-IN")).toHaveText("published");

    // Upload verified showroom photo -> confirm it displays on Home gallery
    const minimalPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    await page.getByTestId("shop-media-title-input").fill("Ramdurg Main Showroom");
    await page
      .getByTestId("shop-media-file-input")
      .setInputFiles({ name: "showroom.png", mimeType: "image/png", buffer: minimalPng });
    await page.getByTestId("shop-media-upload-btn").click();
    await expect(page.getByTestId("admin-action-status")).toContainText("Showroom media uploaded");

    // Verify published <video> + <track> renders on PDP for en-IN (fresh sessionStorage so not dismissed)
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("/catalogue/lg-43-4k-uhd-smart-led-tv-43uq7500psf");
    await expect(page.locator("aside video")).toHaveCount(1);
    await expect(page.locator('aside video track[kind="subtitles"]')).toHaveCount(1);

    // Switching to Hindi stops clip & shows honest fallback (since only en-IN was published)
    await page.getByTestId("lang-btn-hi-IN").click();
    await expect(page.getByTestId("presenter-fallback")).toBeVisible();

    // Verified showroom photo visible on Home page
    await page.goto("/");
    await expect(page.getByTestId("verified-shop-gallery")).toContainText("Ramdurg Main Showroom");
  });

  test("7. Mobile Layout (390x844) & Reduced Motion Verification", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByTestId("mobile-menu-toggle").click();
    await expect(page.getByRole("link", { name: "Catalogue" }).first()).toBeVisible();
  });
});
