# CloudWise

**Tagline:** *Make smarter cloud decisions. Before you deploy.*

## 1. Project Overview

Cloud intelligence platform for deterministic workload analysis, cost comparison, and elastic scaling simulation.

**Submission Metadata:**
- **Name:** Jai Baranwal
- **Roll Number:** `2500321540074`
- **Section:** CSE-DS A
- **Selected Problem:** Problem 2 — CloudWise
- **Personal Variant Suffix:** `74` — **BLOCKED** pending official variant mapping sheet (see [`docs/variant-74-status.md`](docs/variant-74-status.md))

---

## 2. System Parameters

All pricing, sizing, utilization, and billing parameters live in one centralized source of truth:

- **Configuration File:** [`src/config/cloudwise-rates.ts`](src/config/cloudwise-rates.ts)
- **Target Utilization:** `70%`
- **Minimum Instances:** `1`
- **Scale-Up Delay:** `1 hour`
- **Monthly Period:** `30 days` (`720 hours`)
- **IaaS Tiers:** Small (`₹4/hr`, 100 RPS), Medium (`₹8/hr`, 200 RPS), Large (`₹16/hr`, 400 RPS)
- **Reserved IaaS:** `40%` discount billed across all `720 hours`
- **PaaS Instance:** `₹6/hr`, 150 RPS, scales at most `+1 instance/hour`
- **SaaS:** `₹150/user/month`, unlimited compute
- **On-Premise:** `₹2,40,000` upfront per server (amortized over 36 mo) + `₹3,000/mo` upkeep, 400 RPS capacity
- **Storage:** `₹2/GB-month`
- **Outgoing Transfer:** `₹5/GB`

---

## 3. Technical Architecture

| Layer | Technology | Service Model | Role |
|---|---|---|---|
| Frontend & API | Next.js App Router, React, TypeScript (strict), Tailwind CSS, Recharts | PaaS (Vercel Hobby) | Responsive CloudWise Aurora UI & stateless Route Handlers |
| Database | PostgreSQL (Neon Free) + Prisma ORM | DBaaS (Serverless) | Normalized scenarios, shares, users, and audit logs |
| AI Copilot | Hugging Face `Xenova/flan-t5-small` via Transformers.js | Client-side (WebGPU/WASM) | Lazy browser-side natural-language workload extraction |
| Source Control & CI | GitHub Public Repo + GitHub Actions | SaaS | Version control, lint, typecheck, tests, and build verification |
| PDF Reporting | `jsPDF` + `jspdf-autotable` | Client-side | Zero-cost downloadable architecture & cost report |

See [`docs/architecture.md`](docs/architecture.md), [`docs/architecture.png`](docs/architecture.png), and [`docs/architecture.pdf`](docs/architecture.pdf) for full component details and diagrams.

---

## 4. Proof of Zero Cost

- **Budget:** ₹0
- **Hosting:** Vercel Hobby (Free tier) — no paid add-ons enabled.
- **Database:** Neon PostgreSQL Free tier (pooled serverless connection) — no paid upgrades enabled.
- **AI Inference:** Runs locally in the browser via `@huggingface/transformers` (WebGPU/WASM) with a deterministic local fallback parser. Zero paid inference APIs or credits are used.
- **CI/CD & SCM:** GitHub Public repository with GitHub Actions free allowance.
- **Verification Status:** Verified Free-tier setup on **Vercel Hobby** (`$0/month`) and **Neon PostgreSQL Free** (`$0/month`, project `cloudwise-platform`). No payment card added and no paid inference APIs used. `DATABASE_URL` (pooled), `DIRECT_URL` (direct), and `AUTH_SECRET` are configured as **Secret** environment variables in **Vercel Production and Preview**, and the Prisma schema (`8` tables) is synced to Neon PostgreSQL (`databaseConfigured: true` verified live).
- **AI Copilot Verification Status:** Deterministic fallback extraction is verified live. Actual browser-side WebGPU/WASM model download and inference for `Xenova/flan-t5-small` remains **PENDING** real browser testing.

---

## 5. Scaling to 800 Users

Detailed analysis available in [`docs/scaling-analysis.md`](docs/scaling-analysis.md).

Summary:
- Stateless Next.js Route Handlers scale horizontally across serverless isolates.
- Immutable rate-card parameters execute purely in memory (zero DB read per calculation).
- Neon pooled connection strings reduce connection exhaustion risks under bursts.
- Request validation (Zod) and per-instance sliding-window rate limiting protect compute endpoints.
- Honest free-tier ceilings apply (serverless concurrency, cold starts, and PostgreSQL connection pool limits).

---

## 6. Setup and API

### Local Setup

```bash
npm install
cp .env.example .env
npx prisma generate
npm run dev
```

### `.env.example` Variable Names

- `DATABASE_URL` — Pooled Neon PostgreSQL connection string
- `DIRECT_URL` — Direct PostgreSQL connection string for migrations
- `AUTH_SECRET` — Random session-signing secret (min 32 chars)
- `NEXT_PUBLIC_APP_URL` — Public base URL
- `GIT_COMMIT_SHA` — Optional fallback commit SHA (Vercel provides `VERCEL_GIT_COMMIT_SHA`)
- `EVALUATOR_EMAIL` — Optional evaluator account email (no password stored in source)
- `EVALUATOR_PASSWORD` — Optional evaluator account password (environment only)

### Verification Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### REST API Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Returns `roll_no`, `problem`, and deployed Git `commit` SHA |
| `POST` | `/api/estimate` | Validates workload and returns recommendation, costs, elasticity, optimizer, and break-even |
| `POST` | `/api/optimize` | Runs exhaustive mixed-plan optimizer and 48-month break-even analysis |
| `POST` | `/api/ai/parse-workload` | Server-side deterministic fallback workload extractor |
| `GET` | `/api/scenarios` | Lists owned and public scenarios |
| `POST` | `/api/scenarios` | **Auth required.** Saves a scenario (defaults to private; creates share token only when explicitly public) |
| `GET` | `/api/scenarios/:id` | Retrieves a public, owned, or valid `?share=` token scenario (never leaks tokens to non-owners) |
| `PATCH` | `/api/scenarios/:id` | **Owner required.** Explicitly toggles public sharing and creates/revokes share tokens |
| `DELETE` | `/api/scenarios/:id` | **Owner required.** Deletes a scenario |
| `GET` | `/api/scenarios/compare?a=&b=` | Compares two accessible scenarios |
| `POST` | `/api/auth/register` | Creates an account with bcrypt password hashing and HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Authenticates user and sets session cookie |
| `POST` | `/api/auth/logout` | Clears session cookie |
| `GET` | `/api/auth/me` | Returns current session and database configuration state |

Full schemas and examples: [`docs/api-reference.md`](docs/api-reference.md).

---

## 7. Important Links

- **GitHub Repository:** https://github.com/jaibaranwal/cloudwise-platform (`PUBLIC`, branch `main`)
- **Live Deployment URL:** https://cloudwise-platform.vercel.app
- **Health Endpoint:** https://cloudwise-platform.vercel.app/health
- **Demo Video Link:** *Pending recording*

---

## 8. Declaration

This repository was developed from an empty workspace as an original implementation of CloudWise using only approved zero-cost services and the fixed benchmark rate card. AI assistance tools were used during software engineering to accelerate implementation, documentation, and testing; all deterministic formulas, rate-card parameters, and verification results are directly auditable in source code. No credentials, API keys, or test passwords are committed to version control.
