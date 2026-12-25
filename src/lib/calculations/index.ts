import type { WorkloadInput } from "@/lib/validation/workload";
import { recommendArchitecture, type RecommendationResult } from "./recommendations";
import { calculateCostComparison, type CostComparisonResult } from "./costs";
import {
  calculateBreakEven,
  optimizeMixedPlan,
  type BreakEvenAnalysis,
  type MixedPlanOptimizationResult,
} from "./optimizer";
import { CLOUDWISE_RATES } from "@/config/cloudwise-rates";

export interface EstimateResponse {
  workload: WorkloadInput;
  recommendation: RecommendationResult;
  costs: CostComparisonResult;
  optimizer: MixedPlanOptimizationResult;
  breakEven: BreakEvenAnalysis;
  rateCardVersion: string;
  calculatedAt: string;
}

export function estimateWorkload(workload: WorkloadInput): EstimateResponse {
  const recommendation = recommendArchitecture(workload);
  const costs = calculateCostComparison(workload);
  const optimizer = optimizeMixedPlan(workload, costs);

  // Use the recommended cloud model (or least-cost IaaS) for break-even cash-flow chart.
  const breakEvenModelId =
    recommendation.serviceModel === "PaaS"
      ? "paas"
      : recommendation.serviceModel === "SaaS"
        ? "saas"
        : "iaas_on_demand";
  const breakEven = calculateBreakEven(costs, breakEvenModelId, 48);

  return {
    workload,
    recommendation,
    costs,
    optimizer,
    breakEven,
    rateCardVersion: CLOUDWISE_RATES.metadata.rateCardVersion,
    calculatedAt: new Date().toISOString(),
  };
}

export * from "./format";
export * from "./recommendations";
export * from "./elasticity";
export * from "./costs";
export * from "./optimizer";
