// Browser-local generative model: Qwen3.5 2B through WebLLM.
// This file only owns the browser-specific parts (WebGPU check, WebLLM engine,
// worker). Prompting, parsing and the evidence guard live in pure modules that
// are unit-tested in Node: local-llm-config / -pipeline / -guard / -core.
import {
  MODEL_ID,
  MODEL_NAME,
  MODEL_DOWNLOAD_MB,
  ESTIMATED_VRAM_MB,
  WEBLLM_VERSION,
  RELIABILITY,
  createReviewSuggestion
} from './local-llm-core.mjs?v=11.0';
import { GUARD_VERSION, DEFAULT_GUARD_OPTIONS } from './local-llm-guard.mjs?v=11.0';
import { CLASSIFIER_CONFIGS, DEFAULT_CONFIG_ID, getConfig } from './local-llm-config.mjs?v=11.0';
import { runClassification } from './local-llm-pipeline.mjs?v=11.0';
import { createManagedRuntime, runtimeError } from './local-llm-runtime.mjs?v=11.0';

let createWorkerEngine = null;

function formatProgress(report) {
  const progress = Number(report?.progress);
  const percent = Number.isFinite(progress)
    ? Math.max(0, Math.min(100, Math.round(progress * 100)))
    : null;
  const text = typeof report?.text === 'string'
    ? report.text
    : (report?.text ?? 'A preparar o modelo local…');
  return { phase: 'download', percent, text: String(text) };
}

const runtime = createManagedRuntime({
  async prepare() {
    if (!navigator.gpu) throw new Error('WEBGPU_UNAVAILABLE');
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error('WEBGPU_ADAPTER_UNAVAILABLE');
    try {
      if (navigator.storage?.persist) await navigator.storage.persist();
    } catch { /* Persistent storage is optional. */ }
    try {
      const module = await import('./vendor/webllm-0.2.89.mjs');
      createWorkerEngine = module.CreateWebWorkerMLCEngine;
      if (typeof createWorkerEngine !== 'function') throw new Error('Invalid runtime');
    } catch {
      throw runtimeError('RuntimeSetupError', 'LOCAL_AI_RUNTIME_SETUP_REQUIRED');
    }
  },
  createWorker() {
    return new Worker(new URL('./local-llm-worker.js?v=11.0', import.meta.url), {
      type: 'module', name: 'veto-local-llm'
    });
  },
  createEngine(worker, onProgress) {
    return createWorkerEngine(worker, MODEL_ID, {
      initProgressCallback: (report) => onProgress(formatProgress(report)),
      logLevel: 'WARN'
    });
  }
});

async function classify(companies, onProgress = () => {}, options = {}) {
  const includeDiagnostics = options?.diagnostics === true;
  if (!Array.isArray(companies) || companies.length === 0) {
    return includeDiagnostics ? { results: [], diagnostics: [] } : [];
  }
  // Validate configuration before loading any model or runtime.
  const config = getConfig(options?.configId || DEFAULT_CONFIG_ID);
  return runtime.run(async (activeEngine, signal) => {
    const { results, diagnostics, configId } = await runClassification(activeEngine, companies, {
      config,
      guardOptions: options?.guardOptions || DEFAULT_GUARD_OPTIONS,
      signal,
      onProgress: (report) => { if (!signal.aborted) onProgress(report); },
      onRecord: options?.onRecord,
      includeDiagnostics
    });
    return includeDiagnostics ? { results, diagnostics, configId } : results;
  }, { ...options, onProgress });
}

async function classifyWithDiagnostics(companies, onProgress = () => {}, options = {}) {
  return classify(companies, onProgress, { ...options, diagnostics: true });
}

async function checkSupport(options = {}) {
  if (!navigator.gpu) return { supported: false, reason: 'webgpu-unavailable' };
  if (options.signal?.aborted) return { supported: false, reason: 'cancelled' };
  let timer;
  let abort;
  try {
    const deadline = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(runtimeError('TimeoutError', 'WEBGPU_CHECK_TIMEOUT')), 10000);
      abort = () => reject(runtimeError('AbortError', 'LOCAL_AI_CANCELLED'));
      options.signal?.addEventListener('abort', abort, { once: true });
    });
    const adapter = await Promise.race([navigator.gpu.requestAdapter(), deadline]);
    if (!adapter) return { supported: false, reason: 'no-compatible-gpu' };
    const info = adapter.info || {};
    return { supported: true, backend: 'webgpu', adapter: { vendor: info.vendor || '', architecture: info.architecture || '' } };
  } catch {
    return { supported: false, reason: 'gpu-check-failed' };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
  }
}

async function dispose() {
  // Terminate locally. Never await an RPC reply from a failed worker.
  runtime.dispose();
}

export const VetoLocalModel = Object.freeze({
  info: Object.freeze({
    modelId: MODEL_ID,
    modelName: MODEL_NAME,
    parameterCount: 2000,
    downloadMB: MODEL_DOWNLOAD_MB,
    estimatedVramMB: ESTIMATED_VRAM_MB,
    runtimeVersion: WEBLLM_VERSION,
    runtimeSource: 'self-hosted',
    guardVersion: GUARD_VERSION,
    defaultConfigId: DEFAULT_CONFIG_ID,
    configIds: Object.freeze(Object.keys(CLASSIFIER_CONFIGS))
  }),
  reliability: RELIABILITY,
  checkSupport,
  classify,
  classifyWithDiagnostics,
  createReviewSuggestion,
  dispose
});

if (typeof window !== 'undefined') window.VetoLocalModel = VetoLocalModel;
