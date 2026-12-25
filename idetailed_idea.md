# AliBangla (Working Title) — Master Engineering & Product Specification

> **For the AI Coding Agent:** Read this entire document before writing code. This project uses a **server-agnostic, separated `frontend/` + `backend/` architecture** with **zero vendor lock-in** (no Supabase/Firebase dependencies). The frontend runs on **Vercel** (Next.js) and the backend runs on **Node.js + Express + MySQL/MariaDB** so it can run locally on a Windows PC (exposed via a stable Cloudflare Tunnel during early testing) and later deploy to **cPanel**, a VPS, or any cloud host. Do not invent mock data for production views—wire all pages directly to the backend REST API. The SQL in Section 5 is the **source of truth** for the database.

---

## 1. Project Overview & Core Value Proposition

**What we are building:** A verified Bangladesh-to-USA B2B wholesale and sourcing marketplace connecting US-based small-to-mid-sized brands (Amazon FBA, Shopify DTC, Etsy, local boutiques) directly with verified Bangladeshi manufacturers, artisan workshops, and wholesalers.

**Core Differentiators:**
1. **3-Tier Seller Verification:** Solves the "unverified middleman" problem using NID + phone/WhatsApp confirmation, Bangladesh Trade License / BIN / ERC document review, and raw **60-second factory/workshop walkthrough videos** verified with a unique on-camera code.
2. **US-Buyer-Friendly Catalog:** Structured USD volume pricing tiers with explicit Incoterms (`EXW`, `FOB`, `CNF`, `DDP`), transparent Minimum Order Quantities (MOQ: 50–500 units), production lead times, sample availability, and compliance/certification tags.
3. **Modern US SaaS Aesthetic:** Clean, high-trust visual design inspired by **Faire** (product cards & whitespace), **Maker's Row** (verified factory profiles & RFQ flow), and **Ankorstore** (curated supplier discovery).

---

## 2. Tech Stack & Portable Hosting Architecture

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Frontend (`frontend/`)** | Next.js 16+ (App Router) + TypeScript | Deployed on **Vercel**. Strict mode; async `params`/`searchParams`. Route protection lives in `src/proxy.ts` (Next.js 16 renamed `middleware.ts` → `proxy.ts`; if pinned to Next.js 15, name it `middleware.ts` instead). |
| **Styling & UI** | Tailwind CSS + `shadcn/ui` + Lucide Icons | Use `shadcn/ui` primitives for all forms, modals, tables, badges, and drawers. |
| **Backend (`backend/`)** | Node.js **22 LTS** (24 LTS also fine) + Express + TypeScript | Node 20 reached end-of-life in April 2026—do not target it. Runs on **Windows PC** now and deploys to **cPanel "Setup Node.js App"** or any VPS later. |
| **Database** | MySQL 8.0.16+ / MariaDB 10.6+ | Works locally (XAMPP / MySQL Community) and on most cPanel hosts (confirm the version before buying hosting). All timestamps stored in **UTC**. |
| **ORM & Migrations** | Drizzle ORM + `mysql2` (+ `drizzle-kit` for local dev only) | Pure JS/TS, no native binaries—friendly to shared hosting. Production migrations run via drizzle-orm's programmatic `migrate()` (`dist/db/migrate.js`), because `drizzle-kit` is a dev dependency and won't exist on the server. |
| **Authentication** | Custom JWT (15-min access + DB-backed rotating refresh tokens) + `bcryptjs` + `jose` | Backend issues tokens; Next.js stores them in `HttpOnly; Secure; SameSite=Lax` cookies on the Vercel domain and forwards `Authorization: Bearer` server-side. `jose` is used for JWT signing/verification on both sides (works in every Next.js runtime). Includes **email verification** and **password reset** flows. |
| **Uploads** | Direct browser → backend upload using short-lived **upload tickets** + `multer` | Vercel rejects request bodies over **4.5 MB**, so files must never pass through Next.js. See Section 6F. |
| **Media Storage (MVP)** | Local Disk (`uploads/public` & `uploads/private`) | Behind a `storage.ts` adapter. Works on Windows PC & cPanel with zero cloud accounts; swappable to Cloudflare R2 / S3 in Phase 2. |
| **Email Notifications** | Nodemailer (Standard SMTP) | Works with cPanel email SMTP, Brevo/Resend/Gmail (app password) SMTP, or console logging in local dev. |
| **Search (MVP)** | MySQL/MariaDB `FULLTEXT` Index (`MATCH ... AGAINST` in boolean mode) | `LIKE` fallback for queries shorter than 3 characters. Upgradeable to Meilisearch/Typesense in Phase 2. |
| **Messaging (MVP)** | REST + adaptive short-polling with a monotonic `seq` cursor | 4s interval while the chat is open and active, backing off to 15s when idle, paused when the tab is hidden. Reliable on shared cPanel hosts where WebSockets often drop. |
| **Validation** | Zod + React Hook Form | Strict request/form validation on both `frontend/` and `backend/`. |

> [!IMPORTANT]
> **Hosting reality checks before going live:**
> - **Vercel Hobby (free) plan does not allow commercial use.** Develop on Hobby; switch to **Vercel Pro** (≈ $20/month) before the marketplace earns revenue.
> - **Not every cPanel host supports Node.js.** Before buying hosting, confirm: "Setup Node.js App" (CloudLinux Node.js Selector) with **Node 22+**, **MySQL 8 / MariaDB 10.6+**, SSH or Terminal access, Cron Jobs, and an upload/request-body limit of **at least 100 MB**.
> - **Cloudflare's free plan caps proxied request bodies at 100 MB**, which is why the video limit is 90 MB.

### Environment Variables

#### `backend/.env`
```env
NODE_ENV=development
PORT=4000
TRUST_PROXY_HOPS=1                      # 0 localhost; 1 Cloudflare Tunnel or DNS-only cPanel; 2 Cloudflare-proxied cPanel

# Public URLs
PUBLIC_BACKEND_URL=http://localhost:4000           # e.g. https://api.yourdomain.com
FRONTEND_URL=http://localhost:3000                 # Used in email links (verify email, reset password)
UPLOAD_CORS_ORIGINS=http://localhost:3000,https://your-app.vercel.app   # Only the direct-upload endpoint needs CORS

# MySQL / MariaDB (XAMPP local or cPanel DB)
DATABASE_URL=mysql://root:@127.0.0.1:3306/alibangla

# Secrets (generate long random 64-char hex strings; never commit)
JWT_ACCESS_SECRET=                      # Must match frontend JWT_ACCESS_SECRET
JWT_REFRESH_SECRET=
FILE_SIGNING_SECRET=                    # HMAC for private file URLs & upload tickets
BFF_SHARED_SECRET=                      # Must match frontend; proves a request came from the Next.js server

# Initial admin (used only by `npm run db:seed`)
ADMIN_EMAIL=
ADMIN_PASSWORD=

# Uploads
UPLOAD_DIR=./uploads                    # On cPanel use an absolute path outside public_html, e.g. /home/username/alibangla_uploads
MAX_IMAGE_MB=5
MAX_DOC_MB=10
MAX_VIDEO_MB=90

# Standard SMTP (leave SMTP_HOST blank in dev to log emails to console)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="AliBangla <notifications@yourdomain.com>"
```

#### `frontend/.env.local`
```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Backend URLs (use the SAME stable domain for PC tunnel and cPanel, e.g. https://api.yourdomain.com)
API_URL=http://localhost:4000                      # Server-only: used by Server Components, Server Actions & BFF route
NEXT_PUBLIC_API_URL=http://localhost:4000          # Browser: used ONLY for direct file uploads
NEXT_PUBLIC_MEDIA_URL=http://localhost:4000/media  # Browser: public images & videos (also feeds next.config images.remotePatterns)

# Server-only secrets (NEVER prefix with NEXT_PUBLIC_)
JWT_ACCESS_SECRET=                      # Same value as backend; lets proxy.ts verify the access token with `jose`
BFF_SHARED_SECRET=                      # Same value as backend
```

> [!NOTE]
> `NEXT_PUBLIC_*` values are baked in at **build time**. Changing them requires a Vercel redeploy—another reason to use one stable API domain (`api.yourdomain.com`) from day one.

---

## 3. UI/UX Design System & Rules

*(If the user provides UI reference screenshots alongside this file, match their visual spacing, card layout, and typography while keeping these functional tokens.)*

- **Color Palette:**
  - Background: `#FFFFFF` (Pure White)
  - Secondary Surface / Cards: `#F8FAFC` (`slate-50`)
  - Borders: `#E2E8F0` (`slate-200`)
  - Primary Text: `#0F172A` (`slate-900`)
  - Secondary Text: `#475569` (`slate-600`)
  - Primary Accent / Trust Badges / CTAs: `#047857` (`emerald-700`, hover `emerald-800`)
  - Warning / Pending: `#D97706` (`amber-600`)
  - Destructive / Rejected: `#DC2626` (`red-600`)
- **Typography:** `Inter` via `next/font/google`. Always apply `tabular-nums` to USD prices, MOQs, and lead times.
- **Verification Badges (Must appear on Product Cards, PDPs & Seller Profiles):**
  - `Level 1`: Gray/Slate badge — *"Registered Supplier"*
  - `Level 2`: Blue badge — *"Document Verified"*
  - `Level 3`: Emerald badge with shield icon — *"Video Verified Factory"*
- **Dashboards:** Follow progressive disclosure—show 3–4 top KPI cards first (Active Products, Pending RFQs, Unread Messages, Avg. Response Time), then clean tabbed tables below.

---

## 4. Project Folder Structure (Separated Frontend & Backend)

```text
aliBangla/
├── frontend/                           # Deployed to Vercel (Next.js 16+ App Router; set Vercel Root Directory = frontend)
│   ├── package.json
│   ├── next.config.ts                  # images.remotePatterns from NEXT_PUBLIC_MEDIA_URL + dangerouslyAllowLocalIP in dev
│   └── src/
│       ├── proxy.ts                    # Protects /dashboard/*, /admin/* & /rfq/new (jose verify; safe relative ?next= only)
│       ├── app/
│       │   ├── (public)/
│       │   │   ├── page.tsx            # Homepage (Hero, Verified Categories, Featured Suppliers)
│       │   │   ├── products/
│       │   │   │   ├── page.tsx        # Catalog with left filter sidebar & FULLTEXT search
│       │   │   │   └── [slug]/page.tsx # Product Detail Page (PDP) + Direct RFQ trigger
│       │   │   ├── suppliers/
│       │   │   │   ├── page.tsx        # Verified Company & Factory Directory (search by product, class, hub, certs)
│       │   │   │   └── [slug]/page.tsx # Public Seller Storefront + Approved 60s Verification Video
│       │   │   └── rfq/new/page.tsx    # Open Sourcing Brief form (for buyers)
│       │   ├── (auth)/
│       │   │   ├── login/page.tsx
│       │   │   ├── signup/page.tsx     # Role Selection (Buyer vs. Seller) + Buyer business profile fields
│       │   │   ├── verify-email/page.tsx      # Consumes ?token=, offers "resend verification email"
│       │   │   ├── forgot-password/page.tsx
│       │   │   └── reset-password/page.tsx    # Consumes ?token=
│       │   ├── dashboard/
│       │   │   ├── buyer/
│       │   │   │   ├── layout.tsx      # Enforces role === 'buyer' strictly (server-side check via /auth/me)
│       │   │   │   ├── page.tsx        # Buyer overview & Saved Products
│       │   │   │   ├── rfqs/page.tsx   # Buyer's posted RFQs (Direct & Open) & received quotes
│       │   │   │   └── messages/page.tsx
│       │   │   └── seller/
│       │   │       ├── layout.tsx      # Enforces role === 'seller' strictly; routes to onboarding if seller_profile is null
│       │   │       ├── page.tsx        # Seller KPIs & Verification Status Banner
│       │   │       ├── onboarding/page.tsx
│       │   │       ├── products/
│       │   │       │   ├── page.tsx    # Manage listings (draft, active, archived, suspended)
│       │   │       │   ├── new/page.tsx
│       │   │       │   └── [id]/edit/page.tsx
│       │   │       ├── rfqs/page.tsx   # Incoming Direct & Open RFQs + Quote Submission
│       │   │       └── messages/page.tsx
│       │   ├── admin/
│       │   │   ├── layout.tsx          # Enforces role === 'admin'
│       │   │   ├── page.tsx            # Platform overview & metrics
│       │   │   ├── verifications/page.tsx
│       │   │   └── products/page.tsx   # Listing moderation
│       │   └── api/
│       │       ├── auth/               # login, signup, refresh, logout, me — set/clear HttpOnly cookies
│       │       └── bff/[...path]/route.ts # REQUIRED authenticated proxy (auto-refreshes & retries once on 401)
│       ├── components/
│       │   ├── ui/                     # shadcn/ui components
│       │   ├── layout/                 # Navbar, Footer, DashboardSidebar
│       │   ├── products/               # ProductCard, FilterSidebar, PriceTierTable, SaveProductButton
│       │   ├── sellers/                # VerificationBadge, WalkthroughVideoPlayer, CertificationBadges
│       │   ├── rfq/                    # DirectRfqModal, QuoteForm
│       │   ├── uploads/                # FileUploader (ticket-based direct upload with progress bar)
│       │   └── messaging/              # PollingChatWindow
│       └── lib/
│           ├── api.ts                  # Server-side typed fetch (adds Bearer, X-BFF-Secret, X-Client-IP)
│           ├── session.ts              # Cookie helpers + jose access-token verification
│           ├── upload.ts               # Browser: request ticket via BFF -> POST file directly to backend
│           ├── media.ts                # Builds public media URLs from NEXT_PUBLIC_MEDIA_URL + relative path
│           ├── constants.ts            # Shared UI labels (price bases, certifications, buyer types)
│           └── validators/             # Client-side Zod form schemas
│
└── backend/                            # Runs on PC now -> cPanel "Setup Node.js App" / VPS later
    ├── package.json                    # "type": "module"; scripts: dev, build, start, db:generate, db:migrate, db:seed, cleanup:uploads
    ├── passenger.cjs                   # 1-line cPanel Passenger CJS shim: import('./dist/server.js')
    ├── tsconfig.json
    ├── drizzle.config.ts
    ├── uploads/                        # Local disk storage (gitignored; outside public_html on cPanel)
    │   ├── public/                     # Served at /media: products/{sellerId}/*, videos/{sellerId}/*, rfq/{buyerId}/*
    │   └── private/                    # NEVER static-served: docs/{sellerId}/*, pending-videos/{sellerId}/*
    ├── drizzle/
    │   └── migrations/                 # Version-controlled SQL migrations (FULLTEXT & CHECKs via custom migrations)
    └── src/
        ├── server.ts                   # Entry point (listens on process.env.PORT; cPanel Passenger compatible)
        ├── app.ts                      # Express app (trust proxy, helmet, rate-limit, /media static, routes, errors)
        ├── config/
        │   └── env.ts                  # Zod-validated environment config
        ├── db/
        │   ├── index.ts                # mysql2 pool (timezone 'Z', session time_zone '+00:00') + Drizzle instance
        │   ├── schema.ts               # Drizzle MySQL schema mirroring Section 5 (JSON columns use a parse-safe custom type)
        │   ├── migrate.ts              # Programmatic migrator (drizzle-orm/mysql2/migrator) -> dist/db/migrate.js
        │   └── seed.ts                 # Seeds categories + initial admin from ADMIN_EMAIL/ADMIN_PASSWORD
        ├── middleware/
        │   ├── auth.ts                 # verifyJwt + requireRole('buyer' | 'seller' | 'admin') + requireVerifiedEmail
        │   ├── bff.ts                  # Validates X-BFF-Secret; exposes trusted client IP from X-Client-IP
        │   ├── rateLimit.ts            # express-rate-limit with keyGenerator using trusted client IP
        │   ├── upload.ts               # multer (size limits from env, MIME + extension allowlist)
        │   ├── validate.ts             # Zod request body/query/params validator
        │   └── errorHandler.ts         # Centralized JSON error formatting
        ├── routes/                     # Thin Express routers (delegate to services)
        │   ├── auth.routes.ts
        │   ├── products.routes.ts
        │   ├── sellers.routes.ts
        │   ├── verifications.routes.ts
        │   ├── rfqs.routes.ts
        │   ├── messages.routes.ts
        │   ├── admin.routes.ts
        │   ├── uploads.routes.ts       # POST /api/uploads/tickets (via BFF) & POST /api/uploads (direct, ticket-auth, CORS)
        │   └── files.routes.ts         # HMAC-signed private document/video streaming
        ├── services/                   # All business logic, authorization & DB queries
        │   ├── auth.service.ts         # signup, login, refresh rotation, logout, email verify, password reset
        │   ├── uploads.service.ts      # tickets, file records, ownership checks, orphan cleanup
        │   ├── products.service.ts
        │   ├── sellers.service.ts
        │   ├── verifications.service.ts
        │   ├── rfqs.service.ts
        │   └── messages.service.ts
        ├── serializers/                # Public DTOs (e.g., toPublicSeller strips phone/WhatsApp/address/code)
        ├── validators/                 # Zod schemas for every API endpoint
        ├── scripts/
        │   └── cleanup-orphan-uploads.ts # Deletes unattached uploads older than 24h (cron job)
        └── lib/
            ├── storage.ts              # Pluggable storage adapter (Local Disk now -> R2/S3 in Phase 2)
            ├── mailer.ts               # Nodemailer SMTP wrapper (console fallback in dev)
            ├── tokens.ts               # JWT (jose), refresh/email/reset token hashing, upload tickets, HMAC file URLs
            └── ids.ts                  # crypto.randomUUID() + verification code generator
```

---

## 5. Complete MySQL / MariaDB Database Schema

Compatible with **MySQL 8.0.16+** and **MariaDB 10.6+**. Store as SQL migrations under `backend/drizzle/migrations/` and mirror in `backend/src/db/schema.ts`.

**Schema conventions (MUST follow):**
- **IDs:** All `CHAR(36)` IDs are generated in the app with `crypto.randomUUID()`.
- **UTC:** The `mysql2` pool uses `timezone: 'Z'` and runs `SET time_zone = '+00:00'` on each new connection so `CURRENT_TIMESTAMP` values are UTC.
- **JSON columns:** Services always insert an explicit value (`[]` when empty). On MariaDB, `JSON` is an alias for `LONGTEXT`, so `mysql2` returns strings—use a Drizzle custom JSON type that parses strings safely.
- **Drizzle gaps:** If `drizzle-kit generate` can't emit a construct (e.g., `FULLTEXT` indexes, `CHECK` constraints), add it with a custom migration (`drizzle-kit generate --custom`). The SQL below is the source of truth.
- **MySQL rule:** A column used in a `CHECK` constraint cannot also be used in a foreign-key `ON DELETE/ON UPDATE` action, and the base column of a STORED generated column cannot use `CASCADE`/`SET NULL`. The schema below avoids both.

```sql
-- 0. Structured Categories Lookup Table
CREATE TABLE categories (
  slug VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  display_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO categories (slug, name, display_order) VALUES
  ('leather-goods', 'Leather Goods', 1),
  ('jute-eco', 'Jute & Eco-Friendly', 2),
  ('handicrafts', 'Handicrafts & Home Decor', 3),
  ('ceramics', 'Ceramics & Tableware', 4),
  ('knitwear-apparel', 'Knitwear & Apparel', 5);

-- 1. Users (Self-Contained Auth)
CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,         -- Always stored lowercased & trimmed
  password_hash VARCHAR(255) NOT NULL,
  email_verified TINYINT(1) NOT NULL DEFAULT 0,
  role ENUM('buyer', 'seller', 'admin') NOT NULL DEFAULT 'buyer',
  full_name VARCHAR(160) NOT NULL,
  company_name VARCHAR(160) NULL,
  business_type ENUM('amazon_fba', 'shopify_dtc', 'etsy_artisan', 'boutique_retail', 'wholesaler', 'other') NULL,
  store_url VARCHAR(500) NULL,
  country CHAR(2) NOT NULL DEFAULT 'US',
  avatar_path VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1b. Refresh Tokens (SHA-256 hashed; rotated on every refresh)
CREATE TABLE refresh_tokens (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME(3) NOT NULL,
  revoked_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_refresh_tokens_user (user_id),
  CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1c. One-Time Auth Tokens (Email Verification & Password Reset; SHA-256 hashed)
CREATE TABLE auth_tokens (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  purpose ENUM('email_verify', 'password_reset') NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME(3) NOT NULL,            -- 24h for email_verify, 1h for password_reset
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_auth_tokens_user_purpose (user_id, purpose),
  CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1d. Uploaded Files Registry (ownership checks, single-use tickets & orphan cleanup)
CREATE TABLE uploaded_files (
  id CHAR(36) PRIMARY KEY,
  owner_user_id CHAR(36) NOT NULL,
  purpose ENUM('product_image', 'verification_doc', 'walkthrough_video', 'rfq_reference', 'message_attachment', 'avatar') NOT NULL,
  visibility ENUM('public', 'private') NOT NULL,
  storage_path VARCHAR(500) NOT NULL UNIQUE,  -- Relative to uploads/public or uploads/private
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  ticket_jti CHAR(36) NULL UNIQUE,            -- Makes each upload ticket single-use
  attached_at DATETIME(3) NULL,               -- Set when referenced by a product/doc/RFQ/message; NULL = orphan candidate
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_uploads_owner (owner_user_id, purpose),
  INDEX idx_uploads_orphans (attached_at, created_at),
  CONSTRAINT fk_uploads_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Seller Storefront Profiles
CREATE TABLE seller_profiles (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  business_name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  supplier_type ENUM('direct_factory', 'artisan_workshop', 'buying_house', 'wholesale_exporter') NOT NULL DEFAULT 'direct_factory',
  city VARCHAR(100) NOT NULL,                 -- e.g., Dhaka, Chattogram, Narayanganj, Savar
  factory_address TEXT NULL,                  -- PRIVATE: never returned by public endpoints
  bio TEXT NULL,
  phone_number VARCHAR(32) NULL,              -- Shown publicly if show_contact_publicly = 1
  whatsapp_number VARCHAR(32) NULL,           -- Direct wa.me chat button if show_contact_publicly = 1
  show_contact_publicly TINYINT(1) NOT NULL DEFAULT 1,
  phone_verified TINYINT(1) NOT NULL DEFAULT 0,
  year_established SMALLINT UNSIGNED NULL,
  employee_count_range ENUM('1-10', '11-50', '51-200', '200+') NULL,
  monthly_capacity VARCHAR(120) NULL,         -- e.g., "15,000 pcs/month"
  export_port VARCHAR(120) NULL,              -- e.g., "Chattogram Sea / HSIA Dhaka Air"
  erc_verified TINYINT(1) NOT NULL DEFAULT 0, -- Export Registration Certificate verified
  oem_capabilities JSON NOT NULL,             -- e.g. ["Custom Logo","Private Packaging","Tech Pack"]
  export_experience TINYINT(1) NOT NULL DEFAULT 0,
  certifications JSON NOT NULL,               -- JSON array e.g. ["OEKO-TEX","BSCI","SEDEX","LWG"]
  verification_code VARCHAR(16) NOT NULL,     -- e.g. "AB-7K4Q2M"; generated by lib/ids.ts, shown on paper in the 60s video
  verification_level TINYINT UNSIGNED NOT NULL DEFAULT 0, -- 0..3
  walkthrough_video_path VARCHAR(500) NULL,   -- Path inside uploads/public; set ONLY while Level 3
  avg_response_minutes INT UNSIGNED NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_seller_verification_code (verification_code),
  INDEX idx_seller_published_level (is_published, verification_level),
  CONSTRAINT chk_verification_level CHECK (verification_level BETWEEN 0 AND 3),
  CONSTRAINT fk_seller_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Private Seller Verification Documents (ADMIN & OWNER ONLY)
CREATE TABLE verification_docs (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  doc_type ENUM('nid', 'trade_license', 'bin_tin', 'erc', 'walkthrough_video') NOT NULL,
  storage_path VARCHAR(500) NOT NULL,         -- Relative path inside uploads/private (never public)
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reviewer_notes TEXT NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_vdocs_seller_status (seller_id, status),
  INDEX idx_vdocs_status_created (status, created_at),
  CONSTRAINT fk_vdocs_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_vdocs_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Products Catalog
CREATE TABLE products (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(280) NOT NULL UNIQUE,          -- slugify(title) + short random suffix on collision
  category_slug VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  materials VARCHAR(500) NOT NULL,
  moq INT UNSIGNED NOT NULL,                  -- Must equal the first price tier's min_qty
  min_price_usd DECIMAL(10,2) NULL,           -- Synced by products.service.ts in the same transaction as tiers
  max_price_usd DECIMAL(10,2) NULL,
  price_basis ENUM('EXW', 'FOB', 'CNF', 'DDP') NOT NULL DEFAULT 'FOB',
  lead_time_days INT UNSIGNED NOT NULL,
  sample_available TINYINT(1) NOT NULL DEFAULT 1,
  sample_price_usd DECIMAL(10,2) NULL,
  custom_branding TINYINT(1) NOT NULL DEFAULT 0,
  order_mode ENUM('ready_to_ship', 'made_to_order') NOT NULL DEFAULT 'made_to_order',
  images JSON NOT NULL,                       -- JSON array of relative paths inside uploads/public
  status ENUM('draft', 'active', 'archived', 'suspended') NOT NULL DEFAULT 'draft',
  moderation_notes TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_products_seller_status (seller_id, status),
  INDEX idx_products_category_status (category_slug, status),
  INDEX idx_products_price_moq (status, min_price_usd, moq),
  FULLTEXT INDEX idx_products_ft (title, materials, description), -- Add via custom migration if drizzle-kit omits it
  CONSTRAINT chk_products_moq CHECK (moq > 0),
  CONSTRAINT chk_products_lead_time CHECK (lead_time_days > 0),
  CONSTRAINT chk_products_sample_price CHECK (sample_price_usd IS NULL OR sample_price_usd >= 0),
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_products_category FOREIGN KEY (category_slug) REFERENCES categories(slug) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Volume-Based USD Price Tiers
CREATE TABLE product_price_tiers (
  id CHAR(36) PRIMARY KEY,
  product_id CHAR(36) NOT NULL,
  min_qty INT UNSIGNED NOT NULL,
  max_qty INT UNSIGNED NULL,                  -- NULL means "and above" (only allowed on the last tier)
  unit_price_usd DECIMAL(10,2) NOT NULL,
  UNIQUE KEY uq_product_min_qty (product_id, min_qty),
  CONSTRAINT chk_tier_qty CHECK (min_qty > 0 AND (max_qty IS NULL OR max_qty >= min_qty)),
  CONSTRAINT chk_tier_price CHECK (unit_price_usd > 0),
  CONSTRAINT fk_tiers_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Buyer Saved Products
CREATE TABLE saved_products (
  buyer_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (buyer_id, product_id),
  CONSTRAINT fk_saved_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Request for Quotes (Direct Product RFQ or Open Sourcing Brief)
-- Routing rule (direct => target_seller_id NOT NULL; open => target_seller_id NULL) is enforced in
-- Zod + rfqs.service.ts, because MySQL forbids CHECK constraints on columns with FK ON DELETE actions.
CREATE TABLE rfqs (
  id CHAR(36) PRIMARY KEY,
  buyer_id CHAR(36) NOT NULL,
  rfq_type ENUM('direct', 'open') NOT NULL,
  target_seller_id CHAR(36) NULL,
  product_id CHAR(36) NULL,
  title VARCHAR(255) NOT NULL,
  category_slug VARCHAR(64) NOT NULL,
  target_qty INT UNSIGNED NOT NULL,
  target_price_usd DECIMAL(10,2) NULL,
  preferred_price_basis ENUM('EXW', 'FOB', 'CNF', 'DDP') NOT NULL DEFAULT 'FOB',
  destination_zip VARCHAR(20) NOT NULL,
  requirements TEXT NOT NULL,
  reference_images JSON NOT NULL,
  status ENUM('open', 'quoted', 'closed') NOT NULL DEFAULT 'open',
  accepted_quote_id CHAR(36) NULL,            -- Set when the buyer accepts a quote (no FK to avoid a circular reference)
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_rfqs_buyer (buyer_id, created_at),
  INDEX idx_rfqs_open_feed (rfq_type, status, category_slug, created_at),
  INDEX idx_rfqs_target_seller (target_seller_id, created_at),
  CONSTRAINT chk_rfq_qty CHECK (target_qty > 0),
  CONSTRAINT chk_rfq_target_price CHECK (target_price_usd IS NULL OR target_price_usd > 0),
  CONSTRAINT fk_rfqs_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rfqs_target_seller FOREIGN KEY (target_seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rfqs_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  CONSTRAINT fk_rfqs_category FOREIGN KEY (category_slug) REFERENCES categories(slug) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Seller Quotes in Response to RFQs
CREATE TABLE rfq_quotes (
  id CHAR(36) PRIMARY KEY,
  rfq_id CHAR(36) NOT NULL,
  seller_id CHAR(36) NOT NULL,
  quoted_unit_price_usd DECIMAL(10,2) NOT NULL,
  price_basis ENUM('EXW', 'FOB', 'CNF', 'DDP') NOT NULL DEFAULT 'FOB',
  moq INT UNSIGNED NOT NULL,
  lead_time_days INT UNSIGNED NOT NULL,
  shipping_estimate_usd DECIMAL(10,2) NULL,
  notes TEXT NULL,
  status ENUM('sent', 'accepted', 'declined') NOT NULL DEFAULT 'sent',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_quote_rfq_seller (rfq_id, seller_id),
  INDEX idx_quotes_seller (seller_id),
  CONSTRAINT chk_quote_vals CHECK (quoted_unit_price_usd > 0 AND moq > 0 AND lead_time_days > 0),
  CONSTRAINT chk_quote_shipping CHECK (shipping_estimate_usd IS NULL OR shipping_estimate_usd >= 0),
  CONSTRAINT fk_quotes_rfq FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE CASCADE,
  CONSTRAINT fk_quotes_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. In-Platform Messaging
CREATE TABLE conversations (
  id CHAR(36) PRIMARY KEY,
  buyer_id CHAR(36) NOT NULL,
  seller_id CHAR(36) NOT NULL,
  rfq_id CHAR(36) NULL,
  product_id CHAR(36) NULL,
  -- Plain (non-generated) dedupe key set by messages.service.ts to COALESCE(rfq_id, '').
  -- MySQL treats NULLs as distinct in UNIQUE keys, so rfq_id alone cannot prevent duplicate chats.
  rfq_key CHAR(36) NOT NULL DEFAULT '',
  last_message_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_conversation (buyer_id, seller_id, rfq_key),
  INDEX idx_conv_buyer (buyer_id, last_message_at),
  INDEX idx_conv_seller (seller_id, last_message_at),
  CONSTRAINT fk_conv_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_conv_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_conv_rfq FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE SET NULL,
  CONSTRAINT fk_conv_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE messages (
  id CHAR(36) PRIMARY KEY,
  seq BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, -- Monotonic cursor for gap-free polling (?afterSeq=)
  conversation_id CHAR(36) NOT NULL,
  sender_id CHAR(36) NOT NULL,
  body TEXT NOT NULL,
  attachments JSON NOT NULL,
  read_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_messages_seq (seq),
  INDEX idx_messages_conv_seq (conversation_id, seq),
  INDEX idx_messages_unread (conversation_id, read_at),
  CONSTRAINT fk_messages_conv FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### Mandatory Backend Authorization & Security Rules
Because there is no third-party RLS layer, **every rule below MUST be enforced inside `backend/src/middleware/` and `backend/src/services/`**:

- **Signup & Roles:** `POST /api/auth/signup` accepts **only** `'buyer'` or `'seller'` (never `'admin'`). The initial admin is created exclusively by `npm run db:seed` from `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Users can never update their own `role`. Restrict `/dashboard/buyer`, `/rfq/new`, Direct RFQ, and Save Product strictly to `role === 'buyer'`; restrict `/dashboard/seller` to `role === 'seller'`; restrict `/admin` to `role === 'admin'`.
- **Email Verification:** Signup sends a verification link (`{FRONTEND_URL}/verify-email?token=...`). Tokens are 32 random bytes, stored as SHA-256 hashes in `auth_tokens`, single-use, 24h expiry; resend is rate-limited. Unverified users can log in and browse, but cannot post RFQs, send quotes, send messages, or reach verification Level 1. When a seller verifies their email, `auth.service.ts` immediately calls `verifications.service.recomputeLevel(sellerId)` in case an admin already approved their phone and NID.
- **Session Refresh & Open-Redirect Safety:** When an access token expires (15m), `/api/bff/[...path]` automatically calls `POST /api/auth/refresh`, retries the backend request once, and attaches rotated `Set-Cookie` headers to the response. On the backend, allow a **15-second grace window** on recently rotated refresh tokens (`revoked_at` within 15s) so concurrent browser tabs or chat/badge polls don't trigger a false reuse logout. `proxy.ts` must reject any `?next=` redirect that does not start with a single `/` (never `//` or external URLs).
- **Password Reset:** `POST /api/auth/forgot-password` always returns `200` (no account enumeration) and emails a 1h single-use link. A successful reset revokes **all** of the user's refresh tokens.
- **Seller Profile Protection:** `PUT /api/sellers/me` accepts only whitelisted editable business fields via Zod—never `verification_level`, `is_published`, `phone_verified`, `verification_code`, `walkthrough_video_path`, or `avg_response_minutes`.
- **Public Data Minimization:** All public endpoints return data through `serializers/` DTOs. Public seller DTOs **never** include `factory_address`, `verification_code`, or the owner's email; `phone_number` and `whatsapp_number` are exposed only when `show_contact_publicly = 1` (seller opt-in with live preview in onboarding).
- **Media & Private Verification Files:** `uploads/private/` is **never** exposed via `express.static`. Admins and the owning seller receive short-lived HMAC-signed URLs (`GET /api/files/private?path=...&exp=...&sig=...`, 5-minute TTL) verified against `FILE_SIGNING_SECRET`, with path-traversal protection (`path.resolve` result must stay inside `UPLOAD_DIR/private`). Streaming supports HTTP `Range` requests for video preview. Both `/media` and `/api/files/private` MUST set `Cross-Origin-Resource-Policy: cross-origin` (overriding `helmet()`'s default `same-origin`, which would block cross-origin `<img>`/`<video>` on Vercel), `X-Content-Type-Options: nosniff`, and `Content-Security-Policy: sandbox`, and MUST be exempt from strict API rate limits so `<video>` `Range` scrubbing does not hit `429`.
- **Level 0 Seller Restrictions:** Sellers with `verification_level = 0` can create/edit products with `status = 'draft'` only. Setting `status = 'active'`, viewing the Open RFQ feed, or quoting returns `403 Forbidden`. Public catalog & storefront endpoints always filter by `products.status = 'active' AND seller_profiles.is_published = 1 AND seller_profiles.verification_level >= 1`.
- **Direct vs. Open RFQ Privacy:**
  - `rfq_type = 'direct'` is readable **only** by `rfq.buyer_id`, the owner of `rfq.target_seller_id`, and admins. Never returned in the Open RFQ feed.
  - `rfq_type = 'open'` is readable by any seller with `verification_level >= 1`.
- **Messaging Isolation:** Every conversation/message endpoint verifies `req.user.id === conv.buyer_id` or `req.user.id === seller.user_id`.
- **Upload Ownership:** Any request that references a file (product images, verification docs, RFQ reference images, attachments) must pass `uploaded_files` IDs owned by `req.user.id` with the matching `purpose`. The service then sets `attached_at` and stores the file's `storage_path`.
- **Trusted Client IP & Rate Limiting:** Express sets `app.set('trust proxy', TRUST_PROXY_HOPS)`. Requests arriving from the Next.js server carry `X-BFF-Secret` (checked against `BFF_SHARED_SECRET`) and `X-Client-IP` (the real browser IP). `middleware/rateLimit.ts` uses `X-Client-IP` **only** when the BFF secret is valid, otherwise `req.ip`. Apply stricter limits on login, signup, forgot-password, resend-verification, upload tickets, and uploads.
- **CSRF Protection:** Auth cookies are `HttpOnly; Secure; SameSite=Lax`. The Next.js BFF and `/api/auth/*` route handlers reject non-GET requests whose `Origin` header doesn't match `NEXT_PUBLIC_SITE_URL`.
- **HTTP Hardening:** Enable `helmet`. Mount `cors` on `/api/uploads` for **both `OPTIONS` preflight and `POST`** (allowlist from `UPLOAD_CORS_ORIGINS`, allowing `X-Upload-Ticket`). Validate MIME type **and** file extension in `multer` (strictly allowlisting `image/jpeg`, `image/png`, `image/webp`, `application/pdf`, `video/mp4`, `video/quicktime`—**never** `image/svg+xml` or HTML), and generate random server-side filenames (never trust client filenames).

---

## 6. Core Functional Requirements (MVP)

### A. 3-Tier Seller Verification Flow (Deterministic Tiering)
`verifications.service.ts` **always recomputes `verification_level` deterministically** from the current state (email verified, phone confirmed, approved docs) on every approve/reject/phone-confirm action—never by incrementing:

1. **Level 0 (`Unverified`):** Default for every new seller. Can access `/dashboard/seller/onboarding` and save `draft` products only. Cannot publish active products or quote RFQs.
2. **Level 1 (`Registered Supplier`):** `users.email_verified = 1` + Bangladeshi phone/WhatsApp confirmed manually by an Admin (`phone_verified = 1`, e.g., via a quick WhatsApp call; no paid SMS OTP gateway in MVP) + an `approved` `nid` document. Automatically sets `is_published = 1`. Seller can now publish active products and quote RFQs.
3. **Level 2 (`Document Verified`):** Meets **all Level 1 requirements** + at least one approved business document (`trade_license`, `bin_tin`, or `erc`).
4. **Level 3 (`Video Verified Factory`):** Meets **all Level 2 requirements** + an approved raw, unedited 60-second factory/workshop walkthrough video (**MP4/MOV, max 90 MB**).
   - **Recording Guidance (shown in the wizard):** Record at **720p, 30fps**, in one continuous shot (typically 40–80 MB per minute on modern phones). 1080p/4K recordings usually exceed the limit.
   - **Anti-Fraud Requirement:** The wizard shows the seller's unique `verification_code` (e.g., `AB-7K4Q2M`) and instructs them to hold up a handwritten sheet with their **Business Name + Verification Code** for the first 5 seconds before panning across their workshop/machines.
   - **On Approval:** `storage.ts` copies the video from `uploads/private/pending-videos/{sellerId}/` to `uploads/public/videos/{sellerId}/walkthrough.mp4` and saves that relative path to `seller_profiles.walkthrough_video_path`.
   - **On Downgrade:** If a recompute drops the seller below Level 3, clear `walkthrough_video_path` and delete the public copy. If it drops below Level 1, set `is_published = 0` (all their products disappear from public views automatically).
- **Verification Code & Onboarding Lifecycle:** A seller's `seller_profiles` row is created on Step 1 of `/dashboard/seller/onboarding` (all `/dashboard/seller/*` pages and endpoints handle a `null` profile gracefully by directing the seller to onboarding). `lib/ids.ts` generates `AB-` + 6 characters from an unambiguous alphabet (no `0/O/1/I`) using `crypto.randomInt`, retrying on unique-key collision. Submitting a new `verification_docs` row of a given `doc_type` is blocked (or supersedes the previous row) while another submission of the same `doc_type` is already `pending`.

### B. Structured Product Listing Form (Create & Edit)
Sellers fill out structured fields at `/dashboard/seller/products/new` and `/dashboard/seller/products/[id]/edit`:
- Title, Category (from `categories`), Materials, Description
- Minimum 3 product photos (max 5 MB each, JPG/PNG/WebP, uploaded via ticket to `uploads/public/products/{sellerId}/`; compress client-side before upload when possible)
- MOQ, Price Basis (`EXW`, `FOB`, `CNF`, `DDP`), Production Lead Time (days), Sample Available (boolean) + Sample Price (USD), Custom Branding / Private Label (boolean)
- **Quick Import from Facebook / WhatsApp Post (MVP Onboarding Accelerator):** Inside `/dashboard/seller/products/new`, sellers can paste a Bangla/Banglish/English Facebook or WhatsApp sales post to auto-fill Title, Category, Materials, Description, MOQ, and BDT→USD estimated price tiers as an editable draft before publishing.
- Dynamic **USD Price Tiers** array (at least 1 tier), validated in Zod (frontend & backend) so that:
  - The first tier's `min_qty` **equals the product MOQ**.
  - Tiers are ascending, contiguous, and non-overlapping (each `min_qty` = previous `max_qty + 1`).
  - Only the last tier may have `max_qty = null` ("and above").
  - Example: `50–199 pcs: $8.00`, `200+ pcs: $6.50`.
- `products.service.ts` writes the product, replaces its tiers, and recalculates `min_price_usd`/`max_price_usd` **inside one DB transaction**.

### C. Buyer Discovery, Company Search & Product Detail Page (PDP)
- **Header Search Switcher (`Products | Companies`):** Buyers switch between searching wholesale products (`/products?q=`) or finding verified Bangladeshi companies by product/material/hub (`/suppliers?q=`).
- **Verified Company Directory (`/suppliers`):** Filter companies by **Product/Keyword manufactured**, **Supplier Class** (`Direct Factory`, `Artisan Workshop`, `Buying House`, `Wholesale Exporter`), **Verification Level**, **Bangladesh Hub (City)**, **Certifications**, and compare up to 3 suppliers side-by-side.
- **Catalog Filters (`/products`):** MySQL `FULLTEXT` search (`MATCH ... AGAINST` in boolean mode, `LIKE` fallback under 3 characters), Category, **Supplier Class**, **Order Mode** (`Ready to Ship` vs. `Made to Order / OEM`), Verification Level (e.g., *"Level 3 Video Verified Only"*), Max MOQ, Price Range (USD using `min_price_usd`), Price Basis (`EXW`/`FOB`/`CNF`/`DDP`), Sample Available, Custom Branding, and Sort (Newest, Lowest Price, Lowest MOQ). Paginated (24 per page).
- **PDP Layout (`/products/[slug]`):**
  - Left: High-res image gallery + Save/Bookmark button (`saved_products`).
  - Right: Title, Seller Name + Verification Badge + Certification Badges + *"Typically replies within X hours"*, Tiered USD Pricing Table (with `price_basis` clearly labeled), MOQ, Lead Time, Sample Cost, and primary CTAs: **"Request Quote (RFQ)"** and **"Message Supplier"**.
  - Below fold: Full specifications, Seller Story (year established, city, team size, export experience), and embedded approved 60-second verification video.

### D. RFQ System, Messaging & Email Alerts
- **Direct Product RFQ:** Clicking **"Request Quote"** on a PDP opens a modal pre-filled with `product_id` and `target_seller_id` (`rfq_type = 'direct'`), asking for target quantity, preferred Incoterm, customization notes, and US ZIP code. Visible **only** to the buyer and that supplier.
- **Open Sourcing Brief:** Buyers post an open brief at `/rfq/new` (`rfq_type = 'open'`, `target_seller_id = null`), visible to all Level 1+ verified sellers.
- **RFQ & Quote Lifecycle (in `rfqs.service.ts`, transactional):**
  1. RFQ starts `open`. The first quote moves it to `quoted` (still accepting quotes).
  2. When the buyer **accepts** a quote: that quote → `accepted`, all other `sent` quotes on the RFQ → `declined`, the RFQ → `closed` with `accepted_quote_id` set, a conversation (buyer ↔ seller, linked to the RFQ) is created or reused, and both sides are emailed.
  3. Buyers can **decline** individual quotes or **close** an RFQ manually at any time (remaining `sent` quotes → `declined`).
  4. Sellers can edit their quote only while it is `sent` and the RFQ isn't `closed`.
- **Messaging (cPanel-Safe):**
  - Clicking **"Message Supplier"** creates or returns the existing conversation (`uq_conversation` on `buyer_id, seller_id, rfq_key`).
  - `PollingChatWindow` polls `GET /api/bff/conversations/:id/messages?afterSeq=<lastSeq>` (gap-free cursor on `messages.seq`). The response returns `{ messages, partnerLastReadSeq }` so senders see read receipts update live without reloading. Interval: 4s while open and active → 15s after 60s without new messages → paused when `document.visibilityState === 'hidden'`. The unread-count badge polls every 30s.
  - Every poll is a Vercel function invocation, so keep the backoff to stay within plan limits.
  - When a user actively views a conversation with unread incoming messages, the client calls explicit `POST /api/bff/conversations/:id/read` (never mutate `read_at` inside `GET`). `messages.service.ts` updates `conversations.last_message_at` and recalculates `seller_profiles.avg_response_minutes` when a seller sends their first reply in a conversation.
- **Transactional Emails (Nodemailer SMTP):** Sent non-blocking (failures are logged, never break the request):
  1. Email verification & password reset
  2. New Direct RFQ received (to target seller)
  3. New Quote submitted (to buyer)
  4. Quote accepted/declined (to seller)
  5. New message received (at most one email per conversation per 30 minutes while unread)
  6. Verification document approved/rejected, and level changes (to seller)

### E. Admin Verification Queue & Listing Moderation (`/admin/*`)
- Protected via `requireRole('admin')` on the backend and `admin/layout.tsx` on the frontend.
- **`/admin/verifications`:** Lists pending `verification_docs` grouped by seller, showing phone/WhatsApp (with a **"Confirm Phone Verified"** button), email-verified status, `verification_code` (to cross-check against the video), and temporary HMAC-signed preview links for private docs/videos. Approve/Reject (with required `reviewer_notes`) updates the doc, promotes approved videos to `uploads/public/`, recomputes `verification_level` + `is_published`, and emails the seller.
- **`/admin/products`:** Lists active listings with quick **Suspend** (with `moderation_notes`) and **Restore** controls.

### F. File Upload Flow (Vercel-Safe Direct Uploads)
Vercel limits request bodies to 4.5 MB, and the browser can't read the HttpOnly auth cookie, so uploads use short-lived tickets:

1. **Request a ticket:** The browser calls `POST /api/bff/uploads/tickets` with `{ purpose, fileName, mimeType, sizeBytes }`. The Next.js BFF forwards it with the user's Bearer token. The backend checks the role (e.g., only sellers can upload `verification_doc`), the MIME type, and size limits, then returns `{ uploadUrl, ticket }`. The ticket is a 5-minute JWT signed with `FILE_SIGNING_SECRET` containing `jti`, `userId`, `purpose`, and `maxBytes`.
2. **Upload directly:** The browser `POST`s the multipart file to `{NEXT_PUBLIC_API_URL}/api/uploads` with header `X-Upload-Ticket: <ticket>` (CORS mounted on `/api/uploads` for both `OPTIONS` preflight and `POST`), showing a progress bar.
3. **Verify before disk write & register:** **Before** `multer` streams bytes to disk, middleware verifies the ticket JWT, rejects `Content-Length > ticket.maxBytes`, and dynamically configures `multer` with `limits: { fileSize: ticket.maxBytes }` (so a 5 MB image ticket can never write a 90 MB file). The backend atomically claims `ticket_jti` (preventing parallel ticket replay), inserts the `uploaded_files` row, and deletes any partial file on disk if streaming or validation fails, returning `{ fileId }`.
4. **Attach:** The form submission (via BFF/Server Action) references `fileId`s. The service verifies ownership and purpose, then sets `attached_at`.
5. **Cleanup:** `npm run cleanup:uploads` (scheduled daily via cron / Windows Task Scheduler) deletes files where `attached_at IS NULL` and `created_at` is older than 24h.

---

## 7. Hosting & Deployment Workflow (PC Now → cPanel Later)

> [!TIP]
> Use **one stable API domain from day one** (e.g., `api.yourdomain.com`). Point it at your PC through a named Cloudflare Tunnel now, then repoint DNS to cPanel later. Vercel's API URLs never change, so no frontend redeploy is needed for the switch. Avoid `cloudflared tunnel --url` quick tunnels: they generate a **new random URL on every restart**.

### Stage 1: Frontend on Vercel + Backend on Your Windows PC
1. **Database:** Start MySQL/MariaDB (XAMPP or MySQL Community) and create the database `alibangla` (charset `utf8mb4`).
2. **Backend (PowerShell 5.1 does not support `&&`—run commands on separate lines):**
   ```powershell
   cd backend
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
   The API runs on `http://localhost:4000`.
3. **Stable tunnel:** Add your domain to Cloudflare (free), then create a **named tunnel** that maps `api.yourdomain.com` → `http://localhost:4000` (`cloudflared tunnel login`, `cloudflared tunnel create alibangla`, `cloudflared tunnel route dns alibangla api.yourdomain.com`), and install it as a Windows service so it starts on boot. *(Alternative without a domain: an ngrok free static domain.)*
4. **Frontend:** Deploy `frontend/` to Vercel (Root Directory = `frontend`). Set `API_URL`, `NEXT_PUBLIC_API_URL`, and `NEXT_PUBLIC_MEDIA_URL` to `https://api.yourdomain.com` (media: `https://api.yourdomain.com/media`), set `JWT_ACCESS_SECRET` and `BFF_SHARED_SECRET` to match the backend, and add the Vercel URL to `UPLOAD_CORS_ORIGINS`.
5. **Keep the PC backend reliable:** Run the backend with `pm2` (auto-restart), disable Windows sleep, and remember the site is down whenever the PC or internet is off.
6. **Protect sensitive data on the PC:** Enable **BitLocker** disk encryption (NID and trade-license scans live in `uploads/private`), and schedule a **daily backup** (`mysqldump` + a copy of `uploads/`) to an external drive or cloud folder via Windows Task Scheduler.

### Stage 2: Moving `backend/` to cPanel
1. **Confirm host capabilities** (see the hosting reality checks in Section 2).
2. **Database:** In cPanel → **MySQL Databases**, create the database and user. On your PC, export with `--result-file` (do **not** use `>` in Windows PowerShell 5.1, which writes UTF-16 with BOM and breaks MySQL imports):
   ```powershell
   mysqldump -u root --single-transaction --routines --default-character-set=utf8mb4 --result-file=alibangla.sql alibangla
   ```
   Import `alibangla.sql` on cPanel (phpMyAdmin for small dumps, or the `mysql` CLI via SSH/Terminal for large ones).
3. **Files:** Zip your local `uploads/` folder, upload it, and extract it to a persistent folder **outside `public_html`** (e.g., `/home/username/alibangla_uploads`). Set `UPLOAD_DIR` to that absolute path.
4. **Build locally, not on the server** (shared hosts often run out of memory compiling TypeScript):
   ```powershell
   cd backend
   npm run build
   ```
   Upload `dist/`, `passenger.cjs`, `package.json`, `package-lock.json`, and `drizzle/migrations/` (do **not** upload `node_modules/`).
5. **Node.js App:** In cPanel → **Setup Node.js App**, choose Node 22+, set the Application Root to the uploaded folder and the Startup File to `passenger.cjs` (CJS loader that dynamically imports `./dist/server.js`, avoiding Phusion Passenger ESM issues with `jose`), add all `backend/.env` variables (`NODE_ENV=production`, `TRUST_PROXY_HOPS=2` if behind Cloudflare's orange-cloud proxy or `1` if DNS-only, and cPanel SMTP credentials), then click **Run NPM Install** (installs production dependencies only).
6. **Migrate & start:** Run `node dist/db/migrate.js` from the cPanel Terminal (inside the app's virtual environment) to apply any pending migrations, then restart the app.
7. **Cron:** Add a daily cPanel Cron Job for `node dist/scripts/cleanup-orphan-uploads.js` and a daily database backup.
8. **Switch traffic:** In Cloudflare DNS, repoint `api.yourdomain.com` from the tunnel to your cPanel server (and add the subdomain in cPanel with SSL). If the domain stays the same, no Vercel changes are needed.

---

## 8. Step-by-Step Agent Execution Plan

Complete and verify each milestone before moving to the next:

### Milestone 1: Project Scaffold, MySQL Schema & Auth
- [ ] Initialize `frontend/` (Next.js 16+ App Router, TypeScript strict, Tailwind CSS, `shadcn/ui`) and `backend/` (Node 22, Express, TypeScript, Drizzle ORM, `mysql2`, Zod, `jose`, `bcryptjs`, `helmet`, `express-rate-limit`).
- [ ] Implement the MySQL/MariaDB schema (`backend/src/db/schema.ts` + custom migrations for FULLTEXT/CHECKs), the programmatic migrator (`src/db/migrate.ts`), UTC pool config, the JSON custom type, and `src/db/seed.ts` (categories + admin from env).
- [ ] Build backend auth (`signup`, `login`, `refresh` with rotation, `logout`, `me`, `verify-email`, `resend-verification`, `forgot-password`, `reset-password`), plus the BFF secret / trusted client IP middleware and rate limiting.
- [ ] Build frontend `/api/auth/*` cookie handlers, the required `/api/bff/[...path]` proxy (Origin check, Bearer + `X-BFF-Secret` + `X-Client-IP` forwarding), `src/proxy.ts` (jose verification), role-guard layouts, and the `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password` pages.

### Milestone 2: Uploads, Private Signed Files & Email Helper
- [ ] Implement `backend/src/lib/storage.ts` (local disk `uploads/public` & `uploads/private`, safe path handling, private-to-public copy), the `/media` static route, the ticket-based upload flow (Section 6F) with the `uploaded_files` registry, the HMAC-signed `GET /api/files/private` endpoint with Range support, and the orphan cleanup script.
- [ ] Implement `frontend/src/lib/upload.ts` + `components/uploads/FileUploader` (direct upload with progress) and `next.config.ts` remote patterns from `NEXT_PUBLIC_MEDIA_URL`.
- [ ] Implement `backend/src/lib/mailer.ts` (Nodemailer SMTP with console dev fallback).

### Milestone 3: Seller Onboarding & Admin Verification Queue
- [ ] Build backend `sellers.service.ts` (profile with verification code generation, public DTO serializer) and `verifications.service.ts` (doc submission, admin phone confirmation, deterministic level recomputation incl. downgrades, Level 3 video promotion, emails).
- [ ] Build the frontend `/dashboard/seller/onboarding` wizard (Business Info & Certifications → NID & Trade/BIN/ERC Upload → 60s Video with `verification_code` and 720p recording guidance) and the `/admin/verifications` review queue.

### Milestone 4: Product Catalog, Moderation & Buyer Discovery
- [ ] Build backend `products.service.ts` (transactional CRUD with tier validation and `min_price_usd`/`max_price_usd` sync, Level 0 draft-only guard, FULLTEXT search + filters + pagination, saved products, admin moderation).
- [ ] Build Seller Product Management (`/dashboard/seller/products`, `/new`, `/[id]/edit`), Admin Moderation (`/admin/products`), the Public Homepage (`/`), Filterable Catalog (`/products`), PDP (`/products/[slug]`), Seller Storefront (`/suppliers/[slug]`), and Buyer Saved Products (`/dashboard/buyer`) with dynamic SEO metadata.

### Milestone 5: RFQ System & cPanel-Safe Messaging
- [ ] Build backend `rfqs.service.ts` (Direct vs. Open privacy checks, routing validation, the full quote lifecycle from Section 6D, SMTP alerts) and `messages.service.ts` (deduplicated conversations via `rfq_key`, `?afterSeq=` incremental fetch, read receipts, `last_message_at`, `avg_response_minutes`, throttled message emails).
- [ ] Build the Direct RFQ Modal on the PDP, the Open Sourcing Brief (`/rfq/new`), Buyer/Seller RFQ dashboards with accept/decline/close actions, and the split-screen `PollingChatWindow` inbox with adaptive polling.

---

## 9. Phase 2 Roadmap (Do Not Build in MVP)
- **Paid Sample Checkout:** Stripe (US Buyer) + Payoneer/Wise (BD Seller) escrow for $40–$100 air-shipped samples.
- **Landed Cost Estimator:** Interactive calculator on the PDP estimating Unit Cost + Air/Sea Freight + US Import Duty (HTS codes).
- **Cloud Scaling (Optional):** Swap `storage.ts` from local disk to Cloudflare R2 / AWS S3 (presigned uploads replace tickets for large videos), add Socket.io/WebSockets when moving to a VPS, upgrade MySQL `FULLTEXT` to Meilisearch/Typesense, and add a job queue for emails.
- **1-Click Official Facebook Page Sync (Meta Graph API):** After passing Meta Business Verification & App Review (`pages_show_list`, `pages_read_engagement`), let sellers connect their Facebook Page to pull existing Page posts & photos into an AI-translated Draft Review Queue (never auto-published without USD tiers & MOQ confirmation).
- **Automated Phone OTP:** Replace manual phone confirmation with SMS/WhatsApp OTP once volume justifies the cost.
- **Monetization:** Seller Pro Subscriptions (featured placement) and paid On-Ground Quality Inspections.
