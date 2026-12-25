"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Download, Lock, CheckCircle2, AlertTriangle } from "lucide-react";
import type { EstimateResponse } from "@/lib/calculations";
import { formatINR, formatPercent } from "@/lib/calculations/format";
import {
  TrafficCapacityChart,
  CostDistributionChart,
} from "@/components/charts/AuroraCharts";
import { downloadEstimatePdfReport } from "@/features/reporting/pdf-report";

interface ScenarioDetailResponse {
  id: string;
  name: string;
  isPublic: boolean;
  createdAt: string;
  snapshot: EstimateResponse | null;
}

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const share = searchParams.get("share");

  const [data, setData] = useState<ScenarioDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const query = share ? `?share=${encodeURIComponent(share)}` : "";
    fetch(`/api/scenarios/${params.id}${query}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Unable to load scenario.");
          return;
        }
        setData(json);
      })
      .catch(() => setError("Network error while loading scenario."))
      .finally(() => setLoading(false));
  }, [params.id, share]);

  if (loading) {
    return (
      <div className="p-10 text-center text-[13.5px] text-[var(--cw-ink-muted)]">
        Loading scenario snapshot...
      </div>
    );
  }

  if (error || !data?.snapshot) {
    return (
      <div className="rounded-2xl p-8 bg-[var(--cw-surface)] border border-[var(--cw-border)] text-center space-y-3">
        <Lock className="w-8 h-8 text-[var(--cw-rose)] mx-auto" />
        <h1 className="text-lg font-semibold">Scenario Unavailable</h1>
        <p className="text-[13px] text-[var(--cw-ink-secondary)]">
          {error ?? "This scenario could not be loaded."}
        </p>
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--cw-violet)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Scenarios
        </Link>
      </div>
    );
  }

  const estimate = data.snapshot;
  const sim = estimate.costs.simulations.iaasBestOnDemand;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1 text-[12px] text-[var(--cw-ink-muted)] hover:text-[var(--cw-violet)] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Scenarios
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{data.name}</h1>
          <p className="text-[13px] text-[var(--cw-ink-secondary)] mt-0.5">
            Read-only snapshot · Saved {new Date(data.createdAt).toLocaleString("en-IN")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadEstimatePdfReport(estimate)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white text-[13px] font-medium"
        >
          <Download className="w-4 h-4" /> Export PDF Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl p-5 bg-[var(--cw-sidebar)] text-white">
          <div className="text-[11px] uppercase tracking-wider text-[#B4A1FF]">Recommendation</div>
          <div className="text-2xl font-semibold mt-1">
            {estimate.recommendation.serviceModel} · {estimate.recommendation.deploymentModel}
          </div>
          <p className="text-[12px] text-[#D7D2E8] mt-2 leading-relaxed">
            {estimate.recommendation.serviceRationale}
          </p>
        </div>

        <div className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="text-[12px] text-[var(--cw-ink-muted)]">Lowest Monthly Cost</div>
          <div className="text-2xl font-semibold mt-1 cw-tabular">
            {formatINR(estimate.costs.lowestCostModel.totalMonthly)}
          </div>
          <div className="text-[12.5px] text-[var(--cw-teal)] mt-1">
            {estimate.costs.lowestCostModel.label}
          </div>
        </div>

        <div className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <div className="text-[12px] text-[var(--cw-ink-muted)]">Elasticity & SLA</div>
          <div className="text-2xl font-semibold mt-1 cw-tabular">
            {formatPercent(sim.slaCompliantPercent)}
          </div>
          <div className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-1 inline-flex items-center gap-1.5">
            {sim.slaBreachCount === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cw-teal)]" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-[var(--cw-rose)]" />
            )}
            {sim.slaBreachCount} breach hr · saves {formatINR(sim.monthlyMoneySaved)}/mo
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <h2 className="text-[14.5px] font-semibold mb-3">Traffic vs Effective Capacity</h2>
          <TrafficCapacityChart simulation={sim} height={260} />
        </section>
        <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <h2 className="text-[14.5px] font-semibold mb-3">Monthly Cost Breakdown</h2>
          <CostDistributionChart costs={estimate.costs} height={260} />
        </section>
      </div>
    </div>
  );
}
