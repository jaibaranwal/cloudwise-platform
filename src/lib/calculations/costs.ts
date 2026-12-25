import { CLOUDWISE_RATES, IAAS_TIERS, type IaasTierId } from "@/config/cloudwise-rates";
import type { WorkloadInput } from "@/lib/validation/workload";
import {
  calculateInstancesNeeded,
  simulateElasticity,
  type ElasticitySimulation,
} from "./elasticity";

export interface CostBreakdownItem {
  id:
    | "iaas_on_demand"
    | "iaas_reserved"
    | "paas"
    | "saas"
    | "on_premise";
  label: string;
  configurationDetail: string;
  computeMonthly: number;
  storageMonthly: number;
  transferMonthly: number;
  totalMonthly: number;
  slaBreachHours: number;
  notes: string;
}

export interface IaasTierEvaluation {
  tierId: IaasTierId;
  label: string;
  hourlyRate: number;
  capacityRps: number;
  peakInstances: number;
  onDemandComputeMonthly: number;
  reservedComputeMonthly: number;
  simulation: ElasticitySimulation;
}

export interface CostComparisonResult {
  /** Shared monthly storage & outgoing transfer charges (cloud models). */
  storageMonthly: number;
  transferMonthly: number;
  /** All 3 IaaS tiers evaluated for transparency. */
  iaasTierEvaluations: IaasTierEvaluation[];
  selectedOnDemandTier: IaasTierId;
  selectedReservedTier: IaasTierId;
  /** The 5 canonical comparison rows. */
  models: CostBreakdownItem[];
  lowestCostModel: CostBreakdownItem;
  /** Detailed on-premise cash-flow parameters (never confused with amortization). */
  onPremise: {
    serverCount: number;
    capacityPerServerRps: number;
    upfrontHardwareTotal: number;
    monthlyAmortizedHardware: number;
    monthlyUpkeepTotal: number;
    monthlyTotal: number;
    amortizationMonths: number;
  };
  /** Simulations for charts & Elasticity Lab. */
  simulations: {
    iaasBestOnDemand: ElasticitySimulation;
    paas: ElasticitySimulation;
    iaasByTier: Record<IaasTierId, ElasticitySimulation>;
  };
  assumptions: string[];
}

export function calculateCostComparison(workload: WorkloadInput): CostComparisonResult {
  const storageMonthly = workload.storageGb * CLOUDWISE_RATES.storage.monthlyRatePerGb;
  const transferMonthly = workload.egressGb * CLOUDWISE_RATES.transfer.ratePerGb;

  // Evaluate all 3 IaaS tiers for both On-Demand (dynamic elastic) and Reserved (720h peak commitment).
  const iaasTierEvaluations: IaasTierEvaluation[] = IAAS_TIERS.map((tier) => {
    const simulation = simulateElasticity({
      hourlyRps: workload.hourlyRps,
      instanceCapacityRps: tier.capacityRps,
      hourlyRate: tier.hourlyRate,
      modelLabel: `${tier.label} (On-Demand)`,
      maxScaleUpStepPerHour: null,
    });

    const peakInstances = simulation.peakRequiredInstances;
    const onDemandComputeMonthly = simulation.monthlyDynamicComputeCost;
    const reservedComputeMonthly =
      peakInstances *
      tier.hourlyRate *
      CLOUDWISE_RATES.iaas.reservedMultiplier *
      CLOUDWISE_RATES.hoursPerMonth;

    return {
      tierId: tier.id,
      label: tier.label,
      hourlyRate: tier.hourlyRate,
      capacityRps: tier.capacityRps,
      peakInstances,
      onDemandComputeMonthly,
      reservedComputeMonthly,
      simulation,
    };
  });

  // Select least-cost valid IaaS tier for On-Demand and Reserved separately.
  const bestOnDemand = iaasTierEvaluations.reduce((best, curr) =>
    curr.onDemandComputeMonthly < best.onDemandComputeMonthly ? curr : best
  );
  const bestReserved = iaasTierEvaluations.reduce((best, curr) =>
    curr.reservedComputeMonthly < best.reservedComputeMonthly ? curr : best
  );

  // PaaS simulation with mandatory one-instance-at-a-time scaling.
  const paasSimulation = simulateElasticity({
    hourlyRps: workload.hourlyRps,
    instanceCapacityRps: CLOUDWISE_RATES.paas.capacityRps,
    hourlyRate: CLOUDWISE_RATES.paas.hourlyRate,
    modelLabel: CLOUDWISE_RATES.paas.label,
    maxScaleUpStepPerHour: CLOUDWISE_RATES.paas.maxScaleUpStepPerHour,
  });

  // SaaS: ₹150/user/month, unlimited compute capacity (no instance scaling breaches).
  const saasComputeMonthly = workload.users * CLOUDWISE_RATES.saas.monthlyRatePerUser;

  // On-Premise: servers sized to peak RPS at 400 RPS @ 70% utilization.
  const peakRps = Math.max(0, ...workload.hourlyRps);
  const onPremServers = calculateInstancesNeeded(
    peakRps,
    CLOUDWISE_RATES.onPremise.capacityRpsPerServer
  );
  const upfrontHardwareTotal =
    onPremServers * CLOUDWISE_RATES.onPremise.upfrontCostPerServer;
  const monthlyAmortizedHardware =
    upfrontHardwareTotal / CLOUDWISE_RATES.onPremise.amortizationMonths;
  const monthlyUpkeepTotal =
    onPremServers * CLOUDWISE_RATES.onPremise.monthlyUpkeepPerServer;
  const onPremMonthlyTotal = monthlyAmortizedHardware + monthlyUpkeepTotal;

  const models: CostBreakdownItem[] = [
    {
      id: "iaas_on_demand",
      label: "On-Demand IaaS",
      configurationDetail: `${bestOnDemand.label} (up to ${bestOnDemand.peakInstances} inst., elastic)`,
      computeMonthly: bestOnDemand.onDemandComputeMonthly,
      storageMonthly,
      transferMonthly,
      totalMonthly: bestOnDemand.onDemandComputeMonthly + storageMonthly + transferMonthly,
      slaBreachHours: bestOnDemand.simulation.slaBreachCount,
      notes: `Least-cost tier across Small/Medium/Large. 24-hour elastic profile repeated 30 days.`,
    },
    {
      id: "iaas_reserved",
      label: "Reserved IaaS",
      configurationDetail: `${bestReserved.label} (${bestReserved.peakInstances} inst., 720h @ 40% off)`,
      computeMonthly: bestReserved.reservedComputeMonthly,
      storageMonthly,
      transferMonthly,
      totalMonthly: bestReserved.reservedComputeMonthly + storageMonthly + transferMonthly,
      slaBreachHours: 0,
      notes: `Peak-provisioned for all 720 monthly hours with 40% discount. Zero scale-up delay breaches.`,
    },
    {
      id: "paas",
      label: "PaaS",
      configurationDetail: `App Instance (${paasSimulation.peakRequiredInstances} peak inst., +1/hr scale)`,
      computeMonthly: paasSimulation.monthlyDynamicComputeCost,
      storageMonthly,
      transferMonthly,
      totalMonthly: paasSimulation.monthlyDynamicComputeCost + storageMonthly + transferMonthly,
      slaBreachHours: paasSimulation.slaBreachCount,
      notes: `Scales one instance at a time with 1-hour delay. Check Elasticity Lab for spike impacts.`,
    },
    {
      id: "saas",
      label: "SaaS",
      configurationDetail: `${workload.users.toLocaleString("en-IN")} users × ₹${CLOUDWISE_RATES.saas.monthlyRatePerUser}/mo`,
      computeMonthly: saasComputeMonthly,
      storageMonthly,
      transferMonthly,
      totalMonthly: saasComputeMonthly + storageMonthly + transferMonthly,
      slaBreachHours: 0,
      notes: `Per-user subscription with unlimited compute capacity and managed operations.`,
    },
    {
      id: "on_premise",
      label: "On-Premise",
      configurationDetail: `${onPremServers} server(s) amortized over 36 mo + upkeep`,
      computeMonthly: onPremMonthlyTotal,
      storageMonthly: 0,
      transferMonthly: 0,
      totalMonthly: onPremMonthlyTotal,
      slaBreachHours: 0,
      notes: `Upfront ₹${upfrontHardwareTotal.toLocaleString("en-IN")} amortized over 36 mo + ₹${monthlyUpkeepTotal.toLocaleString("en-IN")}/mo upkeep. Cloud storage/egress fees are ₹0 because data resides on local hardware (LAN/on-site storage assumed included; no cloud vendor pricing invented).`,
    },
  ];

  const lowestCostModel = models.reduce((best, curr) =>
    curr.totalMonthly < best.totalMonthly ? curr : best
  );

  const iaasByTier = Object.fromEntries(
    iaasTierEvaluations.map((e) => [e.tierId, e.simulation])
  ) as Record<IaasTierId, ElasticitySimulation>;

  return {
    storageMonthly,
    transferMonthly,
    iaasTierEvaluations,
    selectedOnDemandTier: bestOnDemand.tierId,
    selectedReservedTier: bestReserved.tierId,
    models,
    lowestCostModel,
    onPremise: {
      serverCount: onPremServers,
      capacityPerServerRps: CLOUDWISE_RATES.onPremise.capacityRpsPerServer,
      upfrontHardwareTotal,
      monthlyAmortizedHardware,
      monthlyUpkeepTotal,
      monthlyTotal: onPremMonthlyTotal,
      amortizationMonths: CLOUDWISE_RATES.onPremise.amortizationMonths,
    },
    simulations: {
      iaasBestOnDemand: bestOnDemand.simulation,
      paas: paasSimulation,
      iaasByTier,
    },
    assumptions: [
      "The 24-hour traffic profile is repeated for 30 days (720 hours/month).",
      "Instance sizing applies the 70% target utilization threshold and enforces a minimum of 1 active instance.",
      "Scale-up changes triggered by a demand increase become active in the next hour (1-hour delay).",
      "PaaS adds at most 1 instance per hour; IaaS scales directly to the prior hour's required count.",
      "Scale-down occurs at the next hour boundary when prior-hour demand drops below active capacity.",
      "Reserved IaaS applies a 40% discount billed for all 720 monthly hours at peak required instances.",
      "Intermediate calculations use full floating-point precision; currency is rounded only for display.",
    ],
  };
}
