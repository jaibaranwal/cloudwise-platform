"use client";

import React, { useMemo, useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/config/workload-templates";
import { estimateWorkload } from "@/lib/calculations";
import { formatINR, formatPercent } from "@/lib/calculations/format";

export default function ComparePage() {
  const [leftId, setLeftId] = useState(WORKLOAD_TEMPLATES[1]!.id);
  const [rightId, setRightId] = useState(WORKLOAD_TEMPLATES[2]!.id);

  const leftEstimate = useMemo(() => {
    const t = WORKLOAD_TEMPLATES.find((x) => x.id === leftId) ?? WORKLOAD_TEMPLATES[0]!;
    return estimateWorkload({
      name: t.name,
      description: t.description,
      users: t.users,
      hourlyRps: [...t.hourlyRps],
      storageGb: t.storageGb,
      egressGb: t.egressGb,
      requiresOsControl: t.requiresOsControl,
      dataMustStayOnPrem: t.dataMustStayOnPrem,
      appType: t.appType,
      prefersManagedRuntime: t.prefersManagedRuntime,
      needsExternalCloudConnectivity: t.needsExternalCloudConnectivity,
      sharedCommunityGovernance: t.sharedCommunityGovernance,
      templateId: t.id,
    });
  }, [leftId]);

  const rightEstimate = useMemo(() => {
    const t = WORKLOAD_TEMPLATES.find((x) => x.id === rightId) ?? WORKLOAD_TEMPLATES[1]!;
    return estimateWorkload({
      name: t.name,
      description: t.description,
      users: t.users,
      hourlyRps: [...t.hourlyRps],
      storageGb: t.storageGb,
      egressGb: t.egressGb,
      requiresOsControl: t.requiresOsControl,
      dataMustStayOnPrem: t.dataMustStayOnPrem,
      appType: t.appType,
      prefersManagedRuntime: t.prefersManagedRuntime,
      needsExternalCloudConnectivity: t.needsExternalCloudConnectivity,
      sharedCommunityGovernance: t.sharedCommunityGovernance,
      templateId: t.id,
    });
  }, [rightId]);

  const rows = [
    {
      label: "Recommended Service Model",
      left: leftEstimate.recommendation.serviceModel,
      right: rightEstimate.recommendation.serviceModel,
    },
    {
      label: "Recommended Deployment Model",
      left: leftEstimate.recommendation.deploymentModel,
      right: rightEstimate.recommendation.deploymentModel,
    },
    {
      label: "Users",
      left: leftEstimate.workload.users.toLocaleString("en-IN"),
      right: rightEstimate.workload.users.toLocaleString("en-IN"),
    },
    {
      label: "Peak Demand (RPS)",
      left: `${Math.round(leftEstimate.costs.simulations.iaasBestOnDemand.peakDemandRps)} RPS`,
      right: `${Math.round(rightEstimate.costs.simulations.iaasBestOnDemand.peakDemandRps)} RPS`,
    },
    {
      label: "Lowest Monthly Cost",
      left: `${formatINR(leftEstimate.costs.lowestCostModel.totalMonthly)} (${leftEstimate.costs.lowestCostModel.label})`,
      right: `${formatINR(rightEstimate.costs.lowestCostModel.totalMonthly)} (${rightEstimate.costs.lowestCostModel.label})`,
    },
    {
      label: "On-Demand IaaS Total",
      left: formatINR(leftEstimate.costs.models[0]!.totalMonthly),
      right: formatINR(rightEstimate.costs.models[0]!.totalMonthly),
    },
    {
      label: "Reserved IaaS Total (720h)",
      left: formatINR(leftEstimate.costs.models[1]!.totalMonthly),
      right: formatINR(rightEstimate.costs.models[1]!.totalMonthly),
    },
    {
      label: "PaaS Total",
      left: formatINR(leftEstimate.costs.models[2]!.totalMonthly),
      right: formatINR(rightEstimate.costs.models[2]!.totalMonthly),
    },
    {
      label: "SaaS Total",
      left: formatINR(leftEstimate.costs.models[3]!.totalMonthly),
      right: formatINR(rightEstimate.costs.models[3]!.totalMonthly),
    },
    {
      label: "On-Premise Monthly (Amortized + Upkeep)",
      left: formatINR(leftEstimate.costs.models[4]!.totalMonthly),
      right: formatINR(rightEstimate.costs.models[4]!.totalMonthly),
    },
    {
      label: "Mixed-Plan Optimal",
      left: `${formatINR(leftEstimate.optimizer.optimal.totalMonthly)} (${leftEstimate.optimizer.optimal.reservedBaseInstances} res.)`,
      right: `${formatINR(rightEstimate.optimizer.optimal.totalMonthly)} (${rightEstimate.optimizer.optimal.reservedBaseInstances} res.)`,
    },
    {
      label: "Elasticity Monthly Savings",
      left: formatINR(leftEstimate.costs.simulations.iaasBestOnDemand.monthlyMoneySaved),
      right: formatINR(rightEstimate.costs.simulations.iaasBestOnDemand.monthlyMoneySaved),
    },
    {
      label: "SLA Compliance (On-Demand IaaS)",
      left: formatPercent(leftEstimate.costs.simulations.iaasBestOnDemand.slaCompliantPercent),
      right: formatPercent(rightEstimate.costs.simulations.iaasBestOnDemand.slaCompliantPercent),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
          Side-by-Side Comparison
        </p>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Compare Two Scenarios</h1>
        <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1">
          Contrast architecture decisions, monthly costs, mixed-plan savings, and SLA behavior.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="block rounded-2xl p-4 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <span className="text-[11.5px] uppercase tracking-wider font-semibold text-[var(--cw-violet)]">
            Scenario A
          </span>
          <select
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3 py-2 text-[13.5px]"
          >
            {WORKLOAD_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Example Profile)
              </option>
            ))}
          </select>
        </label>

        <label className="block rounded-2xl p-4 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <span className="text-[11.5px] uppercase tracking-wider font-semibold text-[var(--cw-teal)]">
            Scenario B
          </span>
          <select
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3 py-2 text-[13.5px]"
          >
            {WORKLOAD_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Example Profile)
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="rounded-2xl bg-[var(--cw-surface)] border border-[var(--cw-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-[var(--cw-surface-alt)] text-[11.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
              <tr>
                <th className="py-3 px-4">Metric</th>
                <th className="py-3 px-4">{leftEstimate.workload.name}</th>
                <th className="py-3 px-4">{rightEstimate.workload.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cw-border)]">
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className="py-3 px-4 font-medium text-[var(--cw-ink-secondary)]">
                    {r.label}
                  </td>
                  <td className="py-3 px-4 font-semibold cw-tabular">{r.left}</td>
                  <td className="py-3 px-4 font-semibold cw-tabular">{r.right}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
