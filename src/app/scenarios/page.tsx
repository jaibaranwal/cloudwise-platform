"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Trash2, ExternalLink, Plus, Database, Check, Lock, Globe } from "lucide-react";
import { formatINR } from "@/lib/calculations/format";

interface ScenarioItem {
  id: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  isOwner: boolean;
  createdAt: string;
  shareToken: string | null;
  serviceModel: string | null;
  deploymentModel: string | null;
  lowestCostModel: string | null;
  monthlyTotalInr: number;
  elasticitySavings: number;
  slaBreachHours: number;
  users: number;
  peakRps: number;
}

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [databaseConfigured, setDatabaseConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadScenarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to load scenarios.");
        return;
      }
      setDatabaseConfigured(Boolean(data.databaseConfigured));
      setScenarios(data.scenarios ?? []);
    } catch {
      setError("Network error while loading scenarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadScenarios();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Network error while deleting scenario.");
    }
  };

  const handleToggleVisibility = async (item: ScenarioItem) => {
    setError(null);
    try {
      const nextPublic = !item.isPublic;
      const res = await fetch(`/api/scenarios/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update sharing settings.");
        return;
      }
      setScenarios((prev) =>
        prev.map((s) =>
          s.id === item.id
            ? { ...s, isPublic: Boolean(data.isPublic), shareToken: data.shareToken ?? null }
            : s
        )
      );
    } catch {
      setError("Network error while updating sharing settings.");
    }
  };

  const handleCopyLink = async (item: ScenarioItem) => {
    const sharePath = item.shareToken
      ? `/scenario/${item.id}?share=${item.shareToken}`
      : `/scenario/${item.id}`;
    const fullUrl = `${window.location.origin}${sharePath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError("Clipboard copy failed. Open the scenario to copy the URL.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
            Module 5 · Scenario Persistence
          </p>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">Saved Scenarios</h1>
          <p className="text-[13.5px] text-[var(--cw-ink-secondary)] mt-1">
            Stored in Neon PostgreSQL with unguessable shareable read-only tokens.
          </p>
        </div>

        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white text-[13px] font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Scenario
        </Link>
      </div>

      {!databaseConfigured && (
        <div className="p-5 rounded-2xl bg-[var(--cw-surface)] border border-dashed border-[var(--cw-border-strong)] flex items-start gap-3">
          <Database className="w-5 h-5 text-[var(--cw-amber)] shrink-0 mt-0.5" />
          <div>
            <div className="text-[14px] font-semibold">PostgreSQL Not Yet Connected</div>
            <p className="text-[12.5px] text-[var(--cw-ink-secondary)] mt-1">
              Set <code className="font-mono">DATABASE_URL</code> and <code className="font-mono">DIRECT_URL</code> to your Neon PostgreSQL Free connection string to persist and share scenarios across sessions.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-[var(--cw-rose-soft)] text-[var(--cw-rose)] text-[13px]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl bg-[var(--cw-surface)] border border-[var(--cw-border)] animate-pulse"
            />
          ))}
        </div>
      ) : scenarios.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-[var(--cw-surface)] border border-[var(--cw-border)]">
          <p className="text-[15px] font-semibold">No saved scenarios found</p>
          <p className="text-[13px] text-[var(--cw-ink-muted)] mt-1">
            Configure a workload in New Analysis and save it to generate a shareable link.
          </p>
          <Link
            href="/analyze"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cw-violet)] text-white text-[13px] font-medium"
          >
            Create First Scenario
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenarios.map((s) => (
            <article
              key={s.id}
              className="rounded-2xl p-5 bg-[var(--cw-surface)] border border-[var(--cw-border)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-semibold">{s.name}</h2>
                    <p className="text-[12px] text-[var(--cw-ink-muted)] mt-0.5">
                      {s.serviceModel} · {s.deploymentModel} · {s.users.toLocaleString("en-IN")} users · {Math.round(s.peakRps)} peak RPS
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[16px] font-semibold cw-tabular text-[var(--cw-violet)]">
                      {formatINR(s.monthlyTotalInr)}
                    </div>
                    <div className="text-[11px] text-[var(--cw-ink-muted)]">per month</div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[11.5px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                      s.isPublic
                        ? "bg-[var(--cw-violet-soft)] text-[var(--cw-violet)]"
                        : "bg-[var(--cw-mist)] text-[var(--cw-ink-secondary)]"
                    }`}
                  >
                    {s.isPublic ? (
                      <>
                        <Globe className="w-3 h-3" /> Public
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" /> Private
                      </>
                    )}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--cw-mist)] text-[var(--cw-ink-secondary)]">
                    Best: {s.lowestCostModel}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--cw-teal-soft)] text-[var(--cw-teal)]">
                    Saves {formatINR(s.elasticitySavings)}/mo
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full ${
                      s.slaBreachHours === 0
                        ? "bg-[var(--cw-teal-soft)] text-[var(--cw-teal)]"
                        : "bg-[var(--cw-rose-soft)] text-[var(--cw-rose)]"
                    }`}
                  >
                    {s.slaBreachHours} SLA breach hr
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--cw-border)] flex items-center justify-between gap-2">
                <Link
                  href={s.shareToken ? `/scenario/${s.id}?share=${s.shareToken}` : `/scenario/${s.id}`}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--cw-violet)] hover:underline"
                >
                  Open Snapshot <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <div className="flex items-center gap-2">
                  {s.isOwner && (
                    <button
                      type="button"
                      onClick={() => void handleToggleVisibility(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cw-border)] text-[12px] hover:border-[var(--cw-violet)]"
                    >
                      {s.isPublic ? (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Make Private
                        </>
                      ) : (
                        <>
                          <Globe className="w-3.5 h-3.5" /> Enable Sharing
                        </>
                      )}
                    </button>
                  )}
                  {s.isOwner && s.isPublic && s.shareToken && (
                    <button
                      type="button"
                      onClick={() => void handleCopyLink(s)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--cw-border)] text-[12px] hover:border-[var(--cw-violet)]"
                    >
                      {copiedId === s.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--cw-teal)]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy Link
                        </>
                      )}
                    </button>
                  )}
                  {s.isOwner && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(s.id)}
                      className="p-1.5 rounded-lg border border-[var(--cw-border)] text-[var(--cw-rose)] hover:bg-[var(--cw-rose-soft)]"
                      aria-label="Delete scenario"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
