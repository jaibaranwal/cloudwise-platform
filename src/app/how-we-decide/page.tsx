"use client";

import React from "react";
import { ShieldCheck, CheckCircle2, XCircle } from "lucide-react";
import { DECISION_RULES } from "@/lib/calculations/recommendations";
import { useWorkspace } from "@/components/providers/WorkspaceContext";

export default function HowWeDecidePage() {
  const { estimate } = useWorkspace();
  const { recommendation, workload } = estimate;
  const triggeredIds = new Set(recommendation.rulesTriggered.map((r) => r.id));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
          Module 2 · Transparent Rule Engine
        </p>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">How We Decide</h1>
        <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1 max-w-2xl">
          Every CloudWise architecture recommendation is produced by deterministic, auditable rules. Natural-language AI assists only with form extraction and can never override these decisions.
        </p>
      </div>

      {/* Current workload evaluation */}
      <section className="rounded-2xl p-5 bg-[var(--cw-sidebar)] text-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#B4A1FF] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Active Evaluation for {workload.name}
            </div>
            <div className="text-2xl font-semibold mt-1">
              {recommendation.serviceModel} · {recommendation.deploymentModel} Deployment
            </div>
          </div>
          <div className="text-[12px] text-[#C8C2E0]">
            Triggered: <strong className="text-[#4CE8CE]">{recommendation.serviceRuleId}</strong> &amp;{" "}
            <strong className="text-[#4CE8CE]">{recommendation.deploymentRuleId}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px] text-[#D7D2E8]">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-[#B4A1FF] mb-1">
              Why {recommendation.serviceModel}
            </div>
            <p>{recommendation.serviceRationale}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-[#4CE8CE] mb-1">
              Why {recommendation.deploymentModel}
            </div>
            <p>{recommendation.deploymentRationale}</p>
          </div>
        </div>
      </section>

      {/* Rulebook table */}
      <section className="rounded-2xl bg-[var(--cw-surface)] border border-[var(--cw-border)] overflow-hidden">
        <div className="p-5 border-b border-[var(--cw-border)]">
          <h2 className="text-[15px] font-semibold">Complete Deterministic Rule Catalog</h2>
          <p className="text-[12.5px] text-[var(--cw-ink-muted)]">
            Rules are evaluated in ascending priority order within each category.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-[var(--cw-surface-alt)] text-[11px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
              <tr>
                <th className="py-3 px-4">Rule ID</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cw-border)]">
              {DECISION_RULES.map((rule) => {
                const active = triggeredIds.has(rule.id);
                return (
                  <tr
                    key={rule.id}
                    className={active ? "bg-[var(--cw-violet-soft)]/35" : ""}
                  >
                    <td className="py-3 px-4 font-mono text-[12px] font-semibold whitespace-nowrap">
                      {rule.id}
                      {active && (
                        <span className="ml-2 inline-block px-1.5 py-0.5 rounded text-[10px] font-sans font-semibold bg-[var(--cw-violet)] text-white">
                          Matched
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 capitalize text-[var(--cw-ink-secondary)]">
                      {rule.category}
                    </td>
                    <td className="py-3 px-4 font-semibold">{rule.outcome}</td>
                    <td className="py-3 px-4 font-mono text-[11.5px] text-[var(--cw-ink-secondary)]">
                      {rule.condition}
                    </td>
                    <td className="py-3 px-4 text-[var(--cw-ink-secondary)]">{rule.rationale}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Alternatives evaluation */}
      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4">
        <h2 className="text-[15px] font-semibold">Alternatives Considered for Current Workload</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendation.alternatives.map((alt) => (
            <div
              key={`${alt.category}-${alt.model}`}
              className={`p-3.5 rounded-xl border ${
                alt.selected
                  ? "border-[var(--cw-teal)] bg-[var(--cw-teal-soft)]/30"
                  : "border-[var(--cw-border)] bg-[var(--cw-surface-alt)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-semibold text-[13.5px] flex items-center gap-2">
                  {alt.selected ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--cw-teal)]" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[var(--cw-ink-muted)]" />
                  )}
                  {alt.model}
                </div>
                <span className="text-[10.5px] uppercase tracking-wider text-[var(--cw-ink-muted)]">
                  {alt.category}
                </span>
              </div>
              <p className="text-[12px] text-[var(--cw-ink-secondary)] mt-1.5 leading-relaxed">
                {alt.reason}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
