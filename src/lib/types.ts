export type SupportedLanguage = "en-IN" | "hi-IN" | "kn-IN";

export type AppRole = "customer" | "staff" | "owner";

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export type RepairStatus =
  | "requested"
  | "accepted"
  | "scheduled"
  | "diagnosis"
  | "estimate_approved"
  | "repairing"
  | "completed"
  | "cancelled";

export const REPAIR_STATUSES: readonly RepairStatus[] = [
  "requested",
  "accepted",
  "scheduled",
  "diagnosis",
  "estimate_approved",
  "repairing",
  "completed",
  "cancelled",
] as const;

export type ServiceLocationType = "shop" | "home";

// PCB removed per owner requirement
export type ApplianceCategory =
  | "TV"
  | "Washing Machine"
  | "Refrigerator"
  | "AC"
  | "Microwave"
  | "Other Appliance";

export const APPLIANCE_CATEGORIES: readonly ApplianceCategory[] = [
  "TV",
  "Washing Machine",
  "Refrigerator",
  "AC",
  "Microwave",
  "Other Appliance",
] as const;

export type VideoWorkflowStatus =
  | "draft_script"
  | "in_review"
  | "rendering"
  | "uploaded"
  | "approved"
  | "published"
  | "rejected";

export interface Product {
  id: string;
  sku: string;
  model_number: string;
  slug: string;
  name_en: string;
  name_hi: string;
  name_kn: string;
  description_en: string;
  description_hi: string;
  description_kn: string;
  brand: string;
  category: string;
  hsn_code: string;
  mrp_paise: number;
  price_paise: number;
  gst_rate_pct: number;
  stock_qty: number;
  warranty_months: number;
  warranty_summary_en: string;
  warranty_summary_hi: string;
  warranty_summary_kn: string;
  verified_specs: Record<string, string>;
  country_of_origin: string;
  net_quantity: string;
  primary_image_url: string | null;
  gallery_urls: string[];
  has_authorized_3d_or_imagery: boolean;
  owner_verified: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  marketing_consent: boolean;
  marketing_consent_at: string | null;
  deletion_requested_at: string | null;
  anonymized_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  sku: string;
  product_name: string;
  unit_mrp_paise: number;
  unit_price_paise: number;
  gst_rate_pct: number;
  quantity: number;
  line_total_paise: number;
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  auth_user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_address: ShippingAddress;
  currency: "INR";
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  tax_paise: number;
  total_paise: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_gateway: "razorpay";
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  is_sandbox: boolean;
  access_token_hash: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface WebhookEventRecord {
  id: string;
  provider: string;
  provider_event_id: string;
  event_type: string;
  order_id: string | null;
  signature_verified: boolean;
  payload_sha256: string;
  processing_status: "processed" | "duplicate_ignored" | "rejected_signature" | "unmatched_order";
  notes: string | null;
  received_at: string;
}

export interface RepairBooking {
  id: string;
  tracking_token_hash: string;
  tracking_code_hint: string;
  customer_id: string | null;
  auth_user_id: string | null;
  customer_name: string;
  customer_phone: string;
  service_type: ServiceLocationType;
  appliance_category: ApplianceCategory;
  brand: string;
  model_number: string;
  fault_description: string;
  fault_photo_path: string | null;
  photo_consent: boolean;
  service_address: string | null;
  preferred_slot: string | null;
  status: RepairStatus;
  estimate_parts_paise: number | null;
  estimate_labor_paise: number | null;
  estimate_gst_paise: number | null;
  estimate_total_paise: number | null;
  estimate_notes: string | null;
  owner_approved_estimate_at: string | null;
  customer_approved_estimate_at: string | null;
  technician_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface OtpChallenge {
  id: string;
  scope: "repair_track" | "order_view" | "customer_login";
  target_ref: string;
  phone_hash: string;
  code_hash: string;
  attempts: number;
  max_attempts: number;
  expires_at: string;
  verified_at: string | null;
  created_at: string;
}

export interface PresenterVideo {
  id: string;
  product_id: string;
  sku: string;
  language: SupportedLanguage;
  character_ref_id: string;
  status: VideoWorkflowStatus;
  duration_sec: number;
  aspect_ratio: "9:16";
  script_hook_0_4s: string;
  script_intro_4_9s: string;
  script_features_9_19s: string;
  script_cta_19_25s: string;
  uses_3d_rotation: boolean;
  authorized_imagery_verified: boolean;
  mp4_storage_path: string | null;
  vtt_storage_path: string | null;
  provider_name: string;
  provider_job_id: string | null;
  reviewed_by: string | null;
  approved_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: "owner" | "staff";
  password_hash: string;
  password_salt: string;
  mfa_enabled: boolean;
  totp_secret: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShopMedia {
  id: string;
  title_en: string;
  title_hi: string;
  title_kn: string;
  media_type: "photo" | "video";
  storage_path: string;
  is_owner_verified: boolean;
  uploaded_by: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  ip_address: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DataDeletionRequest {
  id: string;
  customer_phone: string;
  customer_email: string | null;
  reason: string | null;
  status: "pending" | "in_progress" | "completed" | "rejected";
  requested_at: string;
  completed_at: string | null;
  handled_by: string | null;
}
