# Scaling to 800 Concurrent Users

This document analyzes CloudWise's expected behavior under 800 concurrent users accessing the platform simultaneously, distinguishing between verified behavior and free-tier architectural ceilings.

## Stateless Compute Layer

- Next.js Route Handlers hold no user session state in memory; authentication uses signed HTTP-only JWT cookies (`jose`).
- All cost, recommendation, elasticity, optimization, and break-even math executes purely in CPU memory against immutable constants in `src/config/cloudwise-rates.ts`. Zero database reads are required for `POST /api/estimate` or `POST /api/optimize`.
- Typical `estimateWorkload()` execution completes in sub-millisecond time in Node.js.

## Database Layer & Connection Pooling

- Scenario persistence uses Neon PostgreSQL with a pooled connection string (`pgbouncer=true` on the Neon pooler host).
- Indexes cover `User(email)`, `Scenario(ownerId, createdAt DESC)`, `Scenario(createdAt DESC)`, `ScenarioShare(token)`, `ScenarioShare(scenarioId)`, and `AuditLog(userId, createdAt DESC)`.
- Read-heavy share views fetch a precomputed `snapshotJson` column in a single indexed lookup.

## Protection & Rate Limiting

- Zod rejects malformed payloads immediately before calculations or DB access.
- A lightweight per-instance sliding-window limiter (`src/lib/security/rate-limit.ts`) throttles abusive bursts. Because serverless isolates do not share memory, distributed rate limiting would require an external KV store for production hardening.

## Honest Free-Tier Limitations

- **Vercel Hobby:** Subject to concurrent serverless execution limits, cold starts on infrequent routes, and monthly bandwidth/invocation quotas.
- **Neon Free:** Subject to compute scale-to-zero wake latency (~0.5–2s) and active connection pool ceilings. 800 simultaneous database *writes* would queue or trigger timeouts on the free tier; read-mostly calculation traffic (`POST /api/estimate`) scales substantially better.
- **Client-side AI:** Because Transformers.js executes in each user's browser, 800 simultaneous Copilot prompts impose zero inference load on CloudWise servers.

## Horizontal Scaling Path Beyond Free Tier

1. Upgrade to auto-scaling serverless concurrency + read replicas.
2. Add edge caching for public scenario snapshots.
3. Replace per-isolate rate limiting with a distributed Redis/Upstash limiter.
