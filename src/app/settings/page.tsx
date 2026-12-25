"use client";

import React from "react";
import { Moon, Sun, RotateCcw } from "lucide-react";
import { CLOUDWISE_RATES } from "@/config/cloudwise-rates";
import { useWorkspace } from "@/components/providers/WorkspaceContext";

export default function SettingsPage() {
  const { theme, toggleTheme, applyTemplate } = useWorkspace();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
          Workspace Settings
        </p>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Preferences & Rate Card</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex items-center justify-between">
          <div>
            <h2 className="text-[14.5px] font-semibold">Appearance</h2>
            <p className="text-[12.5px] text-[var(--cw-ink-muted)]">
              Toggle between CloudWise Aurora Light and Dark themes.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--cw-border)] hover:border-[var(--cw-violet)] text-[13px] font-medium"
          >
            {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            {theme === "light" ? "Switch to Dark" : "Switch to Light"}
          </button>
        </section>

        <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex items-center justify-between">
          <div>
            <h2 className="text-[14.5px] font-semibold">Reset Active Workload</h2>
            <p className="text-[12.5px] text-[var(--cw-ink-muted)]">
              Restore the default Food Delivery example profile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyTemplate("food-delivery")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--cw-border)] hover:border-[var(--cw-violet)] text-[13px] font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </section>
      </div>

      <section className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-3">
        <h2 className="text-[15px] font-semibold">
          Active Benchmark Rate Card (v{CLOUDWISE_RATES.metadata.rateCardVersion})
        </h2>
        <p className="text-[12.5px] text-[var(--cw-ink-muted)]">
          Source of truth: <code className="font-mono">src/config/cloudwise-rates.ts</code>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[12.5px]">
          <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
            <div className="font-semibold">IaaS Small / Medium / Large</div>
            <div className="text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
              ₹4 (100 RPS) · ₹8 (200 RPS) · ₹16 (400 RPS)/hr
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
            <div className="font-semibold">Reserved IaaS Discount</div>
            <div className="text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
              40% discount billed for all 720 hours/month
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
            <div className="font-semibold">PaaS App Instance</div>
            <div className="text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
              ₹6/hr · 150 RPS · max +1 instance/hour
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
            <div className="font-semibold">SaaS Per-User</div>
            <div className="text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
              ₹150/user/month · unlimited compute
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
            <div className="font-semibold">On-Premise Server</div>
            <div className="text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
              ₹2,40,000 / 36 mo + ₹3,000/mo upkeep (400 RPS)
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)]">
            <div className="font-semibold">Storage &amp; Outgoing Transfer</div>
            <div className="text-[var(--cw-ink-secondary)] mt-1 cw-tabular">
              ₹2/GB-month storage · ₹5/GB egress
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
