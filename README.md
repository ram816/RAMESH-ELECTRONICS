# RAMESH ELECTRONICS AND HOME APPLIANCES

Production-ready multilingual (**English `en-IN`**, **Hindi `hi-IN`**, **Kannada `kn-IN`**) commerce, appliance repair, grounded AI assistant, and authorized video presenter platform for **RAMESH ELECTRONICS AND HOME APPLIANCES** (Ramdurg, Karnataka 591123).

> **Important Pre-Launch Notice:** The application starts in **Sandbox Mode** (`APP_MODE=sandbox`). Do **not** deploy to live commercial traffic until the store owner verifies business contact details (`+91 9901041816`, `Ramdurg, Karnataka 591123`), GSTIN, product pricing/stock, authentic showroom photos/videos, Razorpay merchant KYC, Supabase PostgreSQL credentials, and obtains Indian legal counsel review of all draft policies.

---

## Key Capabilities

1. **Brand & Accessibility**
   - Preserves exact company name: **RAMESH ELECTRONICS AND HOME APPLIANCES**.
   - Brand palette with accessible contrast: Light Blue header (`#E1F4FF`), Royal Blue primary accent (`#1256A4`), Yellow accent (`#FFDC43` with `#0B1F3A` high-contrast ink).
   - Responsive mobile-first layout, skip-to-content link, keyboard navigation, ARIA labels & validation errors translated across English, Hindi, and Kannada, and `prefers-reduced-motion` support.
2. **Public Pages & Multilingual i18n**
   - Home, About, Contact (Call `+91 9901041816`, WhatsApp, Ramdurg map, verified showroom media gallery), and Legal & Compliance pages.
   - Zero fake reviews; zero stock photos pretending to be the real showroom.
3. **Commerce & Verified Indian Payment Webhooks**
   - Catalogue search, category/brand/in-stock filters, actual SKUs & model numbers, verified specifications, MRP/selling price/discount %, HSN codes, Legal Metrology disclosures, and GST breakdown (CGST+SGST for Karnataka / IGST inter-state).
   - Server-side total calculation (never trusts client totals), Razorpay order creation, **server-side HMAC-SHA256 webhook verification**, strict **idempotency** (`webhook_events`), atomic stock reconciliation, and **zero card data or UPI PIN storage**.
   - Clearly labeled **Demo / Sandbox Payment Simulator** in sandbox mode; fails closed (`503`) in production if live credentials are missing.
   - Strict **Order Authorization** (requires Admin session or valid signed order access token).
4. **Appliance Repair & Private Tracking**
   - Supports TV, Washing Machine, Refrigerator, AC, Microwave, PCB, and Other Appliances (In-Shop or Home Visit).
   - Optional fault photo upload requiring **explicit customer consent** and server-side **magic-byte validation** (JPEG/PNG/WebP only; blocks spoofed executables/SVG/HTML).
   - Cryptographically random tracking token + **mobile OTP verification** preventing public access to private customer records, fault photos, and estimates.
   - Exact 8-stage workflow: `requested` → `accepted` → `scheduled` → `diagnosis` → `estimate_approved` → `repairing` → `completed` → `cancelled`, with owner-verified estimate & customer approval.
5. **Grounded AI Assistant & Voice Fallback (`en-IN`, `hi-IN`, `kn-IN`)**
   - Server-side adapter only (**zero AI API keys in the browser**).
   - Hard-coded server-side **hazardous electrical repair safety refusal** (blocks DIY advice for capacitors, magnetrons, live PCBs, mains wiring, AC gas/compressors).
   - Grounded strictly in approved/published store records; explicitly discloses when external generative AI provider is disabled.
   - Explicit **Voice Privacy & Permission Notice**, browser Web Speech API fallback, graceful microphone-denied handling, and one-click Human Handoff (Call / WhatsApp / Book Repair).
6. **Authorized Video Presenter Workflow & Player**
   - Consistent fictional adult Indian female presenter wearing a **royal blue sari (`#1256A4`) with yellow border (`#FFDC43`)**, consistent authorized character ref ID.
   - 15–25s vertical `9:16` clips per SKU and language (`0–4s` Hook, `4–9s` Introduction, `9–19s` Verified Features, `19–25s` CTA), separate validated `.mp4` and `.vtt` files per language.
   - Enforces verified-imagery rule before enabling 3D product rotation and rejects unverified discount claims.
   - Admin workflow: `draft_script` → `in_review` → `rendering` / `uploaded` (manual MP4+VTT upload) → `approved` → `published`.
   - Compact bottom-right player with mobile safe-area inset, muted autoplay only when supported and allowed by reduced motion, data saver, frequency cap, and session dismissal; stops immediately on product/language change; **never pretends CSS animation is a generated video** (offers honest **Text & Voice Preview** fallback).
7. **Secure Admin Operations Console**
   - **No default admin password.** Initial Owner creation requires one-time `ADMIN_BOOTSTRAP_TOKEN` + strong password (`scrypt` + per-user random salt).
   - RFC 6238 **TOTP Authenticator MFA**, server-side RBAC (`owner` vs `staff`), PostgreSQL Row-Level Security (RLS) migrations, rate limiting, immutable audit logs, JSON backup & restore, and CSV exports.

---

## Tech Stack & Free-Tier Quotas / Cost Disclosures

| Service | Role | Free Tier Quota | Typical Paid Cost Beyond Free Tier |
|---|---|---|---|
| **Next.js 15 (TypeScript)** on **Vercel** | Full-stack web app & API routes | Hobby: Free (100 GB bandwidth/mo, non-commercial limits) | Pro: ~\$20/user/mo (recommended for commercial store) |
| **Supabase (PostgreSQL + Auth + Storage)** | Managed Postgres, RLS, Auth, Private/Public Buckets | Free: 500 MB DB, 1 GB Storage, 50,000 MAU (pauses after 7 days inactivity) | Pro: \$25/mo (8 GB DB, 100 GB Storage, daily backups, no auto-pause) |
| **Razorpay (India)** | UPI, Cards, NetBanking & Signed Webhooks | ₹0 setup fee; Test Mode free | ~2% + 18% GST per domestic transaction (standard rates; verify merchant quote) |
| **SMS / WhatsApp OTP (MSG91 / Meta Cloud API)** | Customer repair tracking OTP delivery | Meta WhatsApp: 1,000 free service conversations/mo | ₹0.15–₹0.80 per DLT SMS or authentication template |
| **Gemini API / OpenAI (Optional)** | Server-side grounded AI responses | Gemini Free Tier: rate-limited RPM/RPD; **leave disabled (`AI_PROVIDER=disabled`) for ₹0 grounded catalog lookup** | Pay-as-you-go per 1M tokens (~₹10–₹50/mo for small store traffic) |
| **Video Rendering Provider (Optional)** | Generating presenter MP4 clips | **₹0 using Manual MP4 + VTT upload workflow** | Third-party avatar/video APIs typically \$0.50–\$3.00 per rendered clip |

---

## Quick Start (Sandbox Mode)

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Start local development server (Sandbox Mode)
npm run dev
```

Open `http://localhost:3000`. To initialize the first Admin Owner account in Sandbox Mode, visit `http://localhost:3000/admin` and enter the `ADMIN_BOOTSTRAP_TOKEN` set in `.env.local`.

---

## Project Structure

```text
├── .env.example                           # All environment variables (zero secrets)
├── supabase/migrations/
│   ├── 0001_initial_schema.sql            # Core tables, enums, constraints
│   ├── 0002_rls_policies.sql              # Strict PostgreSQL Row-Level Security
│   ├── 0003_indexes_and_functions.sql     # Indexes, triggers, atomic stock decrement
│   └── 0004_seed_sandbox_catalogue.sql    # Optional sandbox seed (replace before prod)
├── src/
│   ├── app/                               # Next.js App Router pages & server API routes
│   │   ├── api/                           # Health, products, orders, webhooks, repairs, OTP, AI, admin
│   │   ├── catalogue/                     # Searchable catalogue & SKU detail + presenter player
│   │   ├── cart/                          # Cart, GST/shipping checkout & sandbox webhook simulator
│   │   ├── orders/[id]/                   # Authorized order receipt
│   │   ├── repairs/                       # Repair booking & OTP-protected private tracking
│   │   ├── admin/                         # Owner bootstrap, MFA, CRUD, video studio, audit, backup
│   │   ├── about/ & contact/ & legal/     # Public & Indian compliance/DPDP pages
│   ├── components/                        # Header, Footer, BrandLogo, AppContext, AI Widget, Video Player
│   └── lib/                               # Config, security/crypto/TOTP, rate-limit, uploads, pricing, i18n, DB
├── tests/
│   ├── unit/                              # Vitest unit suites
│   ├── integration/                       # Vitest API workflow & security integration suite
│   └── e2e/                               # Playwright Chrome browser E2E suite
└── docs/
    ├── DEPLOYMENT_AND_OPERATIONS.md       # Setup, phased rollout, deployment, rollback, backup & ops guide
    └── TEST_REPORT.md                     # Executed tests vs pending production/owner checks
```

---

## Running Automated Tests

```bash
# TypeScript strict check
npm run typecheck

# Unit & Integration tests (Vitest)
npm run test:unit

# Production build + Browser E2E tests (Playwright)
npm run build
npm run test:e2e
```

See [docs/DEPLOYMENT_AND_OPERATIONS.md](docs/DEPLOYMENT_AND_OPERATIONS.md) for deployment, rollback, backup/restore, and the Owner Pre-Launch Checklist, and [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for the verified test report.
