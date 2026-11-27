import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getVideoProviderConfig } from "@/lib/config";
import { appendAuditLog, mutateSandboxDb, readSandboxDb } from "@/lib/db";
import { getSandboxUploadsDir } from "@/lib/db/sandbox-store";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAdminSessionFromRequest } from "@/lib/security/session";
import {
  createSafeStorageFilename,
  validateMp4Upload,
  validateVttUpload,
} from "@/lib/security/upload-validator";
import {
  ALLOWED_WORKFLOW_TRANSITIONS,
  PRESENTER_CHARACTER_SPEC,
  validatePresenterScriptAndConfig,
} from "@/lib/video/presenter-spec";
import type { PresenterVideo, VideoWorkflowStatus } from "@/lib/types";

const upsertScriptSchema = z.object({
  product_id: z.string().min(1),
  language: z.enum(["en-IN", "hi-IN", "kn-IN"]),
  duration_sec: z.number().int().min(15).max(25),
  script_hook_0_4s: z.string().min(8).max(400),
  script_intro_4_9s: z.string().min(8).max(400),
  script_features_9_19s: z.string().min(12).max(600),
  script_cta_19_25s: z.string().min(8).max(400),
  uses_3d_rotation: z.boolean().default(false),
  authorized_imagery_verified: z.boolean().default(false),
  target_status: z
    .enum(["draft_script", "in_review", "rendering", "uploaded", "approved", "published", "rejected"])
    .optional(),
});

export async function GET(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }
  const db = readSandboxDb();
  const providerCfg = getVideoProviderConfig();
  return NextResponse.json({
    videos: db.presenter_videos,
    characterSpec: PRESENTER_CHARACTER_SPEC,
    providerStatus: {
      provider: providerCfg.provider,
      externalRenderConfigured: providerCfg.externalRenderConfigured,
      characterRefId: providerCfg.characterRefId,
    },
  });
}

export async function POST(request: Request) {
  const admin = getAdminSessionFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const contentType = request.headers.get("content-type") || "";
  const ip = getClientIp(request);

  // Branch 1: Manual MP4 + VTT upload for an existing presenter video record
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const videoId = String(form.get("video_id") || "");
    const mp4File = form.get("mp4_file");
    const vttFile = form.get("vtt_file");

    if (!videoId || !mp4File || typeof mp4File === "string" || !vttFile || typeof vttFile === "string") {
      return NextResponse.json(
        { error: "video_id, mp4_file, and vtt_file are all required for manual presenter media upload." },
        { status: 400 }
      );
    }

    const mp4Buf = Buffer.from(await mp4File.arrayBuffer());
    const vttBuf = Buffer.from(await vttFile.arrayBuffer());

    const mp4Check = validateMp4Upload(mp4Buf);
    if (!mp4Check.valid) {
      return NextResponse.json(
        { error: mp4Check.errorMessage, errorCode: mp4Check.errorCode },
        { status: 400 }
      );
    }

    const vttCheck = validateVttUpload(vttBuf);
    if (!vttCheck.valid) {
      return NextResponse.json(
        { error: vttCheck.errorMessage, errorCode: vttCheck.errorCode },
        { status: 400 }
      );
    }

    const dir = getSandboxUploadsDir("presenter-media");
    const mp4Name = createSafeStorageFilename("presenter", ".mp4");
    const vttName = createSafeStorageFilename("presenter", ".vtt");

    const updated = mutateSandboxDb((db) => {
      const record = db.presenter_videos.find((v) => v.id === videoId);
      if (!record) return null;
      fs.writeFileSync(path.join(dir, mp4Name), mp4Buf);
      fs.writeFileSync(path.join(dir, vttName), vttBuf);
      record.mp4_storage_path = mp4Name;
      record.vtt_storage_path = vttName;
      record.status = "uploaded";
      record.updated_at = new Date().toISOString();
      appendAuditLog(db, {
        actor_id: admin.userId,
        actor_role: admin.role,
        action: "video.manual_upload",
        entity_type: "presenter_video",
        entity_id: record.id,
        ip_address: ip,
        metadata: { sku: record.sku, language: record.language, mp4Name, vttName },
      });
      return record;
    });

    if (!updated) {
      return NextResponse.json({ error: "Presenter video record not found." }, { status: 404 });
    }
    return NextResponse.json({ video: updated });
  }

  // Branch 2: JSON script draft/review/approve/publish workflow
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = upsertScriptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const db = readSandboxDb();
  const product = db.products.find((p) => p.id === input.product_id);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const validation = validatePresenterScriptAndConfig({
    product,
    durationSec: input.duration_sec,
    hook: input.script_hook_0_4s,
    intro: input.script_intro_4_9s,
    features: input.script_features_9_19s,
    cta: input.script_cta_19_25s,
    uses3dRotation: input.uses_3d_rotation,
    authorizedImageryVerified: input.authorized_imagery_verified,
  });

  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.errors.join(" "), errors: validation.errors },
      { status: 400 }
    );
  }

  const providerCfg = getVideoProviderConfig();

  const outcome = mutateSandboxDb((store) => {
    let existing = store.presenter_videos.find(
      (v) => v.product_id === product.id && v.language === input.language
    );
    const nowIso = new Date().toISOString();

    if (!existing) {
      existing = {
        id: crypto.randomUUID(),
        product_id: product.id,
        sku: product.sku,
        language: input.language,
        character_ref_id: providerCfg.characterRefId,
        status: "draft_script",
        duration_sec: input.duration_sec,
        aspect_ratio: "9:16",
        script_hook_0_4s: input.script_hook_0_4s.trim(),
        script_intro_4_9s: input.script_intro_4_9s.trim(),
        script_features_9_19s: input.script_features_9_19s.trim(),
        script_cta_19_25s: input.script_cta_19_25s.trim(),
        uses_3d_rotation: input.uses_3d_rotation,
        authorized_imagery_verified: input.authorized_imagery_verified,
        mp4_storage_path: null,
        vtt_storage_path: null,
        provider_name: providerCfg.provider,
        provider_job_id: null,
        reviewed_by: null,
        approved_by: null,
        published_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      store.presenter_videos.unshift(existing);
    } else {
      existing.duration_sec = input.duration_sec;
      existing.script_hook_0_4s = input.script_hook_0_4s.trim();
      existing.script_intro_4_9s = input.script_intro_4_9s.trim();
      existing.script_features_9_19s = input.script_features_9_19s.trim();
      existing.script_cta_19_25s = input.script_cta_19_25s.trim();
      existing.uses_3d_rotation = input.uses_3d_rotation;
      existing.authorized_imagery_verified = input.authorized_imagery_verified;
      existing.updated_at = nowIso;
    }

    if (input.target_status && input.target_status !== existing.status) {
      const allowed = ALLOWED_WORKFLOW_TRANSITIONS[existing.status] || [];
      if (!allowed.includes(input.target_status)) {
        return {
          ok: false as const,
          status: 400,
          error: `Invalid workflow transition from ${existing.status} to ${input.target_status}.`,
        };
      }

      if (input.target_status === "rendering" && !providerCfg.externalRenderConfigured) {
        return {
          ok: false as const,
          status: 503,
          error:
            "External video rendering provider is not configured. Use the manual MP4 + VTT upload workflow or configure VIDEO_PROVIDER_API_KEY.",
        };
      }

      if (
        (input.target_status === "approved" || input.target_status === "published") &&
        (!existing.mp4_storage_path || !existing.vtt_storage_path)
      ) {
        return {
          ok: false as const,
          status: 400,
          error: "Both a validated MP4 video and WebVTT subtitle file are required before approval or publishing.",
        };
      }

      if (input.target_status === "published" && admin.role !== "owner") {
        return {
          ok: false as const,
          status: 403,
          error: "Only the store owner role may publish presenter videos.",
        };
      }

      existing.status = input.target_status as VideoWorkflowStatus;
      if (input.target_status === "in_review") existing.reviewed_by = admin.userId;
      if (input.target_status === "approved") existing.approved_by = admin.userId;
      if (input.target_status === "published") existing.published_at = nowIso;
    }

    appendAuditLog(store, {
      actor_id: admin.userId,
      actor_role: admin.role,
      action: "video.workflow_update",
      entity_type: "presenter_video",
      entity_id: existing.id,
      ip_address: ip,
      metadata: {
        sku: existing.sku,
        language: existing.language,
        status: existing.status,
      },
    });

    return { ok: true as const, video: existing as PresenterVideo };
  });

  if (!outcome.ok) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ video: outcome.video });
}
