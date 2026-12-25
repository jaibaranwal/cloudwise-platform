import {
  partialWorkloadExtractionSchema,
  type PartialWorkloadExtraction,
} from "@/lib/validation/workload";

export interface ParseWorkloadOutput {
  extraction: PartialWorkloadExtraction;
  engine: "local-transformer" | "structured-fallback";
  modelId: string | null;
  notice: string;
}

/**
 * Deterministic rule-based parser used as a transparent fallback when the
 * browser-side Transformers.js model is unavailable, offline, or when called
 * via POST /api/ai/parse-workload. Never fabricates missing fields.
 */
export function extractWorkloadStructured(prompt: string): PartialWorkloadExtraction {
  const lower = prompt.toLowerCase();
  const missingFields: string[] = [];

  // Extract users (e.g., "5,000 customers", "2000 users", "12k users")
  let users: number | undefined;
  const userMatch = lower.match(
    /(\d[\d,\.]*)\s*(k|thousand|m|million)?\s*(?:active\s+)?(?:users?|customers?|employees?|members?|visitors?|readers?)/i
  );
  if (userMatch) {
    const rawNum = parseFloat(userMatch[1]!.replace(/,/g, ""));
    const suffix = userMatch[2]?.toLowerCase();
    const mult =
      suffix === "k" || suffix === "thousand"
        ? 1_000
        : suffix === "m" || suffix === "million"
          ? 1_000_000
          : 1;
    if (Number.isFinite(rawNum) && rawNum > 0) {
      users = Math.round(rawNum * mult);
    }
  } else {
    missingFields.push("users");
  }

  // Extract storage in GB / TB
  let storageGb: number | undefined;
  const storageMatch = lower.match(/(\d[\d,\.]*)\s*(tb|gb)\s*(?:of\s+)?storage/i);
  if (storageMatch) {
    const val = parseFloat(storageMatch[1]!.replace(/,/g, ""));
    const unit = storageMatch[2]!.toLowerCase();
    if (Number.isFinite(val) && val >= 0) {
      storageGb = Math.round(unit === "tb" ? val * 1000 : val);
    }
  } else {
    missingFields.push("storageGb");
  }

  // Extract egress / transfer in GB / TB
  let egressGb: number | undefined;
  const egressMatch = lower.match(
    /(\d[\d,\.]*)\s*(tb|gb)\s*(?:of\s+)?(?:egress|bandwidth|data transfer|transfer|outgoing)/i
  );
  if (egressMatch) {
    const val = parseFloat(egressMatch[1]!.replace(/,/g, ""));
    const unit = egressMatch[2]!.toLowerCase();
    if (Number.isFinite(val) && val >= 0) {
      egressGb = Math.round(unit === "tb" ? val * 1000 : val);
    }
  } else {
    missingFields.push("egressGb");
  }

  // Detect OS control requirement
  let requiresOsControl: boolean | undefined;
  if (
    /no\s+(?:requirement\s+for\s+|need\s+for\s+)?(?:os|operating system)|without\s+(?:os|operating system)|don'?t\s+need\s+(?:os|operating system)/i.test(
      lower
    )
  ) {
    requiresOsControl = false;
  } else if (
    /(?:need|require|requires|must\s+have|full)\s+(?:os|operating system|kernel|root)\s*(?:level\s*)?(?:control|access)?/i.test(
      lower
    )
  ) {
    requiresOsControl = true;
  } else {
    missingFields.push("requiresOsControl");
  }

  // Detect on-site / data residency requirement
  let dataMustStayOnPrem: boolean | undefined;
  if (
    /(?:must\s+stay|keep\s+data|data\s+residency|on[- ]?site|on[- ]?prem(?:ise)?|on[- ]?campus|private\s+only)/i.test(
      lower
    ) &&
    !/no\s+(?:on[- ]?site|on[- ]?prem|data\s+residency)/i.test(lower)
  ) {
    dataMustStayOnPrem = true;
  } else if (/public\s+cloud|anywhere|no\s+residency/i.test(lower)) {
    dataMustStayOnPrem = false;
  }

  // Detect app type
  let appType: "custom" | "ready_made" | undefined;
  if (/ready[- ]?(?:made|to[- ]?use)|turnkey|off[- ]?the[- ]?shelf|saas\s+tool|crm|email\s+suite/i.test(lower)) {
    appType = "ready_made";
  } else if (/build|custom|app(?:lication)?|platform|portal|api|storefront|delivery/i.test(lower)) {
    appType = "custom";
  }

  // Detect managed runtime preference
  let prefersManagedRuntime: boolean | undefined;
  if (/managed\s+runtime|serverless|paas|no\s+ops|minimal\s+ops/i.test(lower)) {
    prefersManagedRuntime = true;
  } else if (requiresOsControl === true || /unmanaged|self[- ]?managed\s+vm/i.test(lower)) {
    prefersManagedRuntime = false;
  } else if (requiresOsControl === false && appType === "custom") {
    prefersManagedRuntime = true;
  }

  // Detect shared community governance
  let sharedCommunityGovernance: boolean | undefined;
  if (/community|consortium|shared\s+governance|multi[- ]?org/i.test(lower)) {
    sharedCommunityGovernance = true;
  }

  // Suggest an example traffic template based on domain keywords
  let templateId: string | undefined;
  let name: string | undefined;
  if (/food\s+delivery|restaurant|meal|dinner/i.test(lower)) {
    templateId = "food-delivery";
    name = "Food Delivery Workload";
  } else if (/e[- ]?commerce|shop|store|retail|checkout/i.test(lower)) {
    templateId = "ecommerce";
    name = "E-Commerce Storefront";
  } else if (/erp|enterprise\s+resource|finance\s+system|payroll/i.test(lower)) {
    templateId = "enterprise-erp";
    name = "Enterprise ERP Workload";
  } else if (/media|stream|content|video|news|publishing/i.test(lower)) {
    templateId = "content-platform";
    name = "Media Content Platform";
  } else if (/saas|workspace|collaboration|crm/i.test(lower)) {
    templateId = "saas-app";
    name = "B2B SaaS Workspace";
  }

  // Traffic hint extraction
  let trafficHint: string | undefined;
  if (/dinner|evening|lunch|spike|peak|burst/i.test(lower)) {
    trafficHint = "Peak burst traffic profile detected";
  } else if (/steady|uniform|constant|office\s+hours/i.test(lower)) {
    trafficHint = "Steady daytime traffic profile detected";
  } else {
    missingFields.push("hourlyRps");
  }

  const parsedFieldsCount = [users, storageGb, egressGb, requiresOsControl, templateId].filter(
    (v) => v !== undefined
  ).length;
  const confidence = Math.min(0.92, 0.25 + parsedFieldsCount * 0.14);

  return partialWorkloadExtractionSchema.parse({
    name,
    users,
    storageGb,
    egressGb,
    requiresOsControl,
    dataMustStayOnPrem,
    appType,
    prefersManagedRuntime,
    sharedCommunityGovernance,
    templateId,
    trafficHint,
    missingFields,
    confidence,
  });
}

/**
 * Attempts to extract a JSON object from raw LLM text output and validate it
 * strictly with Zod.
 */
export function parseJsonFromModelText(rawText: string): PartialWorkloadExtraction | null {
  try {
    const start = rawText.indexOf("{");
    const end = rawText.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) return null;
    const candidate = JSON.parse(rawText.slice(start, end + 1));
    const result = partialWorkloadExtractionSchema.safeParse(candidate);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
