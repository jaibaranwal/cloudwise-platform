# Deployment Guide (₹0 Free-Tier Stack)

## 1. Neon PostgreSQL Free Setup

1. Sign in to Neon (Free tier — no credit card required).
2. Create a new project named `cloudwise-platform`.
3. Copy the **pooled** connection string into `DATABASE_URL` and the **direct** connection string into `DIRECT_URL`.
4. Run migrations:
   ```bash
   npx prisma db push
   ```

## 2. Vercel Hobby Deployment

1. Sign in to Vercel (Hobby plan — no credit card required).
2. Import the public GitHub repository `jaibaranwal/cloudwise-platform`.
3. Configure environment variables (see `.env.example`):
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `AUTH_SECRET` (generate with `openssl rand -base64 32`)
   - `NEXT_PUBLIC_APP_URL` (your deployed Vercel URL)
4. Deploy. Vercel automatically populates `VERCEL_GIT_COMMIT_SHA`, which `/health` exposes as `commit`.
5. Verify:
   - `GET /health` returns HTTP 200 with `roll_no: "2500321540074"`, `problem: 2`, and the deployed commit SHA.
   - `POST /api/estimate` returns full JSON calculations.
