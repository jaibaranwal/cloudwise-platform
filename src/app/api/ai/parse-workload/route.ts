import { NextResponse } from "next/server";
import { aiParseRequestSchema } from "@/lib/validation/workload";
import { extractWorkloadStructured } from "@/lib/ai/workload-parser";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai-parse:${ip}`, 45, 60_000);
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

  const parsed = aiParseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const extraction = extractWorkloadStructured(parsed.data.prompt);

  return NextResponse.json(
    {
      extraction,
      engine: "structured-fallback",
      modelId: null,
      notice:
        "Parsed with the deterministic server-side fallback extractor. For on-device neural inference, enable the local browser Transformers.js model in CloudWise Copilot.",
    },
    { status: 200 }
  );
}
