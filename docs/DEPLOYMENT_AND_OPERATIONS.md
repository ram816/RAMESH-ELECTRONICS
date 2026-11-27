# Deployment, Rollback, Backup & Operating Guide
## RAMESH ELECTRONICS AND HOME APPLIANCES

---

## 1. Phased Rollout Plan (Do Not Skip Phases)

| Phase | Environment | Gate Criteria |
|---|---|---|
| **Phase 1: Sandbox Verification** | `APP_MODE=sandbox`, `DATA_BACKEND=sandbox` | Automated unit, integration, and E2E suites pass; owner reviews EN/HI/KN copy, catalogue structure, repair workflow, and legal drafts. |
| **Phase 2: Staging with Live Services (Test Mode)** | `APP_MODE=production` on staging URL, Supabase staging project, Razorpay **Test Mode** (`rzp_test_*`), DLT/WhatsApp sandbox | Run all 3 schema/RLS/function migrations (`0001`–`0003`); test RLS isolation using anon key; verify real Razorpay test webhook delivery & signature check. |
| **Phase 3: Owner Verification & Legal Sign-Off** | Staging | Owner verifies `+91 9901041816`, Ramdurg 591123 address, GSTIN, actual SKU prices/MRP/stock, authentic showroom photos/videos, and obtains Indian legal counsel sign-off on `/legal`. |
| **Phase 4: Controlled Production Launch** | `APP_MODE=production`, Razorpay **Live Mode** (`rzp_live_*`), Supabase Pro with PITR/daily backups | Bootstrap Owner account via `ADMIN_BOOTSTRAP_TOKEN`, immediately remove `ADMIN_BOOTSTRAP_TOKEN`, enable TOTP MFA for owner, run ₹1 live smoke test order + refund reconciliation. |

---

## 2. Production Setup Instructions

### 2.1 PostgreSQL / Supabase Setup
1. Create a Supabase project in the **ap-south-1 (Mumbai)** region for Indian data locality and low latency.
2. Apply migrations in order via Supabase CLI (`supabase db push`) or SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_indexes_and_functions.sql`
   - *(Do **NOT** apply `0004_seed_sandbox_catalogue.sql` to production.)*
3. Create Storage buckets:
   - `fault-photos` (**Private** bucket; signed server URLs only)
   - `presenter-media` (**Public read**, Admin-only write for published MP4/VTT)
   - `shop-media` (**Public read**, Owner-verified write only)
4. Verify RLS: confirm anonymous client requests to `orders`, `repair_bookings`, `customers`, `otp_challenges`, `webhook_events`, and `audit_logs` return zero rows.

### 2.2 Environment Variables & Secrets
Generate cryptographically random secrets locally (never reuse sandbox values):
```bash
node -e "console.log('SESSION_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('OTP_HMAC_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('ADMIN_BOOTSTRAP_TOKEN=' + require('crypto').randomBytes(24).toString('hex'))"
```
Configure all variables from `.env.example` in your hosting platform (Vercel Project Settings → Environment Variables):
- Set `APP_MODE=production`, `NEXT_PUBLIC_APP_MODE=production`, `DATA_BACKEND=supabase`.
- Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
- In Razorpay Dashboard → Webhooks, register `https://<your-domain>/api/payments/razorpay/webhook` for events `payment.captured`, `order.paid`, and `payment.failed` using the exact same `RAZORPAY_WEBHOOK_SECRET`.
- Configure `OTP_PROVIDER` credentials (MSG91 DLT-approved template or Meta WhatsApp Cloud API).
- Optionally configure `GEMINI_API_KEY` and `AI_PROVIDER=gemini` (server-side only; never `NEXT_PUBLIC_`). Leave `AI_PROVIDER=disabled` if you want zero external AI costs with grounded catalog lookup.

### 2.3 Initial Owner Account & MFA
1. Deploy the application with `ADMIN_BOOTSTRAP_TOKEN` set.
2. Visit `/admin`, enter `ADMIN_BOOTSTRAP_TOKEN`, your owner email, and a strong unique password (>= 12 chars recommended).
3. Immediately **delete `ADMIN_BOOTSTRAP_TOKEN`** from your hosting environment variables and redeploy.
4. Go to **Admin → Backup & Export → TOTP Authenticator MFA**, scan/enter the secret into Google Authenticator or Authy, and verify the 6-digit code.

---

## 3. Rollback Procedure

1. **Application Rollback (Zero-Downtime):**
   - In Vercel Dashboard → Deployments, locate the last known healthy deployment and click **Promote to Production** (takes < 30 seconds).
   - Verify `/api/health` returns `"status": "ok"`.
2. **Database Rollback:**
   - Never run destructive `DROP TABLE` migrations in production. Use additive migrations.
   - If a data incident occurs, restore from Supabase Point-in-Time Recovery (PITR) or daily automated snapshot (Supabase Pro), or use **Admin → Backup & Export → Restore from JSON Backup Snapshot** for sandbox/local snapshots.
3. **Emergency Payment / Webhook Pause:**
   - If payment reconciliation anomalies appear, pause webhook delivery in Razorpay Dashboard, inspect `audit_logs` and `webhook_events`, reconcile affected order IDs manually, then re-enable webhooks (idempotency guarantees safe replay).

---

## 4. Backup & Restore Operations

### Automated Managed Backups (Production / Supabase)
- Enable **Supabase Daily Backups** (included in Pro) and test restore quarterly onto a staging project.
- Export weekly encrypted `pg_dump` archives offline for statutory Indian GST invoice retention (minimum 6–8 years per CGST Act Section 36):
  ```bash
  pg_dump "$SUPABASE_DB_URL" --format=custom --file="reha-prod-$(date +%F).dump"
  ```

### Admin Console Export & Restore
- **Full JSON Snapshot:** Owner logs into `/admin` → **Backup & Export** → **Download Full JSON Backup** (`GET /api/admin/backup?format=json`).
- **CSV Reports:** Download Products, Orders, Repairs, or Audit Logs as CSV for Tally/GST accounting reconciliation.
- **Restore:** Upload a verified JSON backup file in **Admin → Backup & Export**. The server validates schema version and records an immutable `admin.backup_restored` audit log entry.

---

## 5. Daily Store Operating Guide

### Order Fulfillment
1. Check **Admin → Orders** daily. Only pack/ship orders with `payment_status = paid` and `status = confirmed`.
2. Cross-check `gateway_payment_id` against the Razorpay settlement dashboard if needed.
3. Generate GST tax invoice including HSN code, CGST/SGST (or IGST), and `RAMESH ELECTRONICS AND HOME APPLIANCES` GSTIN.
4. Update order status: `confirmed` → `packed` → `shipped` → `delivered`.

### Appliance Repair Workflow
1. Review new requests in **Admin → Repairs** (`requested`).
2. Accept (`accepted`) and schedule (`scheduled`) technician inspection (in-shop or Ramdurg home visit).
3. After physical inspection (`diagnosis`), enter parts & labor costs and have the **Owner** click **Issue & Owner-Approve Estimate**.
4. Customer receives OTP-verified access to review and approve the estimate (`estimate_approved`).
5. Complete repair (`repairing` → `completed`) and collect payment with receipt.

### Video Presenter Publishing Workflow
1. Presenter Character Reference: Consistent fictional adult Indian female presenter in **royal blue sari (`#1256A4`) with yellow border (`#FFDC43`)** (`REHA-PRESENTER-ROYALBLUE-SARI-V1`).
2. In **Admin → Video Presenter**, generate a grounded 4-segment script (Hook `0–4s`, Intro `4–9s`, Verified Features `9–19s`, CTA `19–25s`) per approved SKU and language (`en-IN`, `hi-IN`, `kn-IN`).
3. Review script against verified specs (do not enable 3D rotation unless authorized imagery/3D model is verified; never imply unverified discounts).
4. Render via configured provider OR upload verified `.mp4` (vertical 9:16, 15–25s) and synchronized `.vtt` subtitles separately for each language.
5. Owner approves and publishes (`approved` → `published`). Unfinished SKUs/languages automatically fall back to the honest **Text & Voice Preview** without fake animations.

### Owner Pre-Launch Verification Checklist
- [ ] Verify store phone (`+91 9901041816`), WhatsApp number, and physical Ramdurg 591123 address.
- [ ] Enter verified GSTIN in `NEXT_PUBLIC_STORE_GSTIN` and set `NEXT_PUBLIC_LEGAL_ENTITY_VERIFIED=true`.
- [ ] Replace all sandbox sample products with owner-verified SKUs, real MRP, selling prices, HSN codes, stock counts, and licensed product images.
- [ ] Upload authentic, owner-verified showroom photos/videos.
- [ ] Complete Razorpay KYC & switch to live keys + live webhook secret.
- [ ] Configure DLT-approved SMS or WhatsApp OTP provider.
- [ ] Have qualified Indian legal counsel review `/legal` policies (DPDP Act 2023, Consumer Protection E-Commerce Rules 2020, Legal Metrology, GST).
- [ ] Delete `ADMIN_BOOTSTRAP_TOKEN` and enable Owner TOTP MFA.
