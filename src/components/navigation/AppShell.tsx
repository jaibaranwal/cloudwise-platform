"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  SlidersHorizontal,
  IndianRupee,
  Activity,
  FolderKanban,
  GitCompare,
  FileBarChart2,
  BookOpenCheck,
  Settings,
  UserCircle2,
  Moon,
  Sun,
  Sparkles,
  Menu,
  X,
  PanelRightClose,
  PanelRightOpen,
  Send,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  ArrowRight,
} from "lucide-react";
import { CloudWiseLogo } from "@/components/brand/CloudWiseLogo";
import { useWorkspace } from "@/components/providers/WorkspaceContext";
import { parseWorkloadInBrowser, LOCAL_MODEL_ID } from "@/lib/ai/browser-copilot";
import type { ParseWorkloadOutput } from "@/lib/ai/workload-parser";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/analyze", label: "New Analysis", icon: SlidersHorizontal },
  { href: "/costs", label: "Cost Intelligence", icon: IndianRupee },
  { href: "/elasticity", label: "Elasticity Lab", icon: Activity },
  { href: "/scenarios", label: "Scenarios", icon: FolderKanban },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpenCheck },
];

const QUICK_PROMPTS = [
  "Build a food delivery application for 5,000 customers, with 80 GB storage, high dinner-time traffic and no requirement for operating system control.",
  "Enterprise ERP for 2,500 users, 300 GB storage, data must stay on-site with external cloud connectivity.",
  "Ready-made SaaS workspace for 400 employees, 120 GB storage, no OS control needed.",
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    copilotOpen,
    setCopilotOpen,
    user,
    applyCopilotExtraction,
    workload,
    estimate,
    estimateLoading,
    estimateError,
    isEstimateStale,
    retryEstimate,
  } = useWorkspace();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [useLocalModel, setUseLocalModel] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [result, setResult] = useState<ParseWorkloadOutput | null>(null);
  const [appliedBanner, setAppliedBanner] = useState(false);

  const handleCopilotSubmit = async (inputText?: string) => {
    const query = (inputText ?? prompt).trim();
    if (!query || isParsing) return;
    setPrompt(query);
    setAppliedBanner(false);
    setIsParsing(true);
    setStatusText(useLocalModel ? "Preparing local model..." : "Extracting workload fields...");
    try {
      const out = await parseWorkloadInBrowser(query, {
        useLocalModel,
        onProgress: (msg) => setStatusText(msg),
      });
      setResult(out);
    } finally {
      setIsParsing(false);
      setStatusText(null);
    }
  };

  const handleApproveExtraction = () => {
    if (!result) return;
    applyCopilotExtraction(result.extraction);
    setAppliedBanner(true);
    router.push("/analyze");
  };

  return (
    <div className="min-h-screen flex bg-[var(--cw-ivory)] text-[var(--cw-ink)]">
      {/* Mobile sidebar backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* LEFT SIDEBAR — Deep Midnight Purple */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-50 h-screen w-[244px] shrink-0 flex flex-col bg-[var(--cw-sidebar)] border-r border-[var(--cw-sidebar-border)] transition-transform duration-200",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--cw-sidebar-border)]">
          <Link href="/" onClick={() => setMobileNavOpen(false)}>
            <CloudWiseLogo tone="light" />
          </Link>
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg text-[var(--cw-sidebar-muted)] hover:text-white hover:bg-[var(--cw-sidebar-hover)]"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-[var(--cw-sidebar-active)] text-white shadow-[inset_0_0_0_1px_rgba(139,110,255,0.35)]"
                    : "text-[var(--cw-sidebar-text)] hover:bg-[var(--cw-sidebar-hover)] hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 shrink-0",
                    active ? "text-[#9F86FF]" : "text-[var(--cw-sidebar-muted)]"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-[var(--cw-sidebar-border)] space-y-1">
          <Link
            href="/settings"
            onClick={() => setMobileNavOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-colors",
              pathname === "/settings"
                ? "bg-[var(--cw-sidebar-active)] text-white"
                : "text-[var(--cw-sidebar-text)] hover:bg-[var(--cw-sidebar-hover)]"
            )}
          >
            <Settings className="w-4 h-4 text-[var(--cw-sidebar-muted)]" />
            <span>Settings</span>
          </Link>

          <Link
            href="/auth"
            onClick={() => setMobileNavOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-colors",
              pathname === "/auth"
                ? "bg-[var(--cw-sidebar-active)] text-white"
                : "text-[var(--cw-sidebar-text)] hover:bg-[var(--cw-sidebar-hover)]"
            )}
          >
            <UserCircle2 className="w-4 h-4 text-[var(--cw-sidebar-muted)]" />
            <span className="truncate">{user ? user.name : "Account / Sign In"}</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] text-[var(--cw-sidebar-text)] hover:bg-[var(--cw-sidebar-hover)] transition-colors"
          >
            <span className="flex items-center gap-3">
              {theme === "light" ? (
                <Moon className="w-4 h-4 text-[var(--cw-sidebar-muted)]" />
              ) : (
                <Sun className="w-4 h-4 text-[#F0A83F]" />
              )}
              <span>{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[var(--cw-sidebar-muted)]">
              {theme}
            </span>
          </button>
        </div>
      </aside>

      {/* CENTER MAIN WORKSPACE */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top contextual bar */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-7 flex items-center justify-between border-b border-[var(--cw-border)] bg-[var(--cw-ivory)]/90 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg border border-[var(--cw-border)] bg-[var(--cw-surface)] text-[var(--cw-ink)]"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider font-medium text-[var(--cw-ink-muted)] truncate flex items-center gap-2">
                <span>Active Workload</span>
                {estimateLoading && (
                  <span className="text-[var(--cw-violet)] normal-case tracking-normal font-normal">
                    · Syncing with API…
                  </span>
                )}
                {!estimateLoading && !estimateError && !isEstimateStale && (
                  <span className="text-[var(--cw-teal)] normal-case tracking-normal font-normal">
                    · API verified
                  </span>
                )}
              </div>
              <div className="text-[14px] font-semibold text-[var(--cw-ink)] truncate">
                {workload.name}
                <span className="hidden sm:inline font-normal text-[var(--cw-ink-muted)]">
                  {" "}
                  · {estimate.recommendation.serviceModel} / {estimate.recommendation.deploymentModel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/analyze"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-medium bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white transition-colors"
            >
              Configure Workload
            </Link>
            <button
              type="button"
              onClick={() => setCopilotOpen(!copilotOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium border border-[var(--cw-border)] bg-[var(--cw-surface)] hover:border-[var(--cw-violet)] text-[var(--cw-ink)] transition-colors"
              aria-label="Toggle CloudWise Copilot"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--cw-violet)]" />
              <span className="hidden sm:inline">Copilot</span>
              {copilotOpen ? (
                <PanelRightClose className="w-3.5 h-3.5 text-[var(--cw-ink-muted)]" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5 text-[var(--cw-ink-muted)]" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 max-w-[1280px] w-full mx-auto">
          {estimateError && (
            <div className="mb-4 p-3.5 rounded-xl bg-[var(--cw-rose-soft)] border border-[var(--cw-rose)]/30 text-[var(--cw-rose)] text-[13px] flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {estimateError}
                {isEstimateStale && " (Displayed figures may be out of date.)"}
              </span>
              <button
                type="button"
                onClick={retryEstimate}
                className="px-2.5 py-1 rounded-lg bg-[var(--cw-rose)] text-white text-[12px] font-medium"
              >
                Retry
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* RIGHT CONTEXTUAL AI PANEL — CloudWise Copilot */}
      {copilotOpen && (
        <aside className="fixed xl:sticky top-0 right-0 z-40 h-screen w-[330px] max-w-[92vw] shrink-0 flex flex-col border-l border-[var(--cw-border)] bg-[var(--cw-surface)] shadow-[var(--cw-shadow-md)] xl:shadow-none">
          <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--cw-border)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--cw-violet-soft)] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[var(--cw-violet)]" />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold leading-tight">CloudWise Copilot</div>
                <div className="text-[11px] text-[var(--cw-ink-muted)]">
                  Local extraction · No paid APIs
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCopilotOpen(false)}
              className="p-1.5 rounded-lg text-[var(--cw-ink-muted)] hover:bg-[var(--cw-mist)]"
              aria-label="Close Copilot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="p-3 rounded-xl bg-[var(--cw-surface-alt)] border border-[var(--cw-border)] text-[12px] text-[var(--cw-ink-secondary)] leading-relaxed">
              Describe your workload in plain language. Copilot extracts structured fields for your
              review and never overrides the deterministic decision engine.
            </div>

            {/* Lazy browser model toggle */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] cursor-pointer">
              <input
                type="checkbox"
                checked={useLocalModel}
                onChange={(e) => setUseLocalModel(e.target.checked)}
                className="mt-0.5 accent-[var(--cw-violet)]"
              />
              <div className="text-[11.5px] leading-snug">
                <div className="font-medium text-[var(--cw-ink)] flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[var(--cw-teal)]" />
                  Load Browser Model (WebGPU/WASM)
                </div>
                <div className="text-[var(--cw-ink-muted)] mt-0.5">
                  Lazy-loads <code className="text-[10.5px]">{LOCAL_MODEL_ID}</code> locally via
                  Transformers.js. Leave off for instant structured fallback.
                </div>
              </div>
            </label>

            {/* Quick suggestions */}
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--cw-ink-muted)] mb-2">
                Try an example
              </div>
              <div className="space-y-1.5">
                {QUICK_PROMPTS.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void handleCopilotSubmit(q)}
                    className="w-full text-left p-2.5 rounded-lg border border-[var(--cw-border)] hover:border-[var(--cw-violet)] hover:bg-[var(--cw-violet-soft)]/40 text-[11.5px] text-[var(--cw-ink-secondary)] transition-colors line-clamp-2"
                  >
                    “{q}”
                  </button>
                ))}
              </div>
            </div>

            {statusText && (
              <div className="p-3 rounded-xl bg-[var(--cw-violet-soft)] text-[var(--cw-violet)] text-[12px] font-medium">
                {statusText}
              </div>
            )}

            {/* Extraction output preview */}
            {result && (
              <div className="p-3.5 rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--cw-teal-soft)] text-[var(--cw-teal)]">
                    <CheckCircle2 className="w-3 h-3" />
                    {result.engine === "local-transformer"
                      ? "Local Model Output"
                      : "Deterministic Fallback"}
                  </span>
                  <span className="text-[11px] text-[var(--cw-ink-muted)] cw-tabular">
                    {Math.round(result.extraction.confidence * 100)}% conf.
                  </span>
                </div>

                <p className="text-[11.5px] text-[var(--cw-ink-secondary)] leading-relaxed">
                  {result.notice}
                </p>

                <pre className="p-2.5 rounded-lg bg-[var(--cw-sidebar)] text-[#E2DDF3] text-[10.5px] overflow-x-auto leading-relaxed">
                  {JSON.stringify(
                    {
                      name: result.extraction.name,
                      users: result.extraction.users,
                      storageGb: result.extraction.storageGb,
                      egressGb: result.extraction.egressGb,
                      requiresOsControl: result.extraction.requiresOsControl,
                      dataMustStayOnPrem: result.extraction.dataMustStayOnPrem,
                      appType: result.extraction.appType,
                      templateId: result.extraction.templateId,
                    },
                    null,
                    2
                  )}
                </pre>

                {result.extraction.missingFields.length > 0 && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[var(--cw-amber-soft)] text-[var(--cw-amber)] text-[11.5px]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      Missing details:{" "}
                      <strong>{result.extraction.missingFields.join(", ")}</strong>. You can review
                      and adjust these in the form before estimating.
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleApproveExtraction}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] text-white text-[12.5px] font-medium transition-colors"
                >
                  Apply to Workload Form
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {appliedBanner && (
                  <div className="text-[11.5px] text-[var(--cw-teal)] font-medium text-center">
                    Applied! Review fields in New Analysis.
                  </div>
                )}
              </div>
            )}
          </div>

          <form
            className="p-3 border-t border-[var(--cw-border)] bg-[var(--cw-surface)]"
            onSubmit={(e) => {
              e.preventDefault();
              void handleCopilotSubmit();
            }}
          >
            <div className="relative">
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe users, storage, egress, spikes, OS control..."
                className="w-full resize-none rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3 py-2.5 pr-11 text-[12.5px] text-[var(--cw-ink)] placeholder:text-[var(--cw-ink-muted)] focus:outline-none focus:border-[var(--cw-violet)]"
              />
              <button
                type="submit"
                disabled={isParsing || prompt.trim().length < 3}
                className="absolute right-2 bottom-2.5 p-2 rounded-lg bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] disabled:opacity-40 text-white transition-colors"
                aria-label="Extract workload"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </aside>
      )}
    </div>
  );
}
