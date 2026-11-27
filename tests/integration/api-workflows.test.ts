import { beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { resetSandboxDb, readSandboxDb } from "@/lib/db";
import { assertBackendReady } from "@/lib/db";
import { resetRateLimitsForTests } from "@/lib/security/rate-limit";
import { computeRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { computeTotpCode } from "@/lib/security/crypto";
import { generateWebVttFromSegments } from "@/lib/video/presenter-spec";

import { POST as createOrder } from "@/app/api/orders/route";
import { GET as getOrder } from "@/app/api/orders/[id]/route";
import { POST as razorpayWebhook } from "@/app/api/payments/razorpay/webhook/route";
import { POST as createRepair, GET as listRepairs } from "@/app/api/repairs/route";
import { POST as requestRepairOtp } from "@/app/api/repairs/track/otp/route";
import { POST as verifyRepairOtp } from "@/app/api/repairs/track/verify/route";
import { GET as trackRepairGet, POST as approveEstimate } from "@/app/api/repairs/track/route";
import { PATCH as adminUpdateRepair } from "@/app/api/repairs/[id]/route";
import { POST as bootstrapAdmin } from "@/app/api/admin/bootstrap/route";
import { POST as adminLogin } from "@/app/api/admin/login/route";
import { POST as adminMfa } from "@/app/api/admin/mfa/route";
import { POST as adminVideos } from "@/app/api/admin/videos/route";
import { GET as adminBackup, POST as adminRestore } from "@/app/api/admin/backup/route";
import { GET as getProduct } from "@/app/api/products/[id]/route";

const TEST_DATA_DIR = ".sandbox-data/vitest-integration";

beforeEach(() => {
  process.env.APP_MODE = "sandbox";
  process.env.DATA_BACKEND = "sandbox";
  process.env.SANDBOX_DATA_DIR = TEST_DATA_DIR;
  process.env.RAZORPAY_WEBHOOK_SECRET = "test-webhook-secret-123";
  process.env.ADMIN_BOOTSTRAP_TOKEN = "bootstrap-secret-token-999";
  process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef0123456789abcdef";
  process.env.OTP_HMAC_SECRET = "test-otp-secret-0123456789abcdef0123456789abcdef";
  const absDir = path.resolve(process.cwd(), TEST_DATA_DIR);
  if (fs.existsSync(absDir)) {
    fs.rmSync(absDir, { recursive: true, force: true });
  }
  resetRateLimitsForTests();
  resetSandboxDb();
});

describe("Production Fail-Closed Integrity", () => {
  it("refuses to silently substitute sandbox when APP_MODE=production without Supabase", () => {
    process.env.APP_MODE = "production";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "";
    expect(() => assertBackendReady()).toThrow(/PRODUCTION_MISCONFIGURED/);
    process.env.APP_MODE = "sandbox";
  });
});

describe("Payment Webhook Verification, Idempotency & Order Authorization", () => {
  it("verifies signed webhook, ignores duplicates, handles failures, and enforces order auth", async () => {
    const dbBefore = readSandboxDb();
    const tv = dbBefore.products[0];
    const initialStock = tv.stock_qty;

    // 1. Create order
    const orderRes = await createOrder(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: "Kiran Patil",
          customer_phone: "9876543210",
          customer_email: "kiran@example.com",
          shipping_address: {
            line1: "Main Road",
            city: "Ramdurg",
            state: "Karnataka",
            pincode: "591123",
          },
          marketing_consent: false,
          items: [{ product_id: tv.id, quantity: 1 }],
        }),
      })
    );
    expect(orderRes.status).toBe(201);
    const created = await orderRes.json();
    const orderId = created.order.id as string;
    const accessToken = created.orderAccessToken as string;
    const gwOrderId = created.payment.gatewayOrderId as string;

    // 2. Order Authorization: no token -> 401; bad token -> 403; valid token -> 200
    const unauthRes = await getOrder(new Request(`http://localhost/api/orders/${orderId}`), {
      params: Promise.resolve({ id: orderId }),
    });
    expect(unauthRes.status).toBe(401);

    const badTokRes = await getOrder(
      new Request(`http://localhost/api/orders/${orderId}?accessToken=forged.token`),
      { params: Promise.resolve({ id: orderId }) }
    );
    expect(badTokRes.status).toBe(403);

    const goodTokRes = await getOrder(
      new Request(`http://localhost/api/orders/${orderId}?accessToken=${encodeURIComponent(accessToken)}`),
      { params: Promise.resolve({ id: orderId }) }
    );
    expect(goodTokRes.status).toBe(200);

    // 3. Forged webhook signature -> 401
    const payloadObj = {
      event: "payment.captured",
      event_id: "evt_unique_001",
      payload: {
        payment: {
          entity: {
            id: "pay_001",
            order_id: gwOrderId,
            amount: created.order.total_paise,
            currency: "INR",
            status: "captured",
          },
        },
      },
    };
    const rawBody = JSON.stringify(payloadObj);

    const badSigRes = await razorpayWebhook(
      new Request("http://localhost/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": "00000000000000000000000000000000",
        },
        body: rawBody,
      })
    );
    expect(badSigRes.status).toBe(401);
    expect(readSandboxDb().products[0].stock_qty).toBe(initialStock);

    // 4. Valid signed success webhook -> 200, stock decremented ONCE
    const validSig = computeRazorpayWebhookSignature(rawBody, "test-webhook-secret-123");
    const okHookRes = await razorpayWebhook(
      new Request("http://localhost/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": validSig,
          "x-razorpay-event-id": "evt_unique_001",
        },
        body: rawBody,
      })
    );
    expect(okHookRes.status).toBe(200);
    const okHookData = await okHookRes.json();
    expect(okHookData.status).toBe("processed");
    expect(okHookData.paymentStatus).toBe("paid");
    expect(readSandboxDb().products[0].stock_qty).toBe(initialStock - 1);

    // 5. Duplicate webhook replay -> idempotent no-op, stock NOT decremented again
    const dupHookRes = await razorpayWebhook(
      new Request("http://localhost/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": validSig,
          "x-razorpay-event-id": "evt_unique_001",
        },
        body: rawBody,
      })
    );
    expect(dupHookRes.status).toBe(200);
    expect((await dupHookRes.json()).status).toBe("duplicate_ignored");
    expect(readSandboxDb().products[0].stock_qty).toBe(initialStock - 1);

    // 6. Second order with signed failure webhook -> stock unchanged
    const order2Res = await createOrder(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: "Meena Rao",
          customer_phone: "9876543211",
          shipping_address: {
            line1: "Market St",
            city: "Ramdurg",
            state: "Karnataka",
            pincode: "591123",
          },
          items: [{ product_id: tv.id, quantity: 1 }],
        }),
      })
    );
    const order2 = await order2Res.json();
    const failBody = JSON.stringify({
      event: "payment.failed",
      event_id: "evt_fail_002",
      payload: {
        payment: {
          entity: {
            id: "pay_fail_002",
            order_id: order2.payment.gatewayOrderId,
            amount: order2.order.total_paise,
            currency: "INR",
            status: "failed",
            error_description: "Insufficient funds",
          },
        },
      },
    });
    const failSig = computeRazorpayWebhookSignature(failBody, "test-webhook-secret-123");
    const failRes = await razorpayWebhook(
      new Request("http://localhost/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": failSig,
        },
        body: failBody,
      })
    );
    expect(failRes.status).toBe(200);
    expect((await failRes.json()).paymentStatus).toBe("failed");
    expect(readSandboxDb().products[0].stock_qty).toBe(initialStock - 1);
  });
});

describe("Repair Privacy, OTP Verification, Estimate Approval & Admin Permissions", () => {
  it("enforces repair privacy, admin bootstrap without default password, MFA, video upload & backup/restore", async () => {
    // 1. Unauthenticated repair list blocked
    const unauthList = await listRepairs(new Request("http://localhost/api/repairs"));
    expect(unauthList.status).toBe(401);

    // 2. Book repair
    const bookRes = await createRepair(
      new Request("http://localhost/api/repairs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_type: "home",
          appliance_category: "Washing Machine",
          brand: "Samsung",
          model_number: "WW70T4020EE",
          fault_description: "Drum not spinning and showing error code 4C",
          customer_name: "Suresh Kulkarni",
          customer_phone: "9845012345",
          service_address: "Near Bus Stand, Ramdurg 591123",
          photo_consent: false,
        }),
      })
    );
    expect(bookRes.status).toBe(201);
    const booked = await bookRes.json();
    const token = booked.trackingToken as string;

    // 3. Public access with token ALONE is blocked (401)
    const tokenOnlyRes = await trackRepairGet(
      new Request(`http://localhost/api/repairs/track?token=${encodeURIComponent(token)}`)
    );
    expect(tokenOnlyRes.status).toBe(401);

    // 4. Request OTP -> verify wrong OTP fails -> verify right OTP succeeds
    const otpReqRes = await requestRepairOtp(
      new Request("http://localhost/api/repairs/track/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackingToken: token, phone: "9845012345" }),
      })
    );
    expect(otpReqRes.status).toBe(200);
    const otpData = await otpReqRes.json();
    expect(otpData.sandboxOtpPreview).toMatch(/^\d{6}$/);

    const badOtpRes = await verifyRepairOtp(
      new Request("http://localhost/api/repairs/track/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackingToken: token, phone: "9845012345", otpCode: "000000" }),
      })
    );
    expect(badOtpRes.status).toBe(401);

    const goodOtpRes = await verifyRepairOtp(
      new Request("http://localhost/api/repairs/track/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingToken: token,
          phone: "9845012345",
          otpCode: otpData.sandboxOtpPreview,
        }),
      })
    );
    expect(goodOtpRes.status).toBe(200);
    const verifiedRepair = await goodOtpRes.json();
    expect(verifiedRepair.booking.customer_name).toBe("Suresh Kulkarni");

    // 5. Admin bootstrap: rejects bad token, succeeds with valid token, zero default passwords
    const badBoot = await bootstrapAdmin(
      new Request("http://localhost/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bootstrapToken: "wrong-token-123",
          fullName: "Ramesh Owner",
          email: "owner@reha.in",
          password: "OwnerStrongPassword#2026",
        }),
      })
    );
    expect(badBoot.status).toBe(403);

    const okBoot = await bootstrapAdmin(
      new Request("http://localhost/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bootstrapToken: "bootstrap-secret-token-999",
          fullName: "Ramesh Owner",
          email: "owner@reha.in",
          password: "OwnerStrongPassword#2026",
        }),
      })
    );
    expect(okBoot.status).toBe(201);
    const sessionCookie = okBoot.headers.get("set-cookie")?.split(";")[0] || "";
    expect(sessionCookie).toContain("reha_session=");

    // 6. Owner issues & approves repair estimate -> customer approves -> status estimate_approved
    const estRes = await adminUpdateRepair(
      new Request(`http://localhost/api/repairs/${booked.bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: JSON.stringify({
          status: "diagnosis",
          estimate_parts_paise: 150000,
          estimate_labor_paise: 50000,
          owner_approve_estimate: true,
        }),
      }),
      { params: Promise.resolve({ id: booked.bookingId }) }
    );
    expect(estRes.status).toBe(200);

    const custApproveRes = await approveEstimate(
      new Request("http://localhost/api/repairs/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingToken: token,
          repairAccessToken: verifiedRepair.repairAccessToken,
          decision: "approve",
        }),
      })
    );
    expect(custApproveRes.status).toBe(200);
    expect((await custApproveRes.json()).booking.status).toBe("estimate_approved");

    // 7. Enable TOTP MFA and verify login enforces MFA
    const mfaSetupRes = await adminMfa(
      new Request("http://localhost/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: JSON.stringify({ action: "setup" }),
      })
    );
    const { secret } = await mfaSetupRes.json();
    const totpNow = computeTotpCode(secret);
    const mfaEnableRes = await adminMfa(
      new Request("http://localhost/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: JSON.stringify({ action: "verify_enable", code: totpNow }),
      })
    );
    expect(mfaEnableRes.status).toBe(200);

    const loginNoMfa = await adminLogin(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "owner@reha.in", password: "OwnerStrongPassword#2026" }),
      })
    );
    expect(loginNoMfa.status).toBe(401);

    const loginWithMfa = await adminLogin(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "owner@reha.in",
          password: "OwnerStrongPassword#2026",
          totpCode: computeTotpCode(secret),
        }),
      })
    );
    expect(loginWithMfa.status).toBe(200);

    // 8. Video Presenter workflow: draft -> in_review -> manual MP4+VTT upload -> approve -> publish
    const prod = readSandboxDb().products[0];
    const draftRes = await adminVideos(
      new Request("http://localhost/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: JSON.stringify({
          product_id: prod.id,
          language: "en-IN",
          duration_sec: 22,
          script_hook_0_4s: "Namaste from Ramdurg!",
          script_intro_4_9s: "Meet the LG 43UQ7500PSF 4K Smart TV.",
          script_features_9_19s: "Verified 4K UHD 60Hz display with 3 HDMI ports and 20W sound.",
          script_cta_19_25s: "Visit RAMESH ELECTRONICS AND HOME APPLIANCES today.",
          uses_3d_rotation: false,
          authorized_imagery_verified: false,
        }),
      })
    );
    expect(draftRes.status).toBe(200);
    const { video } = await draftRes.json();

    // Upload valid MP4 + VTT
    const mp4Bytes = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00,
    ]);
    const vttText = generateWebVttFromSegments({
      hook: "Namaste from Ramdurg!",
      intro: "Meet the LG 43UQ7500PSF 4K Smart TV.",
      features: "Verified 4K UHD 60Hz display with 3 HDMI ports.",
      cta: "Visit RAMESH ELECTRONICS AND HOME APPLIANCES today.",
      durationSec: 22,
    });
    const fd = new FormData();
    fd.set("video_id", video.id);
    fd.set("mp4_file", new Blob([mp4Bytes], { type: "video/mp4" }), "clip.mp4");
    fd.set("vtt_file", new Blob([vttText], { type: "text/vtt" }), "clip.vtt");

    const uploadRes = await adminVideos(
      new Request("http://localhost/api/admin/videos", {
        method: "POST",
        headers: { Cookie: sessionCookie },
        body: fd,
      })
    );
    expect(uploadRes.status).toBe(200);

    // Approve then Publish
    for (const target_status of ["approved", "published"] as const) {
      const trRes = await adminVideos(
        new Request("http://localhost/api/admin/videos", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: sessionCookie },
          body: JSON.stringify({
            product_id: prod.id,
            language: "en-IN",
            duration_sec: 22,
            script_hook_0_4s: "Namaste from Ramdurg!",
            script_intro_4_9s: "Meet the LG 43UQ7500PSF 4K Smart TV.",
            script_features_9_19s: "Verified 4K UHD 60Hz display with 3 HDMI ports and 20W sound.",
            script_cta_19_25s: "Visit RAMESH ELECTRONICS AND HOME APPLIANCES today.",
            target_status,
          }),
        })
      );
      expect(trRes.status).toBe(200);
    }

    // Product detail API returns published clip for en-IN, and null for kn-IN (separate per language!)
    const prodEn = await (
      await getProduct(new Request(`http://localhost/api/products/${prod.slug}?lang=en-IN`), {
        params: Promise.resolve({ id: prod.slug }),
      })
    ).json();
    expect(prodEn.presenterVideo?.mp4_url).toBeTruthy();
    expect(prodEn.presenterVideo?.vtt_url).toBeTruthy();

    const prodKn = await (
      await getProduct(new Request(`http://localhost/api/products/${prod.slug}?lang=kn-IN`), {
        params: Promise.resolve({ id: prod.slug }),
      })
    ).json();
    expect(prodKn.presenterVideo).toBeNull();

    // 9. Backup & Restore
    const backupRes = await adminBackup(
      new Request("http://localhost/api/admin/backup?format=json", {
        headers: { Cookie: sessionCookie },
      })
    );
    expect(backupRes.status).toBe(200);
    const backupJson = await backupRes.text();

    const restoreRes = await adminRestore(
      new Request("http://localhost/api/admin/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: sessionCookie },
        body: backupJson,
      })
    );
    expect(restoreRes.status).toBe(200);
    expect((await restoreRes.json()).restored).toBe(true);
  });
});
