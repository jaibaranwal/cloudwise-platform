# CloudWise Technical Architecture

CloudWise uses a single-deployment serverless full-stack architecture built on Next.js App Router, TypeScript strict mode, Tailwind CSS, Prisma ORM, and Neon PostgreSQL Free.

## High-Level Component Flow

```mermaid
flowchart LR
  User["Browser Client (CloudWise Aurora UI)"]
  Copilot["CloudWise Copilot (Transformers.js WebGPU/WASM)"]
  API["Next.js App Router & Route Handlers (Vercel Hobby)"]
  Engine["Deterministic Calculation & Decision Engine"]
  DB["Neon PostgreSQL Free (Pooled)"]

  User -->|"Configure Workload"| API
  User -->|"Natural Language Prompt"| Copilot
  Copilot -->|"Structured JSON (User Approval)"| User
  API --> Engine
  Engine -->|"Costs, Elasticity, Optimizer, Rules"| API
  API -->|"Prisma Parameterized Queries"| DB
```

## Key Architectural Decisions

1. **Zero Separate Backend Server:** All REST endpoints live in Next.js Route Handlers under `src/app/api/*` and `src/app/health/route.ts`, minimizing cold-start surface and deployment complexity.
2. **Deterministic Authority:** Recommendation logic (`src/lib/calculations/recommendations.ts`) and cost/elasticity calculations (`src/lib/calculations/*.ts`) execute strictly without AI involvement. CloudWise Copilot only proposes structured form fields for explicit user confirmation.
3. **Browser-Local AI:** `@huggingface/transformers` runs `Xenova/flan-t5-small` lazily in the browser (WebGPU preferred, WASM fallback) with a transparent structured fallback extractor.
4. **Centralized Rate Card:** `src/config/cloudwise-rates.ts` is the sole source of truth for pricing, utilization, delay, and amortization parameters.
5. **Security Boundaries:** Zod validates every API input; passwords use `bcryptjs` (cost 12); sessions use `jose` HS256 HTTP-only `SameSite=Lax` cookies; public sharing relies on 144-bit random `base64url` tokens.
