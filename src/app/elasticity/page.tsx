"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceContext";
import {
  TrafficCapacityChart,
  InstancesChart,
  ProvisioningWasteChart,
} from "@/components/charts/AuroraCharts";
import { formatINR, formatPercent } from "@/lib/calculations/format";

type SimChoice = "iaas_best" | "small" | "medium" | "large" | "paas";

export default function ElasticityPage() {
  const { estimate } = useWorkspace();
  const [choice, setChoice] = useState<SimChoice>("iaas_best");

  const simulation =
    choice === "paas"
      ? estimate.costs.simulations.paas
      : choice === "small"
        ? estimate.costs.simulations.iaasByTier.small
        : choice === "medium"
          ? estimate.costs.simulations.iaasByTier.medium
          : choice === "large"
            ? estimate.costs.simulations.iaasByTier.large
            : estimate.costs.simulations.iaasBestOnDemand;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
            Module 4 · Elasticity Lab
          </p>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">
            24-Hour Elastic Scaling Simulation
          </h1>
          <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1">
            Models minimum 1 active instance, 70% utilization target, and 1-hour scale-up provisioning delay.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[var(--cw-surface)] p-1 rounded-xl border border-[var(--cw-border)]">
          {[
            { id: "iaas_best" as const, label: "Best IaaS" },
            { id: "small" as const, label: "Small" },
            { id: "medium" as const, label: "Medium" },
            { id: "large" as const, label: "Large" },
            { id: "paas" as const, label: "PaaS (+1/hr)" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChoice(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
                choice === opt.id
                  ? "bg-[var(--cw-violet)] text-white"
                  : "text-[var(--cw-ink-secondary)] hover:bg-[var(--cw-mist)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* SLA status banner */}
      {simulation.slaBreachCount > 0 ? (
        <div className="p-4 rounded-2xl bg-[var(--cw-rose-soft)] border border-[var(--cw-rose)]/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[var(--cw-rose)] shrink-0 mt-0.5" />
          <div>
            <div className="text-[13.5px] font-semibold text-[var(--cw-rose)]">
              SLA breach detected in {simulation.slaBreachCount} hour(s)
            </div>
            <p className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-0.5">
              Demand exceeded active target capacity during hour(s):{" "}
              <strong>
                {simulation.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}
              </strong>
              .{" "}
              {simulation.maxScaleUpStepPerHour === 1
                ? "PaaS can only add 1 instance per hour, amplifying lag on sharp spikes."
                : "Triggered scale-ups activate in the following hour."}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-[var(--cw-teal-soft)] border border-[var(--cw-teal)]/30 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[var(--cw-teal)] shrink-0" />
          <div className="text-[13px] text-[var(--cw-ink)]">
            <strong>100% SLA compliant</strong> for {simulation.modelLabel}. Every hour meets the 70% effective capacity target.
          </div>
        </div>
      )}

      {/* KPI metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl p-4 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="text-[12px] text-[var(--cw-ink-muted)]">Saved vs Fixed Peak</div>
          <div className="text-xl font-semibold mt-1 cw-tabular text-[var(--cw-teal)]">
            {formatINR(simulation.monthlyMoneySaved)}/mo
          </div>
        </div>
        <div className="rounded-2xl p-4 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="text-[12px] text-[var(--cw-ink-muted)]">Dynamic Waste</div>
          <div className="text-xl font-semibold mt-1 cw-tabular">
            {formatPercent(simulation.dynamicOverProvisionWastePercent)}
          </div>
        </div>
        <div className="rounded-2xl p-4 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="text-[12px] text-[var(--cw-ink-muted)]">Fixed Peak Waste</div>
          <div className="text-xl font-semibold mt-1 cw-tabular text-[var(--cw-amber)]">
            {formatPercent(simulation.fixedOverProvisionWastePercent)}
          </div>
        </div>
        <div className="rounded-2xl p-4 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="text-[12px] text-[var(--cw-ink-muted)]">Peak Instances</div>
          <div className="text-xl font-semibold mt-1 cw-tabular">
            {simulation.peakRequiredInstances}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <h2 className="text-[14.5px] font-semibold mb-3">Demand vs Active Effective Capacity</h2>
          <TrafficCapacityChart simulation={simulation} height={260} />
        </section>
        <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <h2 className="text-[14.5px] font-semibold mb-3">Required vs Active Instances (1h Lag)</h2>
          <InstancesChart simulation={simulation} height={260} />
        </section>
      </div>

      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
        <h2 className="text-[14.5px] font-semibold mb-3">Unused Capacity & SLA Deficit by Hour</h2>
        <ProvisioningWasteChart simulation={simulation} height={230} />
      </section>

      {/* Hour-by-hour table */}
      <section className="rounded-2xl bg-[var(--cw-surface)] border border-[var(--cw-border)] overflow-hidden">
        <div className="p-5 border-b border-[var(--cw-border)]">
          <h2 className="text-[15px] font-semibold">Hourly Simulation Log</h2>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-[12.5px] text-left">
            <thead className="sticky top-0 bg-[var(--cw-surface-alt)] text-[11px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
              <tr>
                <th className="py-2.5 px-3">Hour</th>
                <th className="py-2.5 px-3 text-right">Demand (RPS)</th>
                <th className="py-2.5 px-3 text-right">Required</th>
                <th className="py-2.5 px-3 text-right">Active</th>
                <th className="py-2.5 px-3 text-right">Effective Cap.</th>
                <th className="py-2.5 px-3 text-right">Dynamic ₹</th>
                <th className="py-2.5 px-3 text-right">Fixed ₹</th>
                <th className="py-2.5 px-3 text-center">SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cw-border)]">
              {simulation.hours.map((h) => (
                <tr key={h.hour} className={h.slaBreach ? "bg-[var(--cw-rose-soft)]/50" : ""}>
                  <td className="py-2 px-3 font-medium cw-tabular">{h.label}</td>
                  <td className="py-2 px-3 text-right cw-tabular">{h.demandRps}</td>
                  <td className="py-2 px-3 text-right cw-tabular">{h.requiredInstances}</td>
                  <td className="py-2 px-3 text-right cw-tabular font-medium">{h.activeInstances}</td>
                  <td className="py-2 px-3 text-right cw-tabular">{Math.round(h.effectiveCapacityRps)}</td>
                  <td className="py-2 px-3 text-right cw-tabular">{formatINR(h.dynamicHourlyCost)}</td>
                  <td className="py-2 px-3 text-right cw-tabular">{formatINR(h.fixedHourlyCost)}</td>
                  <td className="py-2 px-3 text-center">
                    {h.slaBreach ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--cw-rose)] text-white">
                        Breach
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--cw-teal-soft)] text-[var(--cw-teal)]">
                        OK
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
