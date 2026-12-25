import { NextResponse } from "next/server";
import { workloadInputSchema } from "@/lib/validation/workload";
import {
  calculateBreakEven,
  calculateCostComparison,
  optimizeMixedPlan,
} from "@/lib/calculations";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`optimize:${ip}`, 60, 60_000);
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
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const costs = calculateCostComparison(parsed.data);
  const optimizer = optimizeMixedPlan(parsed.data, costs);
  const breakEven = {
    onDemand: calculateBreakEven(costs, "iaas_on_demand", 48),
    reserved: calculateBreakEven(costs, "iaas_reserved", 48),
    paas: calculateBreakEven(costs, "paas", 48),
  };

  return NextResponse.json({ optimizer, breakEven }, { status: 200 });
}
