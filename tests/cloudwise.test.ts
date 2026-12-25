import { describe, expect, it } from "vitest";
import { CLOUDWISE_RATES } from "@/config/cloudwise-rates";
import {
  calculateBreakEven,
  calculateCostComparison,
  calculateInstancesNeeded,
  estimateWorkload,
  optimizeMixedPlan,
  recommendArchitecture,
  simulateElasticity,
} from "@/lib/calculations";
import { workloadInputSchema, type WorkloadInput } from "@/lib/validation/workload";
import { extractWorkloadStructured } from "@/lib/ai/workload-parser";
import { GET as getHealth } from "@/app/health/route";
import { POST as postEstimate } from "@/app/api/estimate/route";

function makeWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    name: "Test Workload",
    users: 1000,
    hourlyRps: Array(24).fill(70),
    storageGb: 100,
    egressGb: 200,
    requiresOsControl: false,
    dataMustStayOnPrem: false,
    appType: "custom",
    prefersManagedRuntime: true,
    needsExternalCloudConnectivity: true,
    sharedCommunityGovernance: false,
    ...overrides,
  };
}

describe("CloudWise Rate Card & Instance Sizing", () => {
  it("enforces minimum 1 instance at zero traffic", () => {
    expect(calculateInstancesNeeded(0, 100)).toBe(1);
    expect(calculateInstancesNeeded(0, 200)).toBe(1);
    expect(calculateInstancesNeeded(0, 400)).toBe(1);
  });

  it("sizes instances at exactly 70% target utilization", () => {
    // Small: 100 * 0.7 = 70 RPS effective
    expect(calculateInstancesNeeded(70, 100)).toBe(1);
    expect(calculateInstancesNeeded(71, 100)).toBe(2);
    // Medium: 200 * 0.7 = 140 RPS effective
    expect(calculateInstancesNeeded(140, 200)).toBe(1);
    expect(calculateInstancesNeeded(141, 200)).toBe(2);
    // Large: 400 * 0.7 = 280 RPS effective
    expect(calculateInstancesNeeded(280, 400)).toBe(1);
    expect(calculateInstancesNeeded(281, 400)).toBe(2);
  });

  it("calculates storage and outgoing transfer accurately", () => {
    const costs = calculateCostComparison(makeWorkload({ storageGb: 150, egressGb: 300 }));
    expect(costs.storageMonthly).toBe(150 * CLOUDWISE_RATES.storage.monthlyRatePerGb);
    expect(costs.transferMonthly).toBe(300 * CLOUDWISE_RATES.transfer.ratePerGb);
  });
});

describe("Cost Calculations across all 5 Models", () => {
  it("computes IaaS Small, Medium, and Large accurately", () => {
    // Flat 70 RPS: Small=1 (₹4/hr), Medium=1 (₹8/hr), Large=1 (₹16/hr)
    const costs = calculateCostComparison(makeWorkload({ hourlyRps: Array(24).fill(70) }));
    const small = costs.iaasTierEvaluations.find((t) => t.tierId === "small")!;
    const medium = costs.iaasTierEvaluations.find((t) => t.tierId === "medium")!;
    const large = costs.iaasTierEvaluations.find((t) => t.tierId === "large")!;

    expect(small.onDemandComputeMonthly).toBe(1 * 4 * 720);
    expect(medium.onDemandComputeMonthly).toBe(1 * 8 * 720);
    expect(large.onDemandComputeMonthly).toBe(1 * 16 * 720);
    expect(costs.selectedOnDemandTier).toBe("small");
  });

  it("applies 40% reserved discount billed across all 720 hours", () => {
    const costs = calculateCostComparison(makeWorkload({ hourlyRps: Array(24).fill(280) }));
    // Peak at 280 RPS: Small=4 (₹4/hr -> ₹16/hr), Medium=2 (₹8/hr -> ₹16/hr), Large=1 (₹16/hr -> ₹16/hr)
    const large = costs.iaasTierEvaluations.find((t) => t.tierId === "large")!;
    expect(large.peakInstances).toBe(1);
    expect(large.reservedComputeMonthly).toBeCloseTo(1 * 16 * 0.6 * 720, 6);
  });

  it("calculates PaaS compute accurately (₹6/hr, 150 RPS @ 70% = 105 RPS)", () => {
    const costs = calculateCostComparison(makeWorkload({ hourlyRps: Array(24).fill(105) }));
    const paas = costs.models.find((m) => m.id === "paas")!;
    expect(paas.computeMonthly).toBe(1 * 6 * 720);
  });

  it("calculates SaaS per-user cost accurately", () => {
    const costs = calculateCostComparison(makeWorkload({ users: 400 }));
    const saas = costs.models.find((m) => m.id === "saas")!;
    expect(saas.computeMonthly).toBe(400 * 150);
  });

  it("calculates On-Premise amortization over 36 months + upkeep", () => {
    const costs = calculateCostComparison(makeWorkload({ hourlyRps: Array(24).fill(500) }));
    // 500 / (400 * 0.7) = 500 / 280 = 1.78 -> 2 servers
    expect(costs.onPremise.serverCount).toBe(2);
    expect(costs.onPremise.upfrontHardwareTotal).toBe(480_000);
    expect(costs.onPremise.monthlyAmortizedHardware).toBeCloseTo(480_000 / 36, 4);
    expect(costs.onPremise.monthlyUpkeepTotal).toBe(6_000);
    expect(costs.onPremise.monthlyTotal).toBeCloseTo(480_000 / 36 + 6_000, 4);
  });
});

describe("Elasticity Simulation & SLA Breach Detection", () => {
  it("models 1-hour provisioning delay and catches SLA breach hours", () => {
    const curve = Array(24).fill(20);
    curve[10] = 280; // Sudden spike requiring 4 Small instances (effective 70 each)
    curve[11] = 280;

    const sim = simulateElasticity({
      hourlyRps: curve,
      instanceCapacityRps: 100,
      hourlyRate: 4,
      modelLabel: "IaaS Small",
    });

    expect(sim.hours[10]!.activeInstances).toBe(1); // Lagged by 1 hour
    expect(sim.hours[10]!.requiredInstances).toBe(4);
    expect(sim.hours[10]!.slaBreach).toBe(true);
    expect(sim.hours[11]!.activeInstances).toBe(4); // Scaled up in hour 11
    expect(sim.hours[11]!.slaBreach).toBe(false);
    expect(sim.slaBreachHours).toContain(10);
  });

  it("enforces PaaS one-instance-at-a-time scaling rule", () => {
    const curve = Array(24).fill(10);
    curve[5] = 420; // Needs 4 PaaS instances (effective 105 each)
    curve[6] = 420;
    curve[7] = 420;
    curve[8] = 420;

    const sim = simulateElasticity({
      hourlyRps: curve,
      instanceCapacityRps: 150,
      hourlyRate: 6,
      modelLabel: "PaaS",
      maxScaleUpStepPerHour: 1,
    });

    expect(sim.hours[5]!.activeInstances).toBe(1);
    expect(sim.hours[6]!.activeInstances).toBe(2); // +1 only
    expect(sim.hours[7]!.activeInstances).toBe(3); // +1 only
    expect(sim.hours[8]!.activeInstances).toBe(4); // Reaches target on hour 8
    expect(sim.slaBreachHours).toEqual([5, 6, 7]);
  });

  it("computes positive money saved and lower waste vs fixed peak", () => {
    const curve = Array(24).fill(20);
    curve[18] = 350;
    const sim = simulateElasticity({
      hourlyRps: curve,
      instanceCapacityRps: 100,
      hourlyRate: 4,
      modelLabel: "IaaS Small",
    });

    expect(sim.monthlyMoneySaved).toBeGreaterThan(0);
    expect(sim.dynamicOverProvisionWastePercent).toBeLessThan(
      sim.fixedOverProvisionWastePercent
    );
  });
});

describe("Deterministic Recommendation Engine", () => {
  it("selects IaaS when OS control is required", () => {
    const rec = recommendArchitecture(makeWorkload({ requiresOsControl: true }));
    expect(rec.serviceModel).toBe("IaaS");
    expect(rec.serviceRuleId).toBe("SVC-01");
  });

  it("selects SaaS for ready-made software without OS control", () => {
    const rec = recommendArchitecture(
      makeWorkload({ requiresOsControl: false, appType: "ready_made" })
    );
    expect(rec.serviceModel).toBe("SaaS");
  });

  it("selects PaaS for custom app with managed runtime", () => {
    const rec = recommendArchitecture(
      makeWorkload({
        requiresOsControl: false,
        appType: "custom",
        prefersManagedRuntime: true,
      })
    );
    expect(rec.serviceModel).toBe("PaaS");
  });

  it("selects Hybrid, Private, Community, and Public deployments deterministically", () => {
    expect(
      recommendArchitecture(
        makeWorkload({ dataMustStayOnPrem: true, needsExternalCloudConnectivity: true })
      ).deploymentModel
    ).toBe("Hybrid");
    expect(
      recommendArchitecture(
        makeWorkload({ dataMustStayOnPrem: true, needsExternalCloudConnectivity: false })
      ).deploymentModel
    ).toBe("Private");
    expect(
      recommendArchitecture(
        makeWorkload({ dataMustStayOnPrem: false, sharedCommunityGovernance: true })
      ).deploymentModel
    ).toBe("Community");
    expect(
      recommendArchitecture(
        makeWorkload({ dataMustStayOnPrem: false, sharedCommunityGovernance: false })
      ).deploymentModel
    ).toBe("Public");
  });
});

describe("Mixed-Plan Optimizer & Break-Even Analyzer", () => {
  it("selects cheapest candidate with zero SLA-breach hours and surfaces breached trade-offs separately", () => {
    const w = makeWorkload({
      hourlyRps: [
        60, 50, 40, 40, 50, 70, 110, 180, 220, 240, 260, 290,
        240, 220, 200, 230, 280, 340, 410, 450, 390, 250, 140, 80,
      ],
    });
    const costs = calculateCostComparison(w);
    const opt = optimizeMixedPlan(w, costs);
    expect(opt.optimal.slaBreachHours).toBe(0);
    expect(opt.optimal.totalMonthly).toBeLessThanOrEqual(opt.baselineReservedTotalMonthly + 0.01);
    expect(opt.candidatesEvaluated).toBeGreaterThan(3);
    // Every reported trade-off must be strictly cheaper and have >= 1 SLA breach.
    for (const t of opt.cheaperTradeOffs) {
      expect(t.slaBreachHours).toBeGreaterThan(0);
      expect(t.totalMonthly).toBeLessThan(opt.optimal.totalMonthly);
    }
  });

  it("handles sudden traffic spikes with zero-SLA optimal and reserved 720h billing", () => {
    const spikeCurve = Array(24).fill(20);
    spikeCurve[12] = 600; // Sharp spike requiring many instances
    const w = makeWorkload({ hourlyRps: spikeCurve });
    const costs = calculateCostComparison(w);
    const opt = optimizeMixedPlan(w, costs);
    expect(opt.optimal.slaBreachHours).toBe(0);
    // Reserved cost must equal reservedBase * hourlyRate * 0.6 * 720
    expect(opt.optimal.reservedComputeMonthly).toBeCloseTo(
      opt.optimal.reservedBaseInstances * opt.optimal.hourlyRate * 0.6 * 720,
      6
    );
    expect(opt.cheaperTradeOffs.length).toBeGreaterThan(0);
  });

  it("handles zero traffic and very high sustained demand cleanly", () => {
    const zero = makeWorkload({ hourlyRps: Array(24).fill(0) });
    const zeroOpt = optimizeMixedPlan(zero, calculateCostComparison(zero));
    expect(zeroOpt.optimal.slaBreachHours).toBe(0);
    expect(zeroOpt.optimal.peakRequiredInstances).toBe(1);

    const high = makeWorkload({ hourlyRps: Array(24).fill(2800) });
    const highOpt = optimizeMixedPlan(high, calculateCostComparison(high));
    expect(highOpt.optimal.slaBreachHours).toBe(0);
    expect(highOpt.optimal.totalMonthly).toBeLessThanOrEqual(
      highOpt.baselineOnDemandTotalMonthly + 0.01
    );
  });

  it("detects cash-flow break-even month when cloud exceeds upkeep", () => {
    const w = makeWorkload({ hourlyRps: Array(24).fill(500), storageGb: 500, egressGb: 2000 });
    const costs = calculateCostComparison(w);
    const be = calculateBreakEven(costs, "iaas_on_demand", 60);
    expect(be.onPremiseUpfrontCash).toBe(480_000);
    expect(be.series[0]!.cloudCumulativeCash).toBe(0);
    expect(be.series[0]!.onPremiseCumulativeCash).toBe(480_000);
  });
});

describe("API Validation, Health Endpoint & AI Parser", () => {
  it("returns mandatory fields from GET /health in local dev", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.roll_no).toBe("2500321540074");
    expect(json.problem).toBe(2);
    expect(typeof json.commit).toBe("string");
  });

  it("fails loudly (503) in production when deployment commit SHA is missing", async () => {
    const prevVercel = process.env.VERCEL;
    const prevVSha = process.env.VERCEL_GIT_COMMIT_SHA;
    const prevGSha = process.env.GIT_COMMIT_SHA;
    const prevGhSha = process.env.GITHUB_SHA;
    try {
      process.env.VERCEL = "1";
      delete process.env.VERCEL_GIT_COMMIT_SHA;
      delete process.env.GIT_COMMIT_SHA;
      delete process.env.GITHUB_SHA;
      const res = await getHealth();
      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.status).toBe("misconfigured");
      expect(json.commit).toBeNull();
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevVSha !== undefined) process.env.VERCEL_GIT_COMMIT_SHA = prevVSha;
      if (prevGSha !== undefined) process.env.GIT_COMMIT_SHA = prevGSha;
      if (prevGhSha !== undefined) process.env.GITHUB_SHA = prevGhSha;
    }
  });

  it("rejects negative RPS and invalid curve length in schema", () => {
    expect(workloadInputSchema.safeParse(makeWorkload({ hourlyRps: [10, 20] })).success).toBe(
      false
    );
    const neg = Array(24).fill(10);
    neg[3] = -5;
    expect(workloadInputSchema.safeParse(makeWorkload({ hourlyRps: neg })).success).toBe(false);
  });

  it("returns full estimate payload from POST /api/estimate", async () => {
    const req = new Request("http://localhost:3000/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeWorkload()),
    });
    const res = await postEstimate(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.recommendation.serviceModel).toBeDefined();
    expect(json.costs.models).toHaveLength(5);
    expect(json.optimizer.optimal).toBeDefined();
  });

  it("extracts structured fields from natural-language prompt", () => {
    const out = extractWorkloadStructured(
      "Build a food delivery application for 5,000 customers, with 80 GB storage, high dinner-time traffic and no requirement for operating system control."
    );
    expect(out.users).toBe(5000);
    expect(out.storageGb).toBe(80);
    expect(out.requiresOsControl).toBe(false);
    expect(out.templateId).toBe("food-delivery");
  });

  it("produces consistent full estimate for zero-traffic edge case", () => {
    const est = estimateWorkload(makeWorkload({ hourlyRps: Array(24).fill(0) }));
    expect(est.costs.simulations.iaasBestOnDemand.peakRequiredInstances).toBe(1);
    expect(est.costs.simulations.iaasBestOnDemand.slaBreachCount).toBe(0);
  });
});
