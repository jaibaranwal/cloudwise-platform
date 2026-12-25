import { NextResponse } from "next/server";
import { CLOUDWISE_RATES } from "@/config/cloudwise-rates";

export const dynamic = "force-dynamic";

export async function GET() {
  const rawCommit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    "";

  const commit = rawCommit.trim();
  const isProduction =
    process.env.VERCEL === "1" || process.env.NODE_ENV === "production";

  if (!commit && isProduction) {
    return NextResponse.json(
      {
        status: "misconfigured",
        error:
          "Deployment commit SHA is missing in production. Ensure VERCEL_GIT_COMMIT_SHA (System Environment Variables) or GIT_COMMIT_SHA is enabled.",
        service: "cloudwise-platform",
        roll_no: CLOUDWISE_RATES.metadata.rollNo,
        problem: CLOUDWISE_RATES.metadata.problem,
        commit: null,
        rate_card_version: CLOUDWISE_RATES.metadata.rateCardVersion,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      status: "ok",
      service: "cloudwise-platform",
      roll_no: CLOUDWISE_RATES.metadata.rollNo,
      problem: CLOUDWISE_RATES.metadata.problem,
      commit: commit || "local-development",
      rate_card_version: CLOUDWISE_RATES.metadata.rateCardVersion,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
