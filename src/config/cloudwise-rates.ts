/**
 * Centralized CloudWise Benchmark Rate Card
 *
 * All monetary figures are denominated in INR (₹).
 * These rates are fixed benchmark parameters used consistently across
 * cost estimation, elasticity simulation, mixed-plan optimization,
 * and break-even analysis. Never mix external cloud market rates here.
 */

export const CLOUDWISE_RATES = {
  currency: "INR",
  currencySymbol: "₹",

  /** Target utilization threshold used for instance sizing (70%). */
  targetUtilization: 0.7,

  /** Minimum active instances regardless of traffic (even at 0 RPS). */
  minInstances: 1,

  /** Hours before newly triggered instances become active. */
  scaleUpDelayHours: 1,

  /** Standard monthly billing period. */
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720, // 30 * 24

  /** IaaS compute instance tiers. */
  iaas: {
    small: {
      id: "small" as const,
      label: "IaaS Small",
      hourlyRate: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium" as const,
      label: "IaaS Medium",
      hourlyRate: 8,
      capacityRps: 200,
    },
    large: {
      id: "large" as const,
      label: "IaaS Large",
      hourlyRate: 16,
      capacityRps: 400,
    },
    /** Reserved commitment discount applied across all 720 hours. */
    reservedDiscountRate: 0.4,
    reservedMultiplier: 0.6,
  },

  /** PaaS managed runtime instance. */
  paas: {
    label: "PaaS App Instance",
    hourlyRate: 6,
    capacityRps: 150,
    /** PaaS may add at most one instance per hour during scale-up. */
    maxScaleUpStepPerHour: 1,
  },

  /** SaaS subscription model (unlimited compute capacity). */
  saas: {
    label: "SaaS Per-User Plan",
    monthlyRatePerUser: 150,
  },

  /** On-premise server hardware benchmark. */
  onPremise: {
    label: "On-Premise Server",
    upfrontCostPerServer: 240_000,
    amortizationMonths: 36,
    monthlyUpkeepPerServer: 3_000,
    capacityRpsPerServer: 400,
  },

  /** Shared storage rate across cloud models. */
  storage: {
    monthlyRatePerGb: 2,
  },

  /** Shared outgoing data transfer rate across cloud models. */
  transfer: {
    ratePerGb: 5,
  },

  /** Metadata for submission and health verification. */
  metadata: {
    rollNo: "2500321540074",
    problem: 2,
    variantSuffix: 74,
    rateCardVersion: "1.0.0",
  },
} as const;

export type IaasTierId = keyof typeof CLOUDWISE_RATES.iaas & ("small" | "medium" | "large");

export const IAAS_TIERS = [
  CLOUDWISE_RATES.iaas.small,
  CLOUDWISE_RATES.iaas.medium,
  CLOUDWISE_RATES.iaas.large,
] as const;

export function getEffectiveCapacityRps(rawCapacityRps: number): number {
  return rawCapacityRps * CLOUDWISE_RATES.targetUtilization;
}
