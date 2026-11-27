import crypto from "node:crypto";

export interface UploadValidationResult {
  valid: boolean;
  detectedType?: "image/jpeg" | "image/png" | "image/webp" | "video/mp4" | "text/vtt";
  extension?: ".jpg" | ".png" | ".webp" | ".mp4" | ".vtt";
  errorCode?:
    | "FILE_EMPTY"
    | "FILE_TOO_LARGE"
    | "UNSUPPORTED_FILE_TYPE"
    | "INVALID_MAGIC_BYTES"
    | "INVALID_VTT_FORMAT"
    | "CONSENT_REQUIRED"
    | "SUSPICIOUS_CONTENT";
  errorMessage?: string;
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_MP4_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_VTT_BYTES = 256 * 1024; // 256 KB

function isJpeg(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isPng(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function isWebp(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function isMp4(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // ISO Base Media File Format: box type 'ftyp' at bytes 4..7
  return buf.subarray(4, 8).toString("ascii") === "ftyp";
}

function hasDangerousHeader(buf: Buffer): boolean {
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) return true; // Windows PE/EXE (MZ)
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return true; // ELF
  const prefix = buf.subarray(0, Math.min(buf.length, 512)).toString("utf8").toLowerCase();
  if (prefix.includes("<script") || prefix.includes("<svg") || prefix.includes("<!doctype html") || prefix.includes("<html")) {
    return true;
  }
  return false;
}

export function validateImageUpload(
  buffer: Buffer,
  options: { requireConsent?: boolean; consentGiven?: boolean; maxBytes?: number } = {}
): UploadValidationResult {
  if (options.requireConsent && !options.consentGiven) {
    return {
      valid: false,
      errorCode: "CONSENT_REQUIRED",
      errorMessage: "Explicit customer consent is required before uploading a fault photo.",
    };
  }
  if (!buffer || buffer.length === 0) {
    return { valid: false, errorCode: "FILE_EMPTY", errorMessage: "Uploaded file is empty." };
  }
  const limit = options.maxBytes ?? MAX_IMAGE_BYTES;
  if (buffer.length > limit) {
    return {
      valid: false,
      errorCode: "FILE_TOO_LARGE",
      errorMessage: `Image exceeds maximum allowed size of ${Math.round(limit / (1024 * 1024))} MB.`,
    };
  }
  if (hasDangerousHeader(buffer)) {
    return {
      valid: false,
      errorCode: "SUSPICIOUS_CONTENT",
      errorMessage: "Executable, HTML, or SVG content is not permitted.",
    };
  }
  if (isJpeg(buffer)) {
    return { valid: true, detectedType: "image/jpeg", extension: ".jpg" };
  }
  if (isPng(buffer)) {
    return { valid: true, detectedType: "image/png", extension: ".png" };
  }
  if (isWebp(buffer)) {
    return { valid: true, detectedType: "image/webp", extension: ".webp" };
  }
  return {
    valid: false,
    errorCode: "INVALID_MAGIC_BYTES",
    errorMessage: "Only genuine JPEG, PNG, or WebP images are accepted.",
  };
}

export function validateMp4Upload(buffer: Buffer, maxBytes = MAX_MP4_BYTES): UploadValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, errorCode: "FILE_EMPTY", errorMessage: "Uploaded MP4 file is empty." };
  }
  if (buffer.length > maxBytes) {
    return {
      valid: false,
      errorCode: "FILE_TOO_LARGE",
      errorMessage: `MP4 video exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  if (hasDangerousHeader(buffer)) {
    return {
      valid: false,
      errorCode: "SUSPICIOUS_CONTENT",
      errorMessage: "Suspicious or executable payload rejected.",
    };
  }
  if (!isMp4(buffer)) {
    return {
      valid: false,
      errorCode: "INVALID_MAGIC_BYTES",
      errorMessage: "File does not contain a valid MP4 (ISO BMFF ftyp) header.",
    };
  }
  return { valid: true, detectedType: "video/mp4", extension: ".mp4" };
}

export function validateVttUpload(buffer: Buffer, maxBytes = MAX_VTT_BYTES): UploadValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, errorCode: "FILE_EMPTY", errorMessage: "Uploaded VTT subtitle file is empty." };
  }
  if (buffer.length > maxBytes) {
    return {
      valid: false,
      errorCode: "FILE_TOO_LARGE",
      errorMessage: "VTT subtitle file exceeds maximum size of 256 KB.",
    };
  }
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "").trim();
  if (/<script\b/i.test(text) || /<iframe\b/i.test(text)) {
    return {
      valid: false,
      errorCode: "SUSPICIOUS_CONTENT",
      errorMessage: "Disallowed script tags detected in subtitle file.",
    };
  }
  if (!text.startsWith("WEBVTT")) {
    return {
      valid: false,
      errorCode: "INVALID_VTT_FORMAT",
      errorMessage: "Subtitle file must start with a valid WEBVTT header.",
    };
  }
  // Must have at least one valid timestamp cue (00:00.000 --> 00:04.000)
  const cueRegex = /\d{2}:\d{2}(?::\d{2})?\.\d{3}\s+-->\s+\d{2}:\d{2}(?::\d{2})?\.\d{3}/;
  if (!cueRegex.test(text)) {
    return {
      valid: false,
      errorCode: "INVALID_VTT_FORMAT",
      errorMessage: "WebVTT file must contain at least one valid timestamp cue.",
    };
  }
  return { valid: true, detectedType: "text/vtt", extension: ".vtt" };
}

export function createSafeStorageFilename(prefix: string, extension: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || "file";
  const rand = crypto.randomBytes(12).toString("hex");
  return `${safePrefix}-${Date.now()}-${rand}${extension}`;
}
