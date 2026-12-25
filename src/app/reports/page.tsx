"use client";

import React from "react";
import { Download, FileText, CheckCircle2 } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceContext";
import { downloadEstimatePdfReport } from "@/features/reporting/pdf-report";
import { formatINR, formatPercent } from "@/lib/calculations/format";

export default function ReportsPage() {
  const { estimate } = useWorkspace();
  const { workload, recommendation, costs, optimizer, breakEven } = estimate;
  const sim = costs.simulations.iaasBestOnDemand;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
            Executive Reporting
          </p>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">PDF Architecture Report</h1>
          <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1">
            Generated client-side with zero server compute cost. Includes workload summary, recommendation, costs, elasticity, mixed-plan optimization, and assumptions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadEstimatePdfReport(estimate)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white text-[13.5px] font-medium transition-colors"
        >
          <Download className="w-4 h-4" />
          Download PDF Report
        </button>
      </div>

      {/* Preview card */}
      <article className="rounded-2xl bg-[var(--cw-surface)] border border-[var(--cw-border)] overflow-hidden shadow-[var(--cw-shadow-md)]">
        <div className="p-6 bg-[var(--cw-sidebar)] text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-[#9F86FF]" />
            <div>
              <h2 className="text-lg font-semibold">CloudWise Executive Brief</h2>
              <p className="text-[12.5px] text-[#C8C2E0]">
                {workload.name} · Rate Card v{estimate.rateCardVersion}
              </p>
            </div>
          </div>
          <span className="text-[12px] px-3 py-1 rounded-full bg-white/10 text-[#4CE8CE] font-medium">
            Ready for Export
          </span>
        </div>

        <div className="p-6 space-y-6 text-[13.5px]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
              <div className="text-[11.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
                Recommended Architecture
              </div>
              <div className="text-lg font-semibold mt-1">
                {recommendation.serviceModel} · {recommendation.deploymentModel}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
              <div className="text-[11.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
                Lowest Monthly Option
              </div>
              <div className="text-lg font-semibold mt-1 cw-tabular text-[var(--cw-violet)]">
                {formatINR(costs.lowestCostModel.totalMonthly)}
              </div>
              <div className="text-[12px] text-[var(--cw-ink-secondary)]">
                {costs.lowestCostModel.label}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
              <div className="text-[11.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
                Optimal Mixed Plan
              </div>
              <div className="text-lg font-semibold mt-1 cw-tabular text-[var(--cw-teal)]">
                {formatINR(optimizer.optimal.totalMonthly)}
              </div>
              <div className="text-[12px] text-[var(--cw-ink-secondary)]">
                {optimizer.optimal.reservedBaseInstances} reserved base
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-[14.5px] mb-2">Included Report Sections</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] text-[var(--cw-ink-secondary)]">
              {[
                `Workload Summary (${workload.users.toLocaleString("en-IN")} users, ${Math.round(sim.peakDemandRps)} peak RPS)`,
                `Deterministic Recommendation (${recommendation.serviceRuleId}, ${recommendation.deploymentRuleId})`,
                "Five-Model Monthly Cost Comparison Table (INR)",
                `Elasticity Metrics (${formatPercent(sim.slaCompliantPercent)} SLA, ${sim.slaBreachCount} breach hrs)`,
                "Exhaustive Mixed-Plan Optimization Result",
                `Cash-Flow Break-Even Analysis (${breakEven.breakEvenMonth !== null ? `Month ${breakEven.breakEvenMonth}` : "Beyond 48 mo"})`,
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--cw-teal)] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
    </div>
  );
}
