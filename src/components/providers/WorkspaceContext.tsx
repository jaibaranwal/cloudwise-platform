"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { DEFAULT_TEMPLATE, WORKLOAD_TEMPLATES } from "@/config/workload-templates";
import { estimateWorkload, type EstimateResponse } from "@/lib/calculations";
import type { PartialWorkloadExtraction, WorkloadInput } from "@/lib/validation/workload";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface ApiValidationIssue {
  path: string;
  message: string;
}

interface WorkspaceContextValue {
  workload: WorkloadInput;
  setWorkload: (next: WorkloadInput) => void;
  updateWorkload: (patch: Partial<WorkloadInput>) => void;
  applyTemplate: (templateId: string) => void;
  applyCopilotExtraction: (extraction: PartialWorkloadExtraction) => void;
  /** Authoritative estimate returned by POST /api/estimate. */
  estimate: EstimateResponse;
  estimateSource: "api" | "initial-preview";
  estimateLoading: boolean;
  estimateError: string | null;
  estimateIssues: ApiValidationIssue[];
  isEstimateStale: boolean;
  retryEstimate: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  copilotOpen: boolean;
  setCopilotOpen: (open: boolean) => void;
  user: AuthUser | null;
  setUser: (u: AuthUser | null) => void;
  databaseConfigured: boolean;
  refreshAuth: () => Promise<void>;
}

const DEFAULT_WORKLOAD: WorkloadInput = {
  name: DEFAULT_TEMPLATE.name,
  description: DEFAULT_TEMPLATE.description,
  users: DEFAULT_TEMPLATE.users,
  hourlyRps: [...DEFAULT_TEMPLATE.hourlyRps],
  storageGb: DEFAULT_TEMPLATE.storageGb,
  egressGb: DEFAULT_TEMPLATE.egressGb,
  requiresOsControl: DEFAULT_TEMPLATE.requiresOsControl,
  dataMustStayOnPrem: DEFAULT_TEMPLATE.dataMustStayOnPrem,
  appType: DEFAULT_TEMPLATE.appType,
  prefersManagedRuntime: DEFAULT_TEMPLATE.prefersManagedRuntime,
  needsExternalCloudConnectivity: DEFAULT_TEMPLATE.needsExternalCloudConnectivity,
  sharedCommunityGovernance: DEFAULT_TEMPLATE.sharedCommunityGovernance,
  templateId: DEFAULT_TEMPLATE.id,
};

// Initial synchronous preview strictly for first SSR/CSR frame before the
// authoritative POST /api/estimate response completes.
const INITIAL_PREVIEW_ESTIMATE: EstimateResponse = estimateWorkload(DEFAULT_WORKLOAD);

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workload, setWorkloadState] = useState<WorkloadInput>(DEFAULT_WORKLOAD);
  const [estimate, setEstimate] = useState<EstimateResponse>(INITIAL_PREVIEW_ESTIMATE);
  const [estimateSource, setEstimateSource] = useState<"api" | "initial-preview">(
    "initial-preview"
  );
  const [estimateLoading, setEstimateLoading] = useState<boolean>(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [estimateIssues, setEstimateIssues] = useState<ApiValidationIssue[]>([]);
  const [isEstimateStale, setIsEstimateStale] = useState<boolean>(true);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [copilotOpen, setCopilotOpen] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [databaseConfigured, setDatabaseConfigured] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const isFirstFetchRef = useRef<boolean>(true);

  // Restore theme & active workload locally
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("cw-theme");
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
        document.documentElement.setAttribute("data-theme", saved);
      }
      const savedWorkload = window.localStorage.getItem("cw-active-workload");
      if (savedWorkload) {
        const parsed = JSON.parse(savedWorkload);
        if (parsed && Array.isArray(parsed.hourlyRps) && parsed.hourlyRps.length === 24) {
          setWorkloadState(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Authoritative backend estimation via POST /api/estimate
  useEffect(() => {
    setIsEstimateStale(true);
    setEstimateError(null);
    setEstimateIssues([]);

    const delayMs = isFirstFetchRef.current ? 0 : 180;
    isFirstFetchRef.current = false;

    const timer = window.setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setEstimateLoading(true);
      fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
        signal: controller.signal,
      })
        .then(async (res) => {
          const data = await res.json();
          if (controller.signal.aborted) return;

          if (!res.ok) {
            setEstimateError(data.error ?? "Estimate API request failed.");
            setEstimateIssues(Array.isArray(data.issues) ? data.issues : []);
            // Keep stale flag true so consumers never treat an older result as authoritative.
            setIsEstimateStale(true);
            return;
          }

          setEstimate(data as EstimateResponse);
          setEstimateSource("api");
          setEstimateError(null);
          setEstimateIssues([]);
          setIsEstimateStale(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          if (controller.signal.aborted) return;
          setEstimateError("Unable to reach POST /api/estimate. Check your connection.");
          setIsEstimateStale(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setEstimateLoading(false);
          }
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [workload, refreshTick]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const retryEstimate = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setDatabaseConfigured(Boolean(data.databaseConfigured));
      }
    } catch {
      // Keep current state if offline
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const setWorkload = (next: WorkloadInput) => {
    setWorkloadState(next);
    try {
      window.localStorage.setItem("cw-active-workload", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const updateWorkload = (patch: Partial<WorkloadInput>) => {
    setWorkloadState((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem("cw-active-workload", JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const applyTemplate = (templateId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setWorkload({
      name: tpl.name,
      description: tpl.description,
      users: tpl.users,
      hourlyRps: [...tpl.hourlyRps],
      storageGb: tpl.storageGb,
      egressGb: tpl.egressGb,
      requiresOsControl: tpl.requiresOsControl,
      dataMustStayOnPrem: tpl.dataMustStayOnPrem,
      appType: tpl.appType,
      prefersManagedRuntime: tpl.prefersManagedRuntime,
      needsExternalCloudConnectivity: tpl.needsExternalCloudConnectivity,
      sharedCommunityGovernance: tpl.sharedCommunityGovernance,
      templateId: tpl.id,
    });
  };

  const applyCopilotExtraction = (extraction: PartialWorkloadExtraction) => {
    const matchedTemplate = extraction.templateId
      ? WORKLOAD_TEMPLATES.find((t) => t.id === extraction.templateId)
      : undefined;

    setWorkloadState((prev) => {
      const next: WorkloadInput = {
        ...prev,
        name: extraction.name ?? prev.name,
        users: extraction.users ?? prev.users,
        storageGb: extraction.storageGb ?? prev.storageGb,
        egressGb: extraction.egressGb ?? prev.egressGb,
        requiresOsControl: extraction.requiresOsControl ?? prev.requiresOsControl,
        dataMustStayOnPrem: extraction.dataMustStayOnPrem ?? prev.dataMustStayOnPrem,
        appType: extraction.appType ?? prev.appType,
        prefersManagedRuntime: extraction.prefersManagedRuntime ?? prev.prefersManagedRuntime,
        needsExternalCloudConnectivity:
          extraction.needsExternalCloudConnectivity ?? prev.needsExternalCloudConnectivity,
        sharedCommunityGovernance:
          extraction.sharedCommunityGovernance ?? prev.sharedCommunityGovernance,
        templateId: matchedTemplate ? matchedTemplate.id : prev.templateId,
        hourlyRps: matchedTemplate ? [...matchedTemplate.hourlyRps] : prev.hourlyRps,
      };
      try {
        window.localStorage.setItem("cw-active-workload", JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem("cw-theme", next);
    } catch {
      // Ignore
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workload,
        setWorkload,
        updateWorkload,
        applyTemplate,
        applyCopilotExtraction,
        estimate,
        estimateSource,
        estimateLoading,
        estimateError,
        estimateIssues,
        isEstimateStale,
        retryEstimate,
        theme,
        toggleTheme,
        copilotOpen,
        setCopilotOpen,
        user,
        setUser,
        databaseConfigured,
        refreshAuth,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
