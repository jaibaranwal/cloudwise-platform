"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2, AlertCircle, ArrowRight, RotateCcw } from "lucide-react";
import { WORKLOAD_TEMPLATES } from "@/config/workload-templates";
import { useWorkspace } from "@/components/providers/WorkspaceContext";
import { formatHourLabel, formatINR } from "@/lib/calculations/format";
import { workloadInputSchema } from "@/lib/validation/workload";

export default function AnalyzePage() {
  const router = useRouter();
  const {
    workload,
    updateWorkload,
    applyTemplate,
    estimate,
    estimateLoading,
    estimateError,
    estimateIssues,
    user,
    databaseConfigured,
  } = useWorkspace();
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: "ok" | "error"; text: string; url?: string } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleRpsChange = (hour: number, raw: string) => {
    const val = raw === "" ? 0 : Math.max(0, Number(raw));
    if (!Number.isFinite(val)) return;
    const next = [...workload.hourlyRps];
    next[hour] = val;
    updateWorkload({ hourlyRps: next, templateId: undefined });
  };

  const handleSaveScenario = async () => {
    setSaveMessage(null);
    setValidationError(null);
    const parsed = workloadInputSchema.safeParse(workload);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Please review your inputs.");
      return;
    }

    if (!user) {
      setSaveMessage({
        type: "error",
        text: "Please sign in before saving scenarios. New scenarios default to private.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workload: parsed.data, isPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMessage({ type: "error", text: data.error ?? "Unable to save scenario." });
        return;
      }
      setSaveMessage({
        type: "ok",
        text: data.isPublic
          ? "Scenario saved publicly with a shareable link."
          : "Scenario saved privately to your account.",
        url: data.shareUrl,
      });
    } catch {
      setSaveMessage({ type: "error", text: "Network error while saving scenario." });
    } finally {
      setSaving(false);
    }
  };

  const peakRps = Math.max(0, ...workload.hourlyRps);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
            Module 1 · Workload Analyzer
          </p>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">
            Configure your workload profile
          </h1>
          <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1">
            Select an editable example traffic profile or enter exact 24-hour request-per-second values.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-[12.5px] text-[var(--cw-ink-secondary)] px-3 py-2 rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface)] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="accent-[var(--cw-violet)]"
            />
            Make public &amp; shareable
          </label>
          <button
            type="button"
            onClick={() => void handleSaveScenario()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] disabled:opacity-60 text-white text-[13px] font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : isPublic ? "Save Public Scenario" : "Save Private Scenario"}
          </button>
        </div>
      </div>

      {!databaseConfigured && (
        <div className="p-3.5 rounded-xl bg-[var(--cw-amber-soft)] border border-[var(--cw-amber)]/30 text-[12.5px] text-[var(--cw-amber)] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          Live estimation, charts, optimization, and PDF export work offline. Saving to cloud scenarios requires Neon <code className="font-mono">DATABASE_URL</code>.
        </div>
      )}

      {(validationError || (estimateError && estimateIssues.length > 0)) && (
        <div className="p-3.5 rounded-xl bg-[var(--cw-rose-soft)] text-[var(--cw-rose)] text-[13px] space-y-1">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {validationError ?? estimateError}
          </div>
          {estimateIssues.map((issue, idx) => (
            <div key={idx} className="text-[12px] pl-6">
              {issue.path ? `${issue.path}: ` : ""}
              {issue.message}
            </div>
          ))}
        </div>
      )}

      {!user && (
        <div className="p-3.5 rounded-xl bg-[var(--cw-violet-soft)]/60 border border-[var(--cw-violet)]/20 text-[12.5px] text-[var(--cw-ink-secondary)] flex flex-wrap items-center justify-between gap-2">
          <span>
            Live analysis runs via <code className="font-mono">POST /api/estimate</code>. Sign in to save private scenarios to your account.
          </span>
          <Link href="/auth" className="font-semibold text-[var(--cw-violet)] hover:underline">
            Sign In →
          </Link>
        </div>
      )}

      {saveMessage && (
        <div
          className={`p-3.5 rounded-xl text-[13px] flex flex-wrap items-center justify-between gap-2 ${
            saveMessage.type === "ok"
              ? "bg-[var(--cw-teal-soft)] text-[var(--cw-teal)]"
              : "bg-[var(--cw-rose-soft)] text-[var(--cw-rose)]"
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            {saveMessage.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            {saveMessage.text}
          </span>
          {saveMessage.url && (
            <Link href={saveMessage.url} className="underline font-semibold">
              Open Shareable Scenario →
            </Link>
          )}
        </div>
      )}

      {/* Example traffic profiles */}
      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-[14.5px] font-semibold">Example Traffic Profiles</h2>
            <p className="text-[12px] text-[var(--cw-ink-muted)]">
              Pre-configured example traffic profiles — click any profile to populate and customize freely.
            </p>
          </div>
          <span className="text-[11px] uppercase tracking-wider font-medium px-2.5 py-0.5 rounded-full bg-[var(--cw-mist)] text-[var(--cw-ink-secondary)]">
            Editable Examples
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {WORKLOAD_TEMPLATES.map((tpl) => {
            const selected = workload.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  selected
                    ? "border-[var(--cw-violet)] bg-[var(--cw-violet-soft)]/50"
                    : "border-[var(--cw-border)] bg-[var(--cw-surface-alt)] hover:border-[var(--cw-border-strong)]"
                }`}
              >
                <div className="text-[10.5px] uppercase tracking-wider text-[var(--cw-ink-muted)] font-medium">
                  {tpl.category}
                </div>
                <div className="text-[13px] font-semibold mt-1">{tpl.name}</div>
                <div className="text-[11.5px] text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
                  {tpl.users.toLocaleString("en-IN")} users · {Math.max(...tpl.hourlyRps)} peak RPS
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form fields */}
        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4">
            <h2 className="text-[14.5px] font-semibold">Core Workload Parameters</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">
                  Workload Name
                </span>
                <input
                  type="text"
                  value={workload.name}
                  onChange={(e) => updateWorkload({ name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] focus:outline-none focus:border-[var(--cw-violet)]"
                />
              </label>

              <label className="block">
                <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">
                  Active Users (used for SaaS pricing)
                </span>
                <input
                  type="number"
                  min={1}
                  value={workload.users}
                  onChange={(e) =>
                    updateWorkload({ users: Math.max(1, Math.round(Number(e.target.value) || 1)) })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] cw-tabular focus:outline-none focus:border-[var(--cw-violet)]"
                />
              </label>

              <label className="block">
                <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">
                  Application Type
                </span>
                <select
                  value={workload.appType}
                  onChange={(e) =>
                    updateWorkload({ appType: e.target.value as "custom" | "ready_made" })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] focus:outline-none focus:border-[var(--cw-violet)]"
                >
                  <option value="custom">Custom Application</option>
                  <option value="ready_made">Ready-to-Use Software (Turnkey)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">
                  Storage Required (GB)
                </span>
                <input
                  type="number"
                  min={0}
                  value={workload.storageGb}
                  onChange={(e) =>
                    updateWorkload({ storageGb: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] cw-tabular focus:outline-none focus:border-[var(--cw-violet)]"
                />
              </label>

              <label className="block">
                <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">
                  Outgoing Data Transfer (GB / month)
                </span>
                <input
                  type="number"
                  min={0}
                  value={workload.egressGb}
                  onChange={(e) =>
                    updateWorkload({ egressGb: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] cw-tabular focus:outline-none focus:border-[var(--cw-violet)]"
                />
              </label>
            </div>
          </section>

          <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-3">
            <h2 className="text-[14.5px] font-semibold">Governance & Architecture Constraints</h2>
            <p className="text-[12px] text-[var(--cw-ink-muted)]">
              These boolean rules deterministically select your Service and Deployment model.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                {
                  key: "requiresOsControl" as const,
                  title: "OS-Level Control Required",
                  desc: "Kernel tuning, custom packages, or direct VM administration.",
                },
                {
                  key: "dataMustStayOnPrem" as const,
                  title: "Data Must Stay On-Site",
                  desc: "Regulated or internal datasets cannot reside in public cloud.",
                },
                {
                  key: "prefersManagedRuntime" as const,
                  title: "Managed Runtime Preferred",
                  desc: "Offload patching and scaling to a PaaS runtime where allowed.",
                },
                {
                  key: "needsExternalCloudConnectivity" as const,
                  title: "External Cloud Connectivity",
                  desc: "Connects local systems with external cloud APIs or bursts.",
                },
                {
                  key: "sharedCommunityGovernance" as const,
                  title: "Shared Community Governance",
                  desc: "Multi-organization shared compliance and pooled infrastructure.",
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] cursor-pointer hover:border-[var(--cw-violet)]/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(workload[item.key])}
                    onChange={(e) => updateWorkload({ [item.key]: e.target.checked })}
                    className="mt-0.5 accent-[var(--cw-violet)]"
                  />
                  <div>
                    <div className="text-[13px] font-medium">{item.title}</div>
                    <div className="text-[11.5px] text-[var(--cw-ink-muted)] mt-0.5">
                      {item.desc}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* 24-hour RPS editor */}
          <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[14.5px] font-semibold">24-Hour Traffic Profile (RPS)</h2>
                <p className="text-[12px] text-[var(--cw-ink-muted)]">
                  Explicit request-per-second demand per hour. Never inferred silently from user count.
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateWorkload({ hourlyRps: Array(24).fill(50), templateId: undefined })}
                className="inline-flex items-center gap-1.5 text-[12px] text-[var(--cw-ink-secondary)] hover:text-[var(--cw-violet)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Set Flat 50 RPS
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 pt-1">
              {workload.hourlyRps.map((rps, hour) => (
                <label
                  key={hour}
                  className="p-2 rounded-lg border border-[var(--cw-border)] bg-[var(--cw-surface-alt)]"
                >
                  <span className="block text-[10.5px] font-medium text-[var(--cw-ink-muted)] cw-tabular">
                    {formatHourLabel(hour)}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={rps}
                    onChange={(e) => handleRpsChange(hour, e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-[13px] font-semibold cw-tabular focus:outline-none text-[var(--cw-ink)]"
                  />
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Review Summary */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="sticky top-22 rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4">
            <div className="text-[12px] uppercase tracking-wider font-semibold text-[var(--cw-violet)] flex items-center justify-between">
              <span>Live Review Summary</span>
              {estimateLoading && (
                <span className="text-[11px] font-normal normal-case text-[var(--cw-ink-muted)]">
                  Updating…
                </span>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[var(--cw-sidebar)] text-white">
              <div className="text-[11px] uppercase tracking-wider text-[#B4A1FF]">
                Recommended Stack
              </div>
              <div className="text-2xl font-semibold mt-1">
                {estimate.recommendation.serviceModel} · {estimate.recommendation.deploymentModel}
              </div>
              <p className="text-[12px] text-[#D7D2E8] mt-2 leading-relaxed">
                {estimate.recommendation.deploymentRationale}
              </p>
            </div>

            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Peak Demand</dt>
                <dd className="font-semibold cw-tabular">{peakRps} RPS</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Lowest Monthly Model</dt>
                <dd className="font-semibold text-right">
                  {estimate.costs.lowestCostModel.label}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Estimated Monthly Total</dt>
                <dd className="font-semibold cw-tabular text-[var(--cw-violet)]">
                  {formatINR(estimate.costs.lowestCostModel.totalMonthly)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Storage Fee</dt>
                <dd className="cw-tabular">{formatINR(estimate.costs.storageMonthly)}/mo</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--cw-ink-secondary)]">Transfer Fee</dt>
                <dd className="cw-tabular">{formatINR(estimate.costs.transferMonthly)}/mo</dd>
              </div>
            </dl>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => router.push("/costs")}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white text-[13px] font-medium transition-colors"
              >
                Inspect Cost Intelligence
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/elasticity"
                className="w-full inline-flex items-center justify-center py-2.5 rounded-xl border border-[var(--cw-border)] hover:border-[var(--cw-violet)] text-[13px] font-medium transition-colors"
              >
                Open Elasticity Lab
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
