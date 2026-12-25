"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Layers,
  ShieldCheck,
  Sparkles,
  Download,
  SlidersHorizontal,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceContext";
import { formatINR, formatPercent } from "@/lib/calculations/format";
import {
  TrafficCapacityChart,
  CostDistributionChart,
} from "@/components/charts/AuroraCharts";
import { downloadEstimatePdfReport } from "@/features/reporting/pdf-report";

interface RecentScenario {
  id: string;
  name: string;
  serviceModel: string | null;
  deploymentModel: string | null;
  monthlyTotalInr: number;
  slaBreachHours: number;
  createdAt: string;
}

export default function OverviewPage() {
  const { workload, estimate, setCopilotOpen, databaseConfigured } = useWorkspace();
  const [recentScenarios, setRecentScenarios] = useState<RecentScenario[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/scenarios", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.scenarios) {
          setRecentScenarios(data.scenarios.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const { recommendation, costs, optimizer } = estimate;
  const sim = costs.simulations.iaasBestOnDemand;

  return (
    <div className="space-y-6">
      {/* Greeting & product context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
            Cloud Intelligence Overview
          </p>
          <h1 className="text-2xl lg:text-[28px] font-semibold tracking-tight mt-1">
            Make smarter cloud decisions. Before you deploy.
          </h1>
          <p className="text-[14px] text-[var(--cw-ink-secondary)] mt-1">
            Live benchmark analysis for <strong>{workload.name}</strong> ({workload.users.toLocaleString("en-IN")} users · {Math.round(sim.peakDemandRps)} peak RPS).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadEstimatePdfReport(estimate)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface)] hover:border-[var(--cw-violet)] text-[13px] font-medium transition-colors"
          >
            <Download className="w-4 h-4 text-[var(--cw-ink-muted)]" />
            Export PDF
          </button>
          <Link
            href="/analyze"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white text-[13px] font-medium transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
            New Analysis
          </Link>
        </div>
      </div>

      {/* Asymmetric Aurora Bento Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Recommendation Card */}
        <div className="lg:col-span-5 rounded-2xl p-5 bg-[var(--cw-sidebar)] text-white border border-[var(--cw-sidebar-border)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-[#B4A1FF]">
                <Layers className="w-3.5 h-3.5" />
                Deterministic Recommendation
              </span>
              <Link
                href="/how-we-decide"
                className="text-[12px] text-[#B4A1FF] hover:text-white inline-flex items-center gap-1"
              >
                Rules <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="mt-4 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-3xl font-semibold tracking-tight">
                {recommendation.serviceModel}
              </span>
              <span className="text-lg text-[#4CE8CE] font-medium">
                · {recommendation.deploymentModel}
              </span>
            </div>
            <p className="text-[13px] text-[#D7D2E8] mt-2.5 leading-relaxed">
              {recommendation.serviceRationale}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-[12px] text-[#A8A0C4]">
            <span>Rule IDs: {recommendation.serviceRuleId}, {recommendation.deploymentRuleId}</span>
            <span className="text-[#4CE8CE] font-medium">AI-override locked</span>
          </div>
        </div>

        {/* Right KPI trio */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex flex-col justify-between">
            <div className="text-[12px] font-medium text-[var(--cw-ink-muted)] flex items-center justify-between">
              <span>Lowest Monthly Cost</span>
              <CheckCircle2 className="w-4 h-4 text-[var(--cw-teal)]" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-semibold tracking-tight cw-tabular">
                {formatINR(costs.lowestCostModel.totalMonthly)}
              </div>
              <div className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-1">
                {costs.lowestCostModel.label}
              </div>
            </div>
            <div className="mt-3 text-[11.5px] text-[var(--cw-ink-muted)]">
              Includes compute, storage & transfer
            </div>
          </div>

          <div className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex flex-col justify-between">
            <div className="text-[12px] font-medium text-[var(--cw-ink-muted)] flex items-center justify-between">
              <span>Elasticity Savings</span>
              <TrendingDown className="w-4 h-4 text-[var(--cw-violet)]" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-semibold tracking-tight cw-tabular text-[var(--cw-violet)]">
                {formatINR(sim.monthlyMoneySaved)}
              </div>
              <div className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-1">
                Saved/mo vs fixed peak
              </div>
            </div>
            <div className="mt-3 text-[11.5px] text-[var(--cw-teal)] font-medium">
              Optimal mixed plan: {formatINR(optimizer.optimal.totalMonthly)}/mo
            </div>
          </div>

          <div className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex flex-col justify-between">
            <div className="text-[12px] font-medium text-[var(--cw-ink-muted)] flex items-center justify-between">
              <span>SLA Compliance</span>
              {sim.slaBreachCount === 0 ? (
                <ShieldCheck className="w-4 h-4 text-[var(--cw-teal)]" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[var(--cw-amber)]" />
              )}
            </div>
            <div className="mt-3">
              <div
                className={`text-2xl font-semibold tracking-tight cw-tabular ${
                  sim.slaBreachCount === 0 ? "text-[var(--cw-teal)]" : "text-[var(--cw-rose)]"
                }`}
              >
                {formatPercent(sim.slaCompliantPercent)}
              </div>
              <div className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-1">
                {sim.slaBreachCount === 0
                  ? "No lag-induced breach hours"
                  : `${sim.slaBreachCount} breach hour(s) due to 1h lag`}
              </div>
            </div>
            <Link
              href="/elasticity"
              className="mt-3 text-[11.5px] text-[var(--cw-violet)] hover:underline inline-flex items-center gap-1"
            >
              Inspect in Elasticity Lab <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold">Traffic Demand vs Provisioned Capacity</h2>
              <p className="text-[12.5px] text-[var(--cw-ink-muted)] mt-0.5">
                {sim.modelLabel} · 70% target utilization · 1-hour scale-up delay
              </p>
            </div>
            <Link
              href="/elasticity"
              className="text-[12px] font-medium text-[var(--cw-violet)] hover:underline shrink-0"
            >
              Full Simulation →
            </Link>
          </div>
          <TrafficCapacityChart simulation={sim} height={270} />
        </section>

        <section className="lg:col-span-5 rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold">Monthly Cost Distribution</h2>
              <p className="text-[12.5px] text-[var(--cw-ink-muted)] mt-0.5">
                Compute, storage & outgoing transfer (INR/mo)
              </p>
            </div>
            <Link
              href="/costs"
              className="text-[12px] font-medium text-[var(--cw-violet)] hover:underline shrink-0"
            >
              Breakdown →
            </Link>
          </div>
          <CostDistributionChart costs={costs} height={270} />
        </section>
      </div>

      {/* Bottom row: Recent scenarios + Optimization insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-semibold">Recent Saved Scenarios</h2>
              <p className="text-[12.5px] text-[var(--cw-ink-muted)]">
                {databaseConfigured
                  ? "Persisted in Neon PostgreSQL with shareable read-only tokens."
                  : "Connect DATABASE_URL to persist and share scenarios in PostgreSQL."}
              </p>
            </div>
            <Link
              href="/scenarios"
              className="text-[12px] font-medium text-[var(--cw-violet)] hover:underline"
            >
              View All →
            </Link>
          </div>

          {recentScenarios.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--cw-border-strong)] p-6 text-center bg-[var(--cw-surface-alt)]">
              <p className="text-[13px] font-medium text-[var(--cw-ink)]">
                No saved scenarios yet
              </p>
              <p className="text-[12px] text-[var(--cw-ink-muted)] mt-1">
                Configure a workload in New Analysis and save it to create a shareable link.
              </p>
              <Link
                href="/analyze"
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--cw-violet)] hover:underline"
              >
                Open Workload Analyzer →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--cw-border)]">
              {recentScenarios.map((s) => (
                <Link
                  key={s.id}
                  href={`/scenario/${s.id}`}
                  className="flex items-center justify-between py-3 hover:bg-[var(--cw-surface-alt)] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium truncate">{s.name}</div>
                    <div className="text-[12px] text-[var(--cw-ink-muted)]">
                      {s.serviceModel} · {s.deploymentModel}
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <div className="text-[13.5px] font-semibold cw-tabular">
                      {formatINR(s.monthlyTotalInr)}/mo
                    </div>
                    <div className="text-[11.5px] text-[var(--cw-ink-muted)]">
                      {s.slaBreachHours === 0 ? "0 breach hrs" : `${s.slaBreachHours} breach hr(s)`}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex flex-col justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">Performance & Optimization Indicators</h2>
            <dl className="mt-4 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Dynamic over-provisioning waste</dt>
                <dd className="font-semibold cw-tabular">
                  {formatPercent(sim.dynamicOverProvisionWastePercent)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Fixed peak waste</dt>
                <dd className="font-semibold cw-tabular text-[var(--cw-amber)]">
                  {formatPercent(sim.fixedOverProvisionWastePercent)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Optimal reserved base</dt>
                <dd className="font-semibold cw-tabular">
                  {optimizer.optimal.reservedBaseInstances} × {optimizer.optimal.tierLabel}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">On-premise break-even</dt>
                <dd className="font-semibold cw-tabular">
                  {estimate.breakEven.breakEvenMonth !== null
                    ? `Month ${estimate.breakEven.breakEvenMonth}`
                    : "Beyond 48 mo"}
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={() => setCopilotOpen(true)}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--cw-violet-soft)] hover:bg-[var(--cw-violet)] text-[var(--cw-violet)] hover:text-white text-[13px] font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Ask CloudWise Copilot to Draft a Workload
          </button>
        </section>
      </div>
    </div>
  );
}
