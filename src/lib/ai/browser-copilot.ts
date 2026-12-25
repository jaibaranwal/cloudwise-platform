"use client";

import {
  extractWorkloadStructured,
  parseJsonFromModelText,
  type ParseWorkloadOutput,
} from "./workload-parser";

/**
 * Compact open-weight instruction model suitable for browser-side
 * WebGPU/WASM execution via Transformers.js (Apache 2.0 / permissive).
 * Never uses paid hosted APIs or credits.
 */
export const LOCAL_MODEL_ID = "Xenova/flan-t5-small";

type PipelineFn = (
  prompt: string,
  options?: { max_new_tokens?: number; do_sample?: boolean }
) => Promise<Array<{ generated_text?: string }>>;

let cachedPipeline: PipelineFn | null = null;
let cachedDevice: "webgpu" | "wasm" | null = null;
let loadingPromise: Promise<{ pipe: PipelineFn; device: "webgpu" | "wasm" } | null> | null = null;

export type CopilotModelStatus =
  | "idle"
  | "loading"
  | "ready-webgpu"
  | "ready-wasm"
  | "unavailable";

export async function detectWebGpuSupport(): Promise<boolean> {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } };
  if (!nav.gpu?.requestAdapter) return false;
  try {
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

export async function loadLocalCopilotModel(
  onProgress?: (statusText: string) => void
): Promise<{ pipe: PipelineFn; device: "webgpu" | "wasm" } | null> {
  if (cachedPipeline && cachedDevice) {
    return { pipe: cachedPipeline, device: cachedDevice };
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      onProgress?.("Initializing Transformers.js runtime...");
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      env.useBrowserCache = true;

      const hasWebGpu = await detectWebGpuSupport();
      const device: "webgpu" | "wasm" = hasWebGpu ? "webgpu" : "wasm";

      onProgress?.(`Loading ${LOCAL_MODEL_ID} locally (${device.toUpperCase()})...`);

      const pipe = (await pipeline("text2text-generation", LOCAL_MODEL_ID, {
        device: device === "webgpu" ? "webgpu" : "wasm",
      })) as unknown as PipelineFn;

      cachedPipeline = pipe;
      cachedDevice = device;
      return { pipe, device };
    } catch {
      loadingPromise = null;
      return null;
    }
  })();

  return loadingPromise;
}

/**
 * Runs lazy client-side extraction using the local Hugging Face model.
 * Transparently merges structured extraction and reports the exact engine used.
 */
export async function parseWorkloadInBrowser(
  userPrompt: string,
  options?: {
    useLocalModel?: boolean;
    onProgress?: (statusText: string) => void;
  }
): Promise<ParseWorkloadOutput> {
  const structuredBase = extractWorkloadStructured(userPrompt);

  if (options?.useLocalModel === false) {
    return {
      extraction: structuredBase,
      engine: "structured-fallback",
      modelId: null,
      notice:
        "Deterministic fallback extractor (not AI model-generated). Enable the local Transformers.js toggle above to run Xenova/flan-t5-small inside your browser.",
    };
  }

  const loaded = await loadLocalCopilotModel(options?.onProgress);
  if (!loaded) {
    return {
      extraction: structuredBase,
      engine: "structured-fallback",
      modelId: null,
      notice:
        "On-device Transformers.js model could not be loaded in this browser environment. Fell back to the deterministic parser (not AI model-generated; zero workload data left your device).",
    };
  }

  try {
    options?.onProgress?.(`Extracting workload fields on-device (${loaded.device.toUpperCase()})...`);
    const modelPrompt = [
      "Extract JSON workload fields (users, storageGb, egressGb, requiresOsControl, dataMustStayOnPrem, appType) from:",
      userPrompt,
    ].join(" ");

    const out = await loaded.pipe(modelPrompt, {
      max_new_tokens: 128,
      do_sample: false,
    });
    const text = out[0]?.generated_text ?? "";
    const modelJson = parseJsonFromModelText(text);

    const merged = {
      ...structuredBase,
      ...(modelJson ?? {}),
      missingFields: structuredBase.missingFields,
      confidence: modelJson ? Math.max(structuredBase.confidence, 0.8) : structuredBase.confidence,
    };

    return {
      extraction: merged,
      engine: "local-transformer",
      modelId: LOCAL_MODEL_ID,
      notice: `Extracted locally in your browser using ${LOCAL_MODEL_ID} (${loaded.device.toUpperCase()}). Zero external inference APIs called.`,
    };
  } catch {
    return {
      extraction: structuredBase,
      engine: "structured-fallback",
      modelId: null,
      notice:
        "On-device model inference encountered an error. Fell back to the deterministic parser (not AI model-generated).",
    };
  }
}
