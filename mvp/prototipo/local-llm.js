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
} from './local-llm-core.mjs?v=9.0';
import { GUARD_VERSION, DEFAULT_GUARD_OPTIONS } from './local-llm-guard.mjs?v=9.0';
import { CLASSIFIER_CONFIGS, DEFAULT_CONFIG_ID, getConfig } from './local-llm-config.mjs?v=9.0';
import { runClassification } from './local-llm-pipeline.mjs?v=9.0';

let worker = null;
let engine = null;
let enginePromise = null;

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

async function createEngine(onProgress = () => {}) {
  if (engine) return engine;
  if (enginePromise) return enginePromise;

  enginePromise = (async () => {
    if (!navigator.gpu) throw new Error('WEBGPU_UNAVAILABLE');
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error('WEBGPU_ADAPTER_UNAVAILABLE');

    try {
      if (navigator.storage?.persist) await navigator.storage.persist();
    } catch { /* Persistent storage is optional. */ }

    const { CreateWebWorkerMLCEngine } = await import(
      `https://esm.run/@mlc-ai/web-llm@${WEBLLM_VERSION}`
    );
    worker = new Worker(new URL('./local-llm-worker.js?v=9.0', import.meta.url), {
      type: 'module',
      name: 'veto-local-llm'
    });
    const loadedEngine = await CreateWebWorkerMLCEngine(worker, MODEL_ID, {
      initProgressCallback: (report) => onProgress(formatProgress(report)),
      logLevel: 'WARN'
    });
    engine = loadedEngine;
    return engine;
  })();

  try {
    return await enginePromise;
  } catch (error) {
    worker?.terminate();
    worker = null;
    engine = null;
    enginePromise = null;
    throw error;
  }
}

async function classify(companies, onProgress = () => {}, options = {}) {
  const includeDiagnostics = options?.diagnostics === true;
  if (!Array.isArray(companies) || companies.length === 0) {
    return includeDiagnostics ? { results: [], diagnostics: [] } : [];
  }
  const activeEngine = await createEngine(onProgress);
  const config = getConfig(options?.configId || DEFAULT_CONFIG_ID);
  const { results, diagnostics, configId } = await runClassification(activeEngine, companies, {
    config,
    guardOptions: options?.guardOptions || DEFAULT_GUARD_OPTIONS,
    onProgress
  });
  return includeDiagnostics ? { results, diagnostics, configId } : results;
}

async function classifyWithDiagnostics(companies, onProgress = () => {}, options = {}) {
  return classify(companies, onProgress, { ...options, diagnostics: true });
}

async function checkSupport() {
  if (!navigator.gpu) return { supported: false, reason: 'webgpu-unavailable' };
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return { supported: false, reason: 'no-compatible-gpu' };
    const info = adapter.info || {};
    return { supported: true, backend: 'webgpu', adapter: { vendor: info.vendor || '', architecture: info.architecture || '' } };
  } catch {
    return { supported: false, reason: 'gpu-check-failed' };
  }
}

async function dispose() {
  try { if (engine?.terminate) await engine.terminate(); } catch { /* Worker may already be gone. */ }
  worker?.terminate();
  worker = null;
  engine = null;
  enginePromise = null;
}

export const VetoLocalModel = Object.freeze({
  info: Object.freeze({
    modelId: MODEL_ID,
    modelName: MODEL_NAME,
    parameterCount: 2000,
    downloadMB: MODEL_DOWNLOAD_MB,
    estimatedVramMB: ESTIMATED_VRAM_MB,
    runtimeVersion: WEBLLM_VERSION,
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

window.VetoLocalModel = VetoLocalModel;
