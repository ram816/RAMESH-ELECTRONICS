import type { Product, SupportedLanguage, VideoWorkflowStatus } from "@/lib/types";
import { COMPANY_NAME, getVideoProviderConfig } from "@/lib/config";
import { getProductLocalizedText } from "@/lib/i18n/translations";

export const PRESENTER_CHARACTER_SPEC = {
  characterRefId: "REHA-PRESENTER-ROYALBLUE-SARI-V1",
  persona: "Consistent fictional adult Indian female store presenter",
  wardrobe: "Royal blue sari (#1256A4) with crisp yellow border (#FFDC43)",
  aspectRatio: "9:16" as const,
  minDurationSec: 15,
  maxDurationSec: 25,
  segments: [
    { key: "hook", label: "Hook", startSec: 0, endSec: 4 },
    { key: "intro", label: "Introduction", startSec: 4, endSec: 9 },
    { key: "features", label: "Verified Features", startSec: 9, endSec: 19 },
    { key: "cta", label: "Call to Action", startSec: 19, endSec: 25 },
  ] as const,
  visualDirection:
    "Vertical 9:16 framing, natural lip sync, subtle cinematic royal-blue/gold ambient glow and soft particles, synchronized WebVTT captions. 3D product rotation permitted ONLY when accurate 3D model or authorized brand imagery is verified.",
} as const;

export const ALLOWED_WORKFLOW_TRANSITIONS: Record<VideoWorkflowStatus, VideoWorkflowStatus[]> = {
  draft_script: ["in_review", "rejected"],
  in_review: ["rendering", "uploaded", "draft_script", "rejected"],
  rendering: ["uploaded", "in_review", "rejected"],
  uploaded: ["approved", "in_review", "rejected"],
  approved: ["published", "in_review", "rejected"],
  published: ["in_review", "rejected"],
  rejected: ["draft_script"],
};

export interface ScriptValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePresenterScriptAndConfig(params: {
  product: Product;
  durationSec: number;
  hook: string;
  intro: string;
  features: string;
  cta: string;
  uses3dRotation: boolean;
  authorizedImageryVerified: boolean;
}): ScriptValidationResult {
  const errors: string[] = [];

  if (
    params.durationSec < PRESENTER_CHARACTER_SPEC.minDurationSec ||
    params.durationSec > PRESENTER_CHARACTER_SPEC.maxDurationSec
  ) {
    errors.push(
      `Clip duration must be between ${PRESENTER_CHARACTER_SPEC.minDurationSec} and ${PRESENTER_CHARACTER_SPEC.maxDurationSec} seconds.`
    );
  }

  if (!params.hook.trim() || params.hook.trim().length < 8) {
    errors.push("Hook segment (0-4s) is required.");
  }
  if (!params.intro.trim() || params.intro.trim().length < 8) {
    errors.push("Introduction segment (4-9s) is required.");
  }
  if (!params.features.trim() || params.features.trim().length < 12) {
    errors.push("Verified features segment (9-19s) is required.");
  }
  if (!params.cta.trim() || params.cta.trim().length < 8) {
    errors.push("Call-to-action segment (19-25s) is required.");
  }

  // Enforce 3D product rotation rule: ONLY allowed with authorized model/imagery
  if (params.uses3dRotation && (!params.authorizedImageryVerified || !params.product.has_authorized_3d_or_imagery)) {
    errors.push(
      "3D product rotation is prohibited unless accurate 3D model or authorized product imagery is verified for this SKU."
    );
  }

  // Guard against implying discounts when none exist on the product
  const combinedText = `${params.hook} ${params.intro} ${params.features} ${params.cta}`.toLowerCase();
  const hasRealDiscount = params.product.price_paise < params.product.mrp_paise;
  if (!hasRealDiscount && /(discount|off|sale|freebie|cashback|छूट|ರಿಯಾಯಿತಿ)/i.test(combinedText)) {
    errors.push(
      "Script references a discount or offer, but this SKU currently has no verified discount below MRP."
    );
  }

  return { valid: errors.length === 0, errors };
}

export function buildGroundedDraftScript(product: Product, language: SupportedLanguage) {
  const loc = getProductLocalizedText(product, language);
  const topSpecs = Object.entries(product.verified_specs)
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");

  if (language === "hi-IN") {
    return {
      character_ref_id: getVideoProviderConfig().characterRefId,
      duration_sec: 22,
      script_hook_0_4s: `नमस्ते! ${COMPANY_NAME} में आपका स्वागत है।`,
      script_intro_4_9s: `यह है ${product.brand} का मॉडल ${product.model_number} (SKU: ${product.sku}).`,
      script_features_9_19s: `सत्यापित विशेषताएं: ${topSpecs}. ${loc.warranty}`,
      script_cta_19_25s: `विवरण देखें या WhatsApp पर संदेश भेजें।`,
    };
  }

  if (language === "kn-IN") {
    return {
      character_ref_id: getVideoProviderConfig().characterRefId,
      duration_sec: 22,
      script_hook_0_4s: `ನಮಸ್ಕಾರ! ${COMPANY_NAME} ಗೆ ಸ್ವಾಗತ.`,
      script_intro_4_9s: `ಇದು ${product.brand} ಮಾಡೆಲ್ ${product.model_number} (SKU: ${product.sku}).`,
      script_features_9_19s: `ಪರಿಶೀಲಿಸಿದ ವೈಶಿಷ್ಟ್ಯಗಳು: ${topSpecs}. ${loc.warranty}`,
      script_cta_19_25s: `ವಿವರಗಳನ್ನು ನೋಡಿ ಅಥವಾ WhatsApp ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸಿ.`,
    };
  }

  return {
    character_ref_id: getVideoProviderConfig().characterRefId,
    duration_sec: 22,
    script_hook_0_4s: `Namaste! Looking for a reliable ${product.category} in Ramdurg?`,
    script_intro_4_9s: `Meet the ${product.brand} ${product.model_number} at ${COMPANY_NAME}.`,
    script_features_9_19s: `Verified specifications include ${topSpecs}. Covered by ${loc.warranty}`,
    script_cta_19_25s: `Check full specifications or message us on WhatsApp to reserve yours today.`,
  };
}

export function generateWebVttFromSegments(segments: {
  hook: string;
  intro: string;
  features: string;
  cta: string;
  durationSec: number;
}): string {
  const end = Math.min(25, Math.max(15, segments.durationSec));
  const endStr = `00:${String(end).padStart(2, "0")}.000`;
  return [
    "WEBVTT",
    "",
    "00:00.000 --> 00:04.000",
    segments.hook.trim(),
    "",
    "00:04.000 --> 00:09.000",
    segments.intro.trim(),
    "",
    "00:09.000 --> 00:19.000",
    segments.features.trim(),
    "",
    `00:19.000 --> ${endStr}`,
    segments.cta.trim(),
    "",
  ].join("\n");
}
