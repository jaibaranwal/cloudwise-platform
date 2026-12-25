import { NextResponse } from "next/server";
import { CLOUDWISE_RATES } from "@/config/cloudwise-rates";

export const dynamic = "force-dynamic";

export async function GET() {
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    "local-dev";

  return NextResponse.json(
    {
      status: "ok",
      service: "cloudwise-platform",
      roll_no: CLOUDWISE_RATES.metadata.rollNo,
      problem: CLOUDWISE_RATES.metadata.problem,
      commit,
      rate_card_version: CLOUDWISE_RATES.metadata.rateCardVersion,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
