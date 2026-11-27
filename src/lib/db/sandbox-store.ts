import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AdminUser,
  AuditLog,
  CustomerRecord,
  DataDeletionRequest,
  Order,
  OtpChallenge,
  PresenterVideo,
  Product,
  RepairBooking,
  ShopMedia,
  WebhookEventRecord,
} from "@/lib/types";
import { SANDBOX_SEED_PRODUCTS } from "@/lib/db/seed-data";

export interface SandboxDatabaseSnapshot {
  version: number;
  exported_at: string;
  products: Product[];
  customers: CustomerRecord[];
  orders: Order[];
  webhook_events: WebhookEventRecord[];
  repair_bookings: RepairBooking[];
  otp_challenges: OtpChallenge[];
  presenter_videos: PresenterVideo[];
  admin_users: AdminUser[];
  shop_media: ShopMedia[];
  audit_logs: AuditLog[];
  data_deletion_requests: DataDeletionRequest[];
}

function getDataDir(): string {
  const custom = process.env.SANDBOX_DATA_DIR;
  return custom
    ? path.resolve(process.cwd(), custom)
    : path.resolve(process.cwd(), ".sandbox-data");
}

function getStoreFilePath(): string {
  return path.join(getDataDir(), "store.json");
}

export function getSandboxUploadsDir(
  bucket: "fault-photos" | "presenter-media" | "shop-media" | "product-photos"
): string {
  const dir = path.join(getDataDir(), "uploads", bucket);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function createInitialSnapshot(): SandboxDatabaseSnapshot {
  return {
    version: 1,
    exported_at: new Date().toISOString(),
    products: structuredClone(SANDBOX_SEED_PRODUCTS),
    customers: [],
    orders: [],
    webhook_events: [],
    repair_bookings: [],
    otp_challenges: [],
    presenter_videos: [],
    // SECURITY: Zero default admin users or default passwords.
    admin_users: [],
    shop_media: [],
    audit_logs: [],
    data_deletion_requests: [],
  };
}

export function readSandboxDb(): SandboxDatabaseSnapshot {
  const filePath = getStoreFilePath();
  if (!fs.existsSync(filePath)) {
    const initial = createInitialSnapshot();
    writeSandboxDb(initial);
    return initial;
  }
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw) as SandboxDatabaseSnapshot;
}

export function writeSandboxDb(data: SandboxDatabaseSnapshot): void {
  const dir = getDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const filePath = getStoreFilePath();
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  data.exported_at = new Date().toISOString();
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

export function mutateSandboxDb<T>(mutator: (db: SandboxDatabaseSnapshot) => T): T {
  const db = readSandboxDb();
  const result = mutator(db);
  writeSandboxDb(db);
  return result;
}

export function resetSandboxDb(): void {
  const initial = createInitialSnapshot();
  writeSandboxDb(initial);
}

export function appendAuditLog(
  db: SandboxDatabaseSnapshot,
  entry: Omit<AuditLog, "id" | "created_at">
): AuditLog {
  const log: AuditLog = {
    id: crypto.randomUUID(),
    ...entry,
    created_at: new Date().toISOString(),
  };
  db.audit_logs.unshift(log);
  if (db.audit_logs.length > 5000) {
    db.audit_logs = db.audit_logs.slice(0, 5000);
  }
  return log;
}
