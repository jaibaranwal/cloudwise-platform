import { NextResponse } from "next/server";
import { workloadInputSchema } from "@/lib/validation/workload";
import { estimateWorkload } from "@/lib/calculations";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`estimate:${ip}`, 90, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please try again shortly." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const result = estimateWorkload(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("Estimate calculation error:", err);
    return NextResponse.json(
      { error: "Failed to calculate workload estimate." },
      { status: 500 }
    );
  }
}
