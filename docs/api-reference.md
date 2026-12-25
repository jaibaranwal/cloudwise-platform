# API Reference

Base URL: `NEXT_PUBLIC_APP_URL` (e.g., `http://localhost:3000`)

## `GET /health`

Returns service metadata and deployed Git commit SHA.

```json
{
  "status": "ok",
  "service": "cloudwise-platform",
  "roll_no": "2500321540074",
  "problem": 2,
  "commit": "<VERCEL_GIT_COMMIT_SHA>",
  "rate_card_version": "1.0.0",
  "timestamp": "2026-12-25T17:30:00.000Z"
}
```

## `POST /api/estimate`

Accepts a validated `WorkloadInput` JSON body and returns:
- `workload`
- `recommendation`
- `costs` (5 models, IaaS tier evaluations, simulations, assumptions)
- `optimizer` (mixed-plan optimal & top 5 alternatives)
- `breakEven` (48-month cash-flow series)

Returns `400` with Zod `issues[]` on invalid input, or `429` when rate-limited.

## `POST /api/optimize`

Runs the exhaustive mixed-plan optimizer and break-even analysis across On-Demand IaaS, Reserved IaaS, and PaaS.

## `POST /api/ai/parse-workload`

Accepts `{ "prompt": "..." }` and returns structured extracted fields from the deterministic server-side fallback parser. Never calls paid external APIs.

## Scenarios

- `GET /api/scenarios` — Lists owned and public scenarios. Never exposes `shareToken` for non-owned scenarios.
- `POST /api/scenarios` — **Auth required (`401` if unauthenticated).** Body `{ "workload": WorkloadInput, "isPublic"?: boolean }`. Defaults `isPublic` to `false` (private); generates a share token only when explicitly enabled.
- `GET /api/scenarios/:id?share=<token>` — Returns scenario snapshot if public, owned by requester, or presenting a valid share token. Never leaks `shareToken` to non-owners.
- `PATCH /api/scenarios/:id` — **Owner required (`401`/`403`).** Body `{ "isPublic": boolean }`. Creates or revokes share tokens explicitly.
- `DELETE /api/scenarios/:id` — Owner-authenticated deletion (`401` unauthenticated, `403` non-owner).
- `GET /api/scenarios/compare?a=<id>&b=<id>` — Returns two accessible scenario snapshots side by side.

## Authentication

- `POST /api/auth/register` — `{ name, email, password }`
- `POST /api/auth/login` — `{ email, password }`
- `POST /api/auth/logout` — Clears `cw_session` HTTP-only cookie.
- `GET /api/auth/me` — Returns `{ authenticated, user, databaseConfigured }`.
