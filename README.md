# VOTE METER – Himachal Pradesh 2027

**जनता का मूड, जनता की आवाज़!**

An independent, production-ready, full-stack public opinion polling platform covering all **68 official Himachal Pradesh Legislative Assembly constituencies** for the 2027 election period.

## Key Features
- **All 68 Official Himachal Pradesh Constituencies**: Seeded with verified ECI seat numbers (1–68), English & Hindi names, all 12 districts, reservation categories (`GEN`, `SC`, `ST`), and dynamic SEO-friendly routes (`/constituency/[slug]`).
- **Registration-Free Voting (`One Device = One Vote per Poll`)**:
  - No login, password, email, or phone number required.
  - Cryptographically secure UUIDv4 first-party HTTP-only cookie (`vm_device_id`) hashed server-side with keyed HMAC-SHA256 (`DEVICE_HMAC_SECRET`).
  - Atomic PostgreSQL transaction + `UNIQUE(pollId, deviceIdHash)` prevents duplicate and simultaneous race-condition votes.
  - Constituency-specific and poll-specific enforcement (a device can vote once in Karsog, once in Mandi, once in Sundernagar, etc.).
- **Candidate Profiles & Public Suggestions**:
  - Dedicated candidate profile pages (`/candidate/[slug]`) with optional biography, education, profession, previous positions, and live poll share.
  - Public "Request to Add a New Candidate" workflow grouping requests by `(constituency, normalizedName)`, preventing duplicate counts per requester, and requiring Admin review before publication.
- **Live Opinion Poll Results**:
  - Server-aggregated real PostgreSQL vote totals with Recharts horizontal bar and donut charts.
  - Zero fabricated public votes; demo/test records are strictly isolated.
- **Role-Based Admin Portal (`/admin`)**:
  - Secure `scrypt` password hashing, HTTP-only JWT sessions, login rate limiting, optional TOTP 2FA, and RBAC (`SUPER_ADMIN`, `POLL_MANAGER`, `CANDIDATE_MANAGER`, `REPORTS_VIEWER`).
  - Full management for 68 Constituencies, Candidates (with Cloudinary / local validated image uploads), Candidate Requests, Polls, Voting Analytics, Privacy-Masked Device Voting Records, CSV & PDF Report Exports, Settings, Admin Users, and immutable Activity Logs.
- **SEO & Social Sharing**:
  - Per-constituency Hindi/English metadata, canonical URLs, dynamic Open Graph images (`/constituency/[slug]/opengraph-image`), `sitemap.xml`, `robots.txt`, and WhatsApp/Facebook/Copy Link sharing.

## Tech Stack
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend**: Next.js Route Handlers, Server Components, Zod validation, `jose` JWT, `jsPDF` + `jspdf-autotable`
- **Database**: PostgreSQL + Prisma ORM (`prisma/schema.prisma`)
- **Media**: Cloudinary (optional via env vars) with automatic validated local fallback (`/public/uploads/candidates`)

## Environment Variables
Copy `.env.example` to `.env` and configure:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Neon, Supabase, RDS, or local PostgreSQL) |
| `SESSION_SECRET` | Yes | 32+ char random secret for signing Admin JWT cookies |
| `DEVICE_HMAC_SECRET` | Yes | 32+ char random secret for keyed HMAC hashing of device cookies |
| `NEXT_PUBLIC_APP_URL` | Yes | Public site origin (e.g. `https://votemeter.in`) for SEO, OG & share URLs |
| `ADMIN_SEED_EMAIL` | Seed only | Initial Super Admin email |
| `ADMIN_SEED_PASSWORD` | Seed only | Initial Super Admin password (change after first login) |
| `ADMIN_SEED_NAME` | Seed only | Initial Super Admin display name |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for candidate image hosting |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Cloudflare Turnstile site key for CAPTCHA |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile secret key |

## Local Development Setup
```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL (or use local Prisma Postgres: npx prisma dev -n votemeter)
# Update DATABASE_URL in .env

# 3. Run Prisma migrations & seed all 68 constituencies
npx prisma migrate dev
npm run db:seed

# 4. Start development server
npm run dev
```

## Production Deployment (Vercel + Neon PostgreSQL)
1. Provision a PostgreSQL database on [Neon](https://neon.tech) (or compatible PostgreSQL host).
2. Connect this repository to **Vercel**.
3. Add all required environment variables (`DATABASE_URL`, `SESSION_SECRET`, `DEVICE_HMAC_SECRET`, `NEXT_PUBLIC_APP_URL`, and optional Cloudinary/Turnstile keys) in Vercel Project Settings.
4. Run migrations and seed against production database:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
5. Deploy! `npm run build` automatically runs `prisma generate && next build`.

## Legal & Disclaimer Notice
Vote Meter is an independent, unofficial public opinion platform with no affiliation to the Election Commission of India or any government authority. Before public launch during an election period, review applicable Indian election, privacy, and opinion/exit poll publication regulations.
