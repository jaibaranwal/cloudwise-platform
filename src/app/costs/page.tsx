"use client";

import React from "react";
import { Award, CheckCircle2, Info, Sparkles } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceContext";
import { formatINR, formatPercent } from "@/lib/calculations/format";
import { CostDistributionChart, BreakEvenChart } from "@/components/charts/AuroraCharts";
import { CLOUDWISE_RATES } from "@/config/cloudwise-rates";

export default function CostsPage() {
  const { estimate } = useWorkspace();
  const { costs, optimizer, breakEven } = estimate;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
          Module 3 · Cloud Cost Intelligence
        </p>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">
          Benchmark Cost Comparison & Optimization
        </h1>
        <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1">
          Calculated exclusively from the fixed CloudWise rate card (v{CLOUDWISE_RATES.metadata.rateCardVersion}) over 30 days / 720 hours.
        </p>
      </div>

      {/* Stacked bar chart + lowest cost callout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <h2 className="text-[15px] font-semibold mb-1">Compute vs Storage vs Transfer</h2>
          <p className="text-[12.5px] text-[var(--cw-ink-muted)] mb-4">
            Separate cost drivers across all 5 deployment & purchasing options.
          </p>
          <CostDistributionChart costs={costs} height={280} />
        </div>

        <div className="lg:col-span-4 rounded-2xl p-5 bg-[var(--cw-sidebar)] text-white flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-[#4CE8CE]">
              <Award className="w-3.5 h-3.5" />
              Lowest Monthly Total
            </span>
            <div className="text-3xl font-semibold mt-4 cw-tabular">
              {formatINR(costs.lowestCostModel.totalMonthly)}
            </div>
            <div className="text-[15px] font-medium text-[#B4A1FF] mt-1">
              {costs.lowestCostModel.label}
            </div>
            <p className="text-[12.5px] text-[#D7D2E8] mt-3 leading-relaxed">
              {costs.lowestCostModel.configurationDetail}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 text-[12px] text-[#B8B0D0] space-y-1">
            <div className="flex justify-between">
              <span>Storage (₹{CLOUDWISE_RATES.storage.monthlyRatePerGb}/GB-mo)</span>
              <span className="cw-tabular text-white">{formatINR(costs.storageMonthly)}</span>
            </div>
            <div className="flex justify-between">
              <span>Transfer (₹{CLOUDWISE_RATES.transfer.ratePerGb}/GB)</span>
              <span className="cw-tabular text-white">{formatINR(costs.transferMonthly)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5-model breakdown table */}
      <section className="rounded-2xl bg-[var(--cw-surface)] border border-[var(--cw-border)] overflow-hidden">
        <div className="p-5 border-b border-[var(--cw-border)]">
          <h2 className="text-[15px] font-semibold">Five-Model Cost Breakdown (Monthly INR)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-[var(--cw-surface-alt)] text-[11.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
              <tr>
                <th className="py-3 px-4 font-semibold">Model</th>
                <th className="py-3 px-4 font-semibold">Selected Configuration</th>
                <th className="py-3 px-4 font-semibold text-right">Compute</th>
                <th className="py-3 px-4 font-semibold text-right">Storage</th>
                <th className="py-3 px-4 font-semibold text-right">Transfer</th>
                <th className="py-3 px-4 font-semibold text-right">Total / Mo</th>
                <th className="py-3 px-4 font-semibold text-right">SLA Breaches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cw-border)]">
              {costs.models.map((m) => {
                const isBest = m.id === costs.lowestCostModel.id;
                return (
                  <tr key={m.id} className={isBest ? "bg-[var(--cw-teal-soft)]/35" : ""}>
                    <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {m.label}
                        {isBest && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cw-teal)]" />}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[var(--cw-ink-secondary)]">
                      {m.configurationDetail}
                    </td>
                    <td className="py-3.5 px-4 text-right cw-tabular">{formatINR(m.computeMonthly)}</td>
                    <td className="py-3.5 px-4 text-right cw-tabular">{formatINR(m.storageMonthly)}</td>
                    <td className="py-3.5 px-4 text-right cw-tabular">{formatINR(m.transferMonthly)}</td>
                    <td className="py-3.5 px-4 text-right font-semibold cw-tabular">
                      {formatINR(m.totalMonthly)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-medium cw-tabular ${
                        m.slaBreachHours === 0 ? "text-[var(--cw-teal)]" : "text-[var(--cw-rose)]"
                      }`}
                    >
                      {m.slaBreachHours} hr
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {optimizer.cheaperTradeOffs.length > 0 && (
          <div className="p-4 rounded-xl bg-[var(--cw-amber-soft)]/60 border border-[var(--cw-amber)]/30 space-y-2.5">
            <div>
              <div className="text-[12.5px] font-semibold text-[var(--cw-amber)]">
                Cheaper Trade-Offs (Contain SLA Breach Hours)
              </div>
              <p className="text-[12px] text-[var(--cw-ink-secondary)]">
                These combinations cost less than the zero-SLA optimal plan above, but experience lag-induced capacity shortfalls during spikes.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px] text-left">
                <thead className="text-[10.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
                  <tr>
                    <th className="py-1.5 pr-3">Tier</th>
                    <th className="py-1.5 px-3 text-right">Reserved Base</th>
                    <th className="py-1.5 px-3 text-right">Total / Mo</th>
                    <th className="py-1.5 pl-3 text-right">SLA Breach Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cw-amber)]/20">
                  {optimizer.cheaperTradeOffs.map((c) => (
                    <tr key={`tradeoff-${c.tierId}-${c.reservedBaseInstances}`}>
                      <td className="py-1.5 pr-3 font-medium">{c.tierLabel}</td>
                      <td className="py-1.5 px-3 text-right cw-tabular">
                        {c.reservedBaseInstances} / {c.peakRequiredInstances}
                      </td>
                      <td className="py-1.5 px-3 text-right font-semibold cw-tabular">
                        {formatINR(c.totalMonthly)}
                      </td>
                      <td className="py-1.5 pl-3 text-right font-semibold text-[var(--cw-rose)] cw-tabular">
                        {c.slaBreachHours} hr
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* IaaS tier matrix */}
      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
        <h2 className="text-[15px] font-semibold">IaaS Instance Tier Evaluation</h2>
        <p className="text-[12.5px] text-[var(--cw-ink-muted)] mt-0.5 mb-4">
          CloudWise evaluates Small, Medium, and Large configurations independently and selects the lowest valid compute cost.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {costs.iaasTierEvaluations.map((tier) => {
            const isBestOD = tier.tierId === costs.selectedOnDemandTier;
            const isBestRes = tier.tierId === costs.selectedReservedTier;
            return (
              <div
                key={tier.tierId}
                className={`p-4 rounded-xl border ${
                  isBestOD || isBestRes
                    ? "border-[var(--cw-violet)] bg-[var(--cw-violet-soft)]/30"
                    : "border-[var(--cw-border)] bg-[var(--cw-surface-alt)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-[14px]">{tier.label}</div>
                  <span className="text-[11.5px] font-medium text-[var(--cw-ink-muted)] cw-tabular">
                    ₹{tier.hourlyRate}/hr · {tier.capacityRps} RPS
                  </span>
                </div>
                <dl className="mt-3 space-y-1.5 text-[12.5px]">
                  <div className="flex justify-between">
                    <dt className="text-[var(--cw-ink-secondary)]">Peak Instances</dt>
                    <dd className="font-medium cw-tabular">{tier.peakInstances}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--cw-ink-secondary)]">On-Demand Compute</dt>
                    <dd className="font-semibold cw-tabular">
                      {formatINR(tier.onDemandComputeMonthly)}
                      {isBestOD ? " ★" : ""}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--cw-ink-secondary)]">Reserved Compute (720h)</dt>
                    <dd className="font-semibold cw-tabular">
                      {formatINR(tier.reservedComputeMonthly)}
                      {isBestRes ? " ★" : ""}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      {/* BONUS A: Mixed-Plan Optimizer */}
      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--cw-violet)]">
              <Sparkles className="w-3.5 h-3.5" />
              Mixed-Plan Optimizer
            </span>
            <h2 className="text-[16px] font-semibold mt-1">
              Optimal Reserved Base + On-Demand Burst
            </h2>
            <p className="text-[12.5px] text-[var(--cw-ink-muted)]">
              Exhaustively evaluated {optimizer.candidatesEvaluated} valid (tier × reserved base) combinations. Primary selection enforces strictly <strong>zero SLA-breach hours</strong>.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[12px] text-[var(--cw-ink-muted)]">Best Total Monthly</div>
            <div className="text-2xl font-semibold cw-tabular text-[var(--cw-teal)]">
              {formatINR(optimizer.optimal.totalMonthly)}
            </div>
            <div className="text-[12px] text-[var(--cw-ink-secondary)]">
              Saves {formatINR(optimizer.optimal.savingsVsOnDemandMonthly)} ({formatPercent(optimizer.optimal.savingsVsOnDemandPercent)}) vs pure on-demand
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px] text-left">
            <thead className="bg-[var(--cw-surface-alt)] text-[11px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
              <tr>
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Tier</th>
                <th className="py-2.5 px-3 text-right">Reserved Base</th>
                <th className="py-2.5 px-3 text-right">Reserved Cost</th>
                <th className="py-2.5 px-3 text-right">On-Demand Burst</th>
                <th className="py-2.5 px-3 text-right">Total / Mo</th>
                <th className="py-2.5 px-3 text-right">SLA Breaches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cw-border)]">
              {optimizer.topAlternatives.map((c, idx) => (
                <tr key={`${c.tierId}-${c.reservedBaseInstances}`} className={idx === 0 ? "bg-[var(--cw-violet-soft)]/35 font-medium" : ""}>
                  <td className="py-2.5 px-3">#{idx + 1}</td>
                  <td className="py-2.5 px-3">{c.tierLabel}</td>
                  <td className="py-2.5 px-3 text-right cw-tabular">
                    {c.reservedBaseInstances} / {c.peakRequiredInstances}
                  </td>
                  <td className="py-2.5 px-3 text-right cw-tabular">{formatINR(c.reservedComputeMonthly)}</td>
                  <td className="py-2.5 px-3 text-right cw-tabular">{formatINR(c.onDemandBurstComputeMonthly)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold cw-tabular">{formatINR(c.totalMonthly)}</td>
                  <td className="py-2.5 px-3 text-right cw-tabular">{c.slaBreachHours} hr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {optimizer.cheaperTradeOffs.length > 0 && (
          <div className="p-4 rounded-xl bg-[var(--cw-amber-soft)]/60 border border-[var(--cw-amber)]/30 space-y-2.5">
            <div>
              <div className="text-[12.5px] font-semibold text-[var(--cw-amber)]">
                Cheaper Trade-Offs (Contain SLA Breach Hours)
              </div>
              <p className="text-[12px] text-[var(--cw-ink-secondary)]">
                These combinations cost less than the zero-SLA optimal plan above, but experience lag-induced capacity shortfalls during spikes.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px] text-left">
                <thead className="text-[10.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
                  <tr>
                    <th className="py-1.5 pr-3">Tier</th>
                    <th className="py-1.5 px-3 text-right">Reserved Base</th>
                    <th className="py-1.5 px-3 text-right">Total / Mo</th>
                    <th className="py-1.5 pl-3 text-right">SLA Breach Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cw-amber)]/20">
                  {optimizer.cheaperTradeOffs.map((c) => (
                    <tr key={`tradeoff-${c.tierId}-${c.reservedBaseInstances}`}>
                      <td className="py-1.5 pr-3 font-medium">{c.tierLabel}</td>
                      <td className="py-1.5 px-3 text-right cw-tabular">
                        {c.reservedBaseInstances} / {c.peakRequiredInstances}
                      </td>
                      <td className="py-1.5 px-3 text-right font-semibold cw-tabular">
                        {formatINR(c.totalMonthly)}
                      </td>
                      <td className="py-1.5 pl-3 text-right font-semibold text-[var(--cw-rose)] cw-tabular">
                        {c.slaBreachHours} hr
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* BONUS B: Cash-Flow Break-Even Analyzer */}
      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold">Cash-Flow Break-Even Analyzer (48 Months)</h2>
            <p className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-0.5">
              {breakEven.statusMessage}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-[12px]">
            <div className="px-3 py-1.5 rounded-lg bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
              Upfront CapEx: <strong className="cw-tabular">{formatINR(breakEven.onPremiseUpfrontCash)}</strong>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
              Monthly Upkeep: <strong className="cw-tabular">{formatINR(breakEven.onPremiseMonthlyUpkeep)}</strong>
            </div>
          </div>
        </div>
        <BreakEvenChart breakEven={breakEven} height={280} />
        <p className="text-[11.5px] text-[var(--cw-ink-muted)] flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          Break-even compares actual cumulative cash spent (Month 0 upfront hardware outlay + monthly upkeep) against recurring cloud expenditure. Accounting amortization (36 mo) is kept strictly separate in the cost table above.
        </p>
      </section>
    </div>
  );
}
