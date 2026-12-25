import { z } from "zod";

export const hourlyRpsSchema = z
  .array(
    z
      .number({ invalid_type_error: "Hourly RPS must be a number" })
      .finite("Hourly RPS must be finite")
      .min(0, "Hourly RPS cannot be negative")
      .max(1_000_000, "Hourly RPS exceeds supported ceiling (1,000,000)")
  )
  .length(24, "Traffic profile must contain exactly 24 hourly RPS values (00:00–23:00)");

export const workloadInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workload name must be at least 2 characters")
    .max(120, "Workload name must be 120 characters or fewer"),
  description: z.string().trim().max(500).optional(),
  users: z
    .number({ invalid_type_error: "Users must be a number" })
    .int("Users must be a whole number")
    .min(1, "Users must be at least 1")
    .max(100_000_000, "Users exceeds supported ceiling (100,000,000)"),
  hourlyRps: hourlyRpsSchema,
  storageGb: z
    .number({ invalid_type_error: "Storage must be a number" })
    .finite()
    .min(0, "Storage cannot be negative")
    .max(10_000_000, "Storage exceeds supported ceiling (10,000,000 GB)"),
  egressGb: z
    .number({ invalid_type_error: "Outgoing transfer must be a number" })
    .finite()
    .min(0, "Outgoing transfer cannot be negative")
    .max(10_000_000, "Outgoing transfer exceeds supported ceiling (10,000,000 GB)"),
  requiresOsControl: z.boolean(),
  dataMustStayOnPrem: z.boolean(),
  appType: z.enum(["custom", "ready_made"]).default("custom"),
  prefersManagedRuntime: z.boolean().default(true),
  needsExternalCloudConnectivity: z.boolean().default(true),
  sharedCommunityGovernance: z.boolean().default(false),
  templateId: z.string().max(64).optional(),
});

export type WorkloadInput = z.infer<typeof workloadInputSchema>;

/** Partial extraction schema returned by the AI Copilot (strictly validated). */
export const partialWorkloadExtractionSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  users: z.number().int().min(1).max(100_000_000).optional(),
  storageGb: z.number().finite().min(0).max(10_000_000).optional(),
  egressGb: z.number().finite().min(0).max(10_000_000).optional(),
  requiresOsControl: z.boolean().optional(),
  dataMustStayOnPrem: z.boolean().optional(),
  appType: z.enum(["custom", "ready_made"]).optional(),
  prefersManagedRuntime: z.boolean().optional(),
  needsExternalCloudConnectivity: z.boolean().optional(),
  sharedCommunityGovernance: z.boolean().optional(),
  templateId: z.string().max(64).optional(),
  trafficHint: z.string().max(120).optional(),
  missingFields: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.5),
});

export type PartialWorkloadExtraction = z.infer<typeof partialWorkloadExtractionSchema>;

export const saveScenarioSchema = z.object({
  workload: workloadInputSchema,
  isPublic: z.boolean().default(false),
});

export const updateScenarioVisibilitySchema = z.object({
  isPublic: z.boolean(),
});

export const authRegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const authLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});

export const aiParseRequestSchema = z.object({
  prompt: z.string().trim().min(3, "Describe your workload in a few words").max(1000),
});
