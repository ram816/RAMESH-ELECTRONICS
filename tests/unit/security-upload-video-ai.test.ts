import { describe, expect, it } from "vitest";
import {
  computeTotpCode,
  generateTotpSecret,
  hashPassword,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/security/crypto";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/security/rate-limit";
import {
  validateImageUpload,
  validateMp4Upload,
  validateVttUpload,
} from "@/lib/security/upload-validator";
import { generateGroundedAiReply, isHazardousElectricalQuery } from "@/lib/ai/assistant";
import {
  buildGroundedDraftScript,
  generateWebVttFromSegments,
  validatePresenterScriptAndConfig,
} from "@/lib/video/presenter-spec";
import { SANDBOX_SEED_PRODUCTS } from "@/lib/db/seed-data";

describe("Security Primitives: Passwords, TOTP MFA & Rate Limiting", () => {
  it("hashes and verifies strong passwords and rejects weak passwords", () => {
    expect(() => hashPassword("short")).toThrow(/10 characters/);
    const { hash, salt } = hashPassword("StrongOwnerPass#2026");
    expect(verifyPassword("StrongOwnerPass#2026", hash, salt)).toBe(true);
    expect(verifyPassword("WrongPassword#2026", hash, salt)).toBe(false);
  });

  it("generates and verifies RFC 6238 TOTP codes", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const code = computeTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, "000000", now)).toBe(false);
  });

  it("enforces sliding-window rate limits", () => {
    resetRateLimitsForTests();
    const t0 = 1_700_000_000_000;
    expect(checkRateLimit("k1", 2, 10_000, t0).allowed).toBe(true);
    expect(checkRateLimit("k1", 2, 10_000, t0 + 100).allowed).toBe(true);
    const blocked = checkRateLimit("k1", 2, 10_000, t0 + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
    expect(checkRateLimit("k1", 2, 10_000, t0 + 11_000).allowed).toBe(true);
  });
});

describe("Upload Validation (Magic Bytes, Consent & Injection Rejection)", () => {
  it("accepts genuine JPEG/PNG with consent and blocks missing consent or spoofed files", () => {
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const spoofedExe = Buffer.from("MZfake-exe-renamed-to-jpg");
    const spoofedSvg = Buffer.from("<svg><script>alert(1)</script></svg>");

    expect(
      validateImageUpload(validJpeg, { requireConsent: true, consentGiven: false }).errorCode
    ).toBe("CONSENT_REQUIRED");
    expect(
      validateImageUpload(validJpeg, { requireConsent: true, consentGiven: true }).valid
    ).toBe(true);
    expect(
      validateImageUpload(validPng, { requireConsent: true, consentGiven: true }).detectedType
    ).toBe("image/png");
    expect(validateImageUpload(spoofedExe).valid).toBe(false);
    expect(validateImageUpload(spoofedSvg).errorCode).toBe("SUSPICIOUS_CONTENT");
  });

  it("validates MP4 ftyp header and WebVTT syntax", () => {
    const validMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    ]);
    const fakeMp4 = Buffer.from("<html>not a video</html>");
    const validVtt = Buffer.from(
      generateWebVttFromSegments({
        hook: "Namaste!",
        intro: "LG 43 inch TV",
        features: "4K UHD display",
        cta: "Call now",
        durationSec: 22,
      })
    );
    const badVtt = Buffer.from("WEBVTT\n\n<script>alert(1)</script>");

    expect(validateMp4Upload(validMp4).valid).toBe(true);
    expect(validateMp4Upload(fakeMp4).valid).toBe(false);
    expect(validateVttUpload(validVtt).valid).toBe(true);
    expect(validateVttUpload(badVtt).errorCode).toBe("SUSPICIOUS_CONTENT");
  });
});

describe("Grounded AI Assistant & Electrical Safety Guardrails", () => {
  it("refuses hazardous electrical/refrigerant DIY instructions in all languages", async () => {
    expect(isHazardousElectricalQuery("How do I open my microwave and touch the capacitor?")).toBe(
      true
    );
    expect(isHazardousElectricalQuery("AC gas refill R32 at home")).toBe(true);
    expect(isHazardousElectricalQuery("माइक्रोवेव मैग्नेट्रॉन कैसे खोलें")).toBe(true);

    const reply = await generateGroundedAiReply({
      message: "How to bypass fuse on PCB power supply?",
      language: "en-IN",
      approvedProducts: SANDBOX_SEED_PRODUCTS,
    });
    expect(reply.safetyRefusal).toBe(true);
    expect(reply.answer).toMatch(/Safety Refusal/i);
  });

  it("grounds answers in verified SKU records and discloses disabled LLM provider", async () => {
    const reply = await generateGroundedAiReply({
      message: "Tell me specs and price of REHA-TV-LG43UQ75",
      language: "en-IN",
      approvedProducts: SANDBOX_SEED_PRODUCTS,
    });
    expect(reply.safetyRefusal).toBe(false);
    expect(reply.providerStatus).toBe("disabled_grounded_lookup");
    expect(reply.groundedProductSkus).toContain("REHA-TV-LG43UQ75");
    expect(reply.answer).toContain("32,990");
  });
});

describe("Video Presenter Script & Guardrails", () => {
  it("validates 15-25s grounded scripts and blocks unauthorized 3D rotation or fake discounts", () => {
    const prod = SANDBOX_SEED_PRODUCTS[0];
    const draft = buildGroundedDraftScript(prod, "en-IN");

    expect(
      validatePresenterScriptAndConfig({
        product: prod,
        durationSec: 22,
        hook: draft.script_hook_0_4s,
        intro: draft.script_intro_4_9s,
        features: draft.script_features_9_19s,
        cta: draft.script_cta_19_25s,
        uses3dRotation: false,
        authorizedImageryVerified: false,
      }).valid
    ).toBe(true);

    // 3D rotation without authorized imagery must fail
    const bad3d = validatePresenterScriptAndConfig({
      product: prod,
      durationSec: 22,
      hook: draft.script_hook_0_4s,
      intro: draft.script_intro_4_9s,
      features: draft.script_features_9_19s,
      cta: draft.script_cta_19_25s,
      uses3dRotation: true,
      authorizedImageryVerified: false,
    });
    expect(bad3d.valid).toBe(false);

    // Implying discount on full-MRP item must fail
    const fullMrpProd = { ...prod, price_paise: prod.mrp_paise };
    const badDiscount = validatePresenterScriptAndConfig({
      product: fullMrpProd,
      durationSec: 22,
      hook: "Huge 50% discount sale today!",
      intro: draft.script_intro_4_9s,
      features: draft.script_features_9_19s,
      cta: draft.script_cta_19_25s,
      uses3dRotation: false,
      authorizedImageryVerified: false,
    });
    expect(badDiscount.valid).toBe(false);
  });
});
