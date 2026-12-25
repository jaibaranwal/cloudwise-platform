"use client";

import React, { useState } from "react";
import { LogOut, ShieldCheck, AlertCircle } from "lucide-react";
import { useWorkspace } from "@/components/providers/WorkspaceContext";

export default function AuthPage() {
  const { user, setUser, refreshAuth, databaseConfigured } = useWorkspace();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = mode === "login" ? { email, password } : { name, email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      setUser(data.user);
      await refreshAuth();
    } catch {
      setError("Network error while contacting authentication service.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    await refreshAuth();
  };

  return (
    <div className="max-w-md mx-auto py-8 space-y-5">
      <div>
        <p className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[var(--cw-violet)]">
          Account &amp; Ownership
        </p>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">
          {user ? "Your CloudWise Profile" : mode === "login" ? "Sign In" : "Create Account"}
        </h1>
      </div>

      {!databaseConfigured && (
        <div className="p-3.5 rounded-xl bg-[var(--cw-amber-soft)] text-[var(--cw-amber)] text-[12.5px] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          Database authentication requires a configured PostgreSQL <code className="font-mono">DATABASE_URL</code>.
        </div>
      )}

      {user ? (
        <div className="rounded-2xl p-6 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--cw-violet-soft)] flex items-center justify-center text-[var(--cw-violet)] font-semibold">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="font-semibold">{user.name}</div>
              <div className="text-[12.5px] text-[var(--cw-ink-muted)]">{user.email}</div>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--cw-teal-soft)] text-[var(--cw-teal)] text-[12.5px] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            Protected HTTP-only session active. Your private scenarios are owner-scoped.
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--cw-border)] hover:border-[var(--cw-rose)] text-[var(--cw-rose)] text-[13px] font-medium"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-2xl p-6 bg-[var(--cw-surface)] border border-[var(--cw-border)] space-y-4"
        >
          <div className="flex rounded-xl bg-[var(--cw-surface-alt)] p-1 border border-[var(--cw-border)]">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                  mode === m
                    ? "bg-[var(--cw-violet)] text-white"
                    : "text-[var(--cw-ink-secondary)]"
                }`}
              >
                {m === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[var(--cw-rose-soft)] text-[var(--cw-rose)] text-[12.5px]">
              {error}
            </div>
          )}

          {mode === "register" && (
            <label className="block">
              <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">Full Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] focus:outline-none focus:border-[var(--cw-violet)]"
              />
            </label>
          )}

          <label className="block">
            <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] focus:outline-none focus:border-[var(--cw-violet)]"
            />
          </label>

          <label className="block">
            <span className="text-[12px] font-medium text-[var(--cw-ink-secondary)]">Password</span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--cw-border)] bg-[var(--cw-surface-alt)] px-3.5 py-2 text-[13.5px] focus:outline-none focus:border-[var(--cw-violet)]"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[var(--cw-violet)] hover:bg-[var(--cw-violet-hover)] disabled:opacity-50 text-white text-[13.5px] font-medium transition-colors"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Free Account"}
          </button>
        </form>
      )}
    </div>
  );
}
