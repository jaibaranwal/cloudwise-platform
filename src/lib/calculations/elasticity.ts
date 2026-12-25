import { CLOUDWISE_RATES, getEffectiveCapacityRps } from "@/config/cloudwise-rates";
import { formatHourLabel } from "./format";

export interface ElasticityHourPoint {
  hour: number;
  label: string;
  demandRps: number;
  requiredInstances: number;
  activeInstances: number;
  fixedPeakInstances: number;
  activeCapacityRps: number;
  effectiveCapacityRps: number;
  fixedPeakCapacityRps: number;
  unusedCapacityRps: number;
  dynamicHourlyCost: number;
  fixedHourlyCost: number;
  slaBreach: boolean;
  deficitRps: number;
}

export interface ElasticitySimulation {
  modelLabel: string;
  instanceCapacityRps: number;
  effectiveCapacityPerInstanceRps: number;
  hourlyRate: number;
  maxScaleUpStepPerHour: number | null;
  scaleUpDelayHours: number;
  peakRequiredInstances: number;
  peakDemandRps: number;
  avgDemandRps: number;
  minDemandRps: number;
  hours: ElasticityHourPoint[];
  /** Daily (24-hour) compute totals. */
  dailyDynamicComputeCost: number;
  dailyFixedPeakComputeCost: number;
  dailyMoneySaved: number;
  /** Monthly (30 days) compute totals. */
  monthlyDynamicComputeCost: number;
  monthlyFixedPeakComputeCost: number;
  monthlyMoneySaved: number;
  /** Capacity & waste metrics. */
  totalDemandRpsHours: number;
  totalDynamicEffectiveCapacityRpsHours: number;
  totalFixedEffectiveCapacityRpsHours: number;
  dynamicOverProvisionWastePercent: number;
  fixedOverProvisionWastePercent: number;
  /** SLA summary. */
  slaBreachHours: number[];
  slaBreachCount: number;
  slaCompliantPercent: number;
}

/**
 * Required instances for a given RPS using the official 70% utilization target:
 * instancesNeeded = max(1, ceil(requestsPerSecond / (instanceCapacity * 0.70)))
 */
export function calculateInstancesNeeded(
  requestsPerSecond: number,
  instanceCapacityRps: number
): number {
  const safeRps = Math.max(0, requestsPerSecond);
  const effectiveCapacity = getEffectiveCapacityRps(instanceCapacityRps);
  if (effectiveCapacity <= 0) return CLOUDWISE_RATES.minInstances;
  return Math.max(CLOUDWISE_RATES.minInstances, Math.ceil(safeRps / effectiveCapacity));
}

/**
 * Simulates 24-hour elastic provisioning with:
 * - Minimum 1 instance active at all times
 * - 1-hour scale-up delay (demand rise at hour t activates in hour t + 1)
 * - Optional maxScaleUpStepPerHour (set to 1 for PaaS one-instance-at-a-time scaling)
 * - Immediate scale-down at next hour boundary when required < active (documented assumption)
 */
export function simulateElasticity(params: {
  hourlyRps: number[];
  instanceCapacityRps: number;
  hourlyRate: number;
  modelLabel: string;
  maxScaleUpStepPerHour?: number | null;
}): ElasticitySimulation {
  const {
    hourlyRps,
    instanceCapacityRps,
    hourlyRate,
    modelLabel,
    maxScaleUpStepPerHour = null,
  } = params;

  const effectivePerInstance = getEffectiveCapacityRps(instanceCapacityRps);
  const requiredByHour = hourlyRps.map((rps) =>
    calculateInstancesNeeded(rps, instanceCapacityRps)
  );
  const peakRequiredInstances = Math.max(
    CLOUDWISE_RATES.minInstances,
    ...requiredByHour
  );

  // Start hour 0 provisioned for hour 0 demand (minimum 1 instance).
  let currentActive = Math.max(
    CLOUDWISE_RATES.minInstances,
    requiredByHour[0] ?? CLOUDWISE_RATES.minInstances
  );

  const hours: ElasticityHourPoint[] = [];
  const slaBreachHours: number[] = [];

  let dailyDynamicComputeCost = 0;
  let dailyFixedPeakComputeCost = 0;
  let totalDemandRpsHours = 0;
  let totalDynamicEffectiveCapacityRpsHours = 0;
  let totalFixedEffectiveCapacityRpsHours = 0;

  for (let hour = 0; hour < 24; hour++) {
    const demandRps = Math.max(0, hourlyRps[hour] ?? 0);
    const requiredInstances = requiredByHour[hour] ?? CLOUDWISE_RATES.minInstances;

    if (hour > 0) {
      // Scale decision was triggered at the end of hour - 1, taking effect now (1-hour delay).
      const prevRequired = requiredByHour[hour - 1] ?? CLOUDWISE_RATES.minInstances;
      if (prevRequired > currentActive) {
        const delta = prevRequired - currentActive;
        const step =
          maxScaleUpStepPerHour !== null
            ? Math.min(delta, maxScaleUpStepPerHour)
            : delta;
        currentActive = currentActive + step;
      } else if (prevRequired < currentActive) {
        // Scale down to the target required by the previous hour (never below minInstances).
        currentActive = Math.max(CLOUDWISE_RATES.minInstances, prevRequired);
      }
    }

    const activeInstances = Math.max(CLOUDWISE_RATES.minInstances, currentActive);
    const activeCapacityRps = activeInstances * instanceCapacityRps;
    const effectiveCapacityRps = activeInstances * effectivePerInstance;
    const fixedPeakCapacityRps = peakRequiredInstances * instanceCapacityRps;
    const fixedEffectiveCapacity = peakRequiredInstances * effectivePerInstance;
    const unusedCapacityRps = Math.max(0, effectiveCapacityRps - demandRps);

    // An SLA breach occurs when actual demand exceeds effective target capacity (or active < required).
    const slaBreach = activeInstances < requiredInstances || demandRps > effectiveCapacityRps;
    const deficitRps = Math.max(0, demandRps - effectiveCapacityRps);
    if (slaBreach) {
      slaBreachHours.push(hour);
    }

    const dynamicHourlyCost = activeInstances * hourlyRate;
    const fixedHourlyCost = peakRequiredInstances * hourlyRate;

    dailyDynamicComputeCost += dynamicHourlyCost;
    dailyFixedPeakComputeCost += fixedHourlyCost;
    totalDemandRpsHours += demandRps;
    totalDynamicEffectiveCapacityRpsHours += effectiveCapacityRps;
    totalFixedEffectiveCapacityRpsHours += fixedEffectiveCapacity;

    hours.push({
      hour,
      label: formatHourLabel(hour),
      demandRps,
      requiredInstances,
      activeInstances,
      fixedPeakInstances: peakRequiredInstances,
      activeCapacityRps,
      effectiveCapacityRps,
      fixedPeakCapacityRps,
      unusedCapacityRps,
      dynamicHourlyCost,
      fixedHourlyCost,
      slaBreach,
      deficitRps,
    });
  }

  const days = CLOUDWISE_RATES.daysPerMonth;
  const dailyMoneySaved = Math.max(0, dailyFixedPeakComputeCost - dailyDynamicComputeCost);
  const monthlyDynamicComputeCost = dailyDynamicComputeCost * days;
  const monthlyFixedPeakComputeCost = dailyFixedPeakComputeCost * days;
  const monthlyMoneySaved = dailyMoneySaved * days;

  const dynamicOverProvisionWastePercent =
    totalDynamicEffectiveCapacityRpsHours > 0
      ? Math.max(
          0,
          ((totalDynamicEffectiveCapacityRpsHours - totalDemandRpsHours) /
            totalDynamicEffectiveCapacityRpsHours) *
            100
        )
      : 0;

  const fixedOverProvisionWastePercent =
    totalFixedEffectiveCapacityRpsHours > 0
      ? Math.max(
          0,
          ((totalFixedEffectiveCapacityRpsHours - totalDemandRpsHours) /
            totalFixedEffectiveCapacityRpsHours) *
            100
        )
      : 0;

  const peakDemandRps = Math.max(0, ...hourlyRps);
  const minDemandRps = Math.min(...hourlyRps.map((v) => Math.max(0, v)));
  const avgDemandRps = totalDemandRpsHours / 24;
  const slaCompliantPercent = ((24 - slaBreachHours.length) / 24) * 100;

  return {
    modelLabel,
    instanceCapacityRps,
    effectiveCapacityPerInstanceRps: effectivePerInstance,
    hourlyRate,
    maxScaleUpStepPerHour,
    scaleUpDelayHours: CLOUDWISE_RATES.scaleUpDelayHours,
    peakRequiredInstances,
    peakDemandRps,
    avgDemandRps,
    minDemandRps,
    hours,
    dailyDynamicComputeCost,
    dailyFixedPeakComputeCost,
    dailyMoneySaved,
    monthlyDynamicComputeCost,
    monthlyFixedPeakComputeCost,
    monthlyMoneySaved,
    totalDemandRpsHours,
    totalDynamicEffectiveCapacityRpsHours,
    totalFixedEffectiveCapacityRpsHours,
    dynamicOverProvisionWastePercent,
    fixedOverProvisionWastePercent,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    slaCompliantPercent,
  };
}
