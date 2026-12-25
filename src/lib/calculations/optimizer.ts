import { CLOUDWISE_RATES, IAAS_TIERS, type IaasTierId } from "@/config/cloudwise-rates";
import type { WorkloadInput } from "@/lib/validation/workload";
import { calculateInstancesNeeded } from "./elasticity";
import type { CostComparisonResult } from "./costs";

export interface MixedPlanCandidate {
  tierId: IaasTierId;
  tierLabel: string;
  hourlyRate: number;
  reservedBaseInstances: number;
  peakRequiredInstances: number;
  reservedComputeMonthly: number;
  onDemandBurstComputeMonthly: number;
  totalComputeMonthly: number;
  storageMonthly: number;
  transferMonthly: number;
  totalMonthly: number;
  slaBreachHours: number;
  savingsVsOnDemandMonthly: number;
  savingsVsOnDemandPercent: number;
}

export interface MixedPlanOptimizationResult {
  /** Lowest-cost candidate satisfying strictly zero SLA-breach hours. */
  optimal: MixedPlanCandidate;
  /** Cheaper candidates that incur >= 1 SLA breach hour (shown separately as trade-offs). */
  cheaperTradeOffs: MixedPlanCandidate[];
  baselineOnDemandTotalMonthly: number;
  baselineReservedTotalMonthly: number;
  candidatesEvaluated: number;
  /** Top zero-SLA alternatives ordered by total monthly cost. */
  topAlternatives: MixedPlanCandidate[];
}

/**
 * Exhaustive optimization over the finite rate-card search space:
 * Evaluates every IaaS tier (Small, Medium, Large) and every reserved base count
 * from 0 up to that tier's peak required instances.
 *
 * Primary selection: lowest-cost candidate with ZERO SLA-breach hours.
 * Any cheaper candidates with SLA breaches are returned separately under
 * `cheaperTradeOffs` so lag trade-offs are transparent and never silently selected.
 *
 * Reserved instances remain committed for all 720 hours/month @ 40% discount.
 * On-demand burst instances above the reserved floor follow the 1-hour scale-up delay.
 */
export function optimizeMixedPlan(
  workload: WorkloadInput,
  costComparison: CostComparisonResult
): MixedPlanOptimizationResult {
  const storageMonthly = costComparison.storageMonthly;
  const transferMonthly = costComparison.transferMonthly;
  const days = CLOUDWISE_RATES.daysPerMonth;
  const hoursPerMonth = CLOUDWISE_RATES.hoursPerMonth;

  const onDemandRow = costComparison.models.find((m) => m.id === "iaas_on_demand")!;
  const reservedRow = costComparison.models.find((m) => m.id === "iaas_reserved")!;

  const candidates: MixedPlanCandidate[] = [];

  for (const tier of IAAS_TIERS) {
    const requiredByHour = workload.hourlyRps.map((rps) =>
      calculateInstancesNeeded(rps, tier.capacityRps)
    );
    const peakRequired = Math.max(CLOUDWISE_RATES.minInstances, ...requiredByHour);

    for (let reservedBase = 0; reservedBase <= peakRequired; reservedBase++) {
      // Simulate total active instances with floor = max(minInstances, reservedBase).
      const floor = Math.max(CLOUDWISE_RATES.minInstances, reservedBase);
      let activeTotal = Math.max(floor, requiredByHour[0] ?? floor);
      let dailyOnDemandBurstHours = 0;
      let slaBreachHours = 0;

      for (let hour = 0; hour < 24; hour++) {
        const req = requiredByHour[hour] ?? CLOUDWISE_RATES.minInstances;
        if (hour > 0) {
          const prevReq = requiredByHour[hour - 1] ?? CLOUDWISE_RATES.minInstances;
          activeTotal = Math.max(floor, prevReq);
        }
        if (activeTotal < req) {
          slaBreachHours++;
        }
        // Only instances above reservedBase are billed at on-demand hourly rate.
        const burstInstances = Math.max(0, activeTotal - reservedBase);
        dailyOnDemandBurstHours += burstInstances;
      }

      const reservedComputeMonthly =
        reservedBase * tier.hourlyRate * CLOUDWISE_RATES.iaas.reservedMultiplier * hoursPerMonth;
      const onDemandBurstComputeMonthly = dailyOnDemandBurstHours * days * tier.hourlyRate;
      const totalComputeMonthly = reservedComputeMonthly + onDemandBurstComputeMonthly;
      const totalMonthly = totalComputeMonthly + storageMonthly + transferMonthly;
      const savingsVsOnDemandMonthly = onDemandRow.totalMonthly - totalMonthly;
      const savingsVsOnDemandPercent =
        onDemandRow.totalMonthly > 0
          ? (savingsVsOnDemandMonthly / onDemandRow.totalMonthly) * 100
          : 0;

      candidates.push({
        tierId: tier.id,
        tierLabel: tier.label,
        hourlyRate: tier.hourlyRate,
        reservedBaseInstances: reservedBase,
        peakRequiredInstances: peakRequired,
        reservedComputeMonthly,
        onDemandBurstComputeMonthly,
        totalComputeMonthly,
        storageMonthly,
        transferMonthly,
        totalMonthly,
        slaBreachHours,
        savingsVsOnDemandMonthly,
        savingsVsOnDemandPercent,
      });
    }
  }

  const compareByCostThenSla = (a: MixedPlanCandidate, b: MixedPlanCandidate) => {
    if (Math.abs(a.totalMonthly - b.totalMonthly) > 0.01) {
      return a.totalMonthly - b.totalMonthly;
    }
    return a.slaBreachHours - b.slaBreachHours;
  };

  // Primary optimal MUST satisfy zero SLA-breach hours.
  const zeroSlaCandidates = candidates
    .filter((c) => c.slaBreachHours === 0)
    .sort(compareByCostThenSla);

  const optimal = zeroSlaCandidates[0] ?? candidates.sort(compareByCostThenSla)[0]!;

  // Show any cheaper candidates that incur SLA breaches separately as trade-offs.
  const cheaperTradeOffs = candidates
    .filter(
      (c) =>
        c.slaBreachHours > 0 && c.totalMonthly + 0.01 < optimal.totalMonthly
    )
    .sort(compareByCostThenSla)
    .slice(0, 5);

  return {
    optimal,
    cheaperTradeOffs,
    baselineOnDemandTotalMonthly: onDemandRow.totalMonthly,
    baselineReservedTotalMonthly: reservedRow.totalMonthly,
    candidatesEvaluated: candidates.length,
    topAlternatives: zeroSlaCandidates.slice(0, 5),
  };
}

export interface BreakEvenPoint {
  month: number;
  label: string;
  onPremiseCumulativeCash: number;
  cloudCumulativeCash: number;
  difference: number; // positive = cloud is cheaper cumulatively
}

export interface BreakEvenAnalysis {
  horizonMonths: number;
  cloudModelLabel: string;
  cloudMonthlyCost: number;
  onPremiseUpfrontCash: number;
  onPremiseMonthlyUpkeep: number;
  onPremiseServerCount: number;
  breakEvenMonth: number | null;
  statusMessage: string;
  series: BreakEvenPoint[];
}

/**
 * Cash-flow break-even analysis comparing cumulative cash spent:
 * - On-Premise: Month 0 starts at upfront hardware cash outlay, then adds monthly upkeep.
 * - Cloud: Month 0 starts at ₹0, then adds the selected cloud model's monthly total.
 * Strictly separates cash-flow break-even from accounting amortization.
 */
export function calculateBreakEven(
  costComparison: CostComparisonResult,
  cloudModelId: "iaas_on_demand" | "iaas_reserved" | "paas" | "saas" = "iaas_on_demand",
  horizonMonths = 48
): BreakEvenAnalysis {
  const cloudModel =
    costComparison.models.find((m) => m.id === cloudModelId) ?? costComparison.models[0]!;
  const upfrontCash = costComparison.onPremise.upfrontHardwareTotal;
  const upkeepMonthly = costComparison.onPremise.monthlyUpkeepTotal;
  const cloudMonthly = cloudModel.totalMonthly;

  const series: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 0; month <= horizonMonths; month++) {
    const onPremiseCumulativeCash = upfrontCash + month * upkeepMonthly;
    const cloudCumulativeCash = month * cloudMonthly;

    if (breakEvenMonth === null && month > 0 && cloudCumulativeCash >= onPremiseCumulativeCash) {
      breakEvenMonth = month;
    }

    series.push({
      month,
      label: `M${month}`,
      onPremiseCumulativeCash,
      cloudCumulativeCash,
      difference: onPremiseCumulativeCash - cloudCumulativeCash,
    });
  }

  let statusMessage: string;
  if (cloudMonthly <= upkeepMonthly) {
    statusMessage = `${cloudModel.label} remains less expensive than on-premise cash upkeep indefinitely; no break-even point exists.`;
  } else if (breakEvenMonth !== null) {
    statusMessage = `On-premise cumulative cash outlay matches ${cloudModel.label} in month ${breakEvenMonth}.`;
  } else {
    const exactMonth = Math.ceil(upfrontCash / (cloudMonthly - upkeepMonthly));
    statusMessage = `${cloudModel.label} remains cheaper throughout the ${horizonMonths}-month horizon. Theoretical cash break-even is around month ${exactMonth}.`;
  }

  return {
    horizonMonths,
    cloudModelLabel: cloudModel.label,
    cloudMonthlyCost: cloudMonthly,
    onPremiseUpfrontCash: upfrontCash,
    onPremiseMonthlyUpkeep: upkeepMonthly,
    onPremiseServerCount: costComparison.onPremise.serverCount,
    breakEvenMonth,
    statusMessage,
    series,
  };
}
