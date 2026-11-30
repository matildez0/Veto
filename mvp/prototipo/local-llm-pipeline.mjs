/**
 * The single implementation of: prepared sender -> model request -> strict parse
 * -> evidence guard -> final record.
 *
 * It takes the inference engine as a parameter (anything with
 * `chat.completions.create(request)`), so the browser, Node tools and unit tests
 * all run the SAME code. Previously this lived inside browser-only local-llm.js
 * and could not be tested or replayed.
 *
 * Every record keeps the raw model decision (`model*` fields) separate from the
 * final decision after the guard, so evaluations can report model-only,
 * guard-only and combined results honestly.
 */
import { prepareCompanyClassificationInput, parseClassificationResponse } from './local-llm-core.mjs';
import { reconcileClassificationEvidence, DEFAULT_GUARD_OPTIONS } from './local-llm-guard.mjs';
import { buildChatRequest, getConfig } from './local-llm-config.mjs';

export const MAX_CONSECUTIVE_ENGINE_ERRORS = 3;

function baseRecord(prepared) {
  return {
    id: prepared.id,
    kind: 'unknown',
    evidence: 'insufficient_or_ambiguous',
    subjectIndices: [],
    modelKind: null,
    modelEvidence: null,
    modelSubjectIndices: [],
    guardAction: 'none',
    guardReason: ''
  };
}

/**
 * Turn raw model text into the final record. Pure and deterministic: replaying
 * recorded model output through a different guard setting needs no GPU.
 */
export function finalizeModelOutput(rawText, prepared, guardOptions = DEFAULT_GUARD_OPTIONS) {
  const record = baseRecord(prepared);
  const parsed = parseClassificationResponse(rawText, prepared.id, prepared.subjects.length);
  if (!parsed.length) return { ...record, modelOutputStatus: 'parse_failed' };

  const model = parsed[0];
  const guarded = reconcileClassificationEvidence(model, prepared.subjects, guardOptions);
  const labelChanged = guarded.guardAction === 'downgraded' || guarded.guardAction === 'relabelled';
  return {
    ...record,
    kind: guarded.kind,
    evidence: guarded.evidence,
    subjectIndices: [...guarded.subjectIndices],
    modelKind: model.kind,
    modelEvidence: model.evidence,
    modelSubjectIndices: [...model.subjectIndices],
    guardAction: guarded.guardAction || 'none',
    guardReason: guarded.guardReason || '',
    guardCues: guarded.guardCues || [],
    modelOutputStatus: labelChanged
      ? 'model_guarded'
      : (guarded.kind === 'unknown' ? 'model_abstained' : 'model_classified')
  };
}

/**
 * Classify prepared senders one request at a time, so evidence from one sender
 * can never leak into another's context.
 */
export async function runClassification(engine, companies, options = {}) {
  const config = options.config || getConfig();
  const guardOptions = options.guardOptions || DEFAULT_GUARD_OPTIONS;
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const onRecord = typeof options.onRecord === 'function' ? options.onRecord : () => {};
  const includeDiagnostics = options.includeDiagnostics !== false;
  const checkCancelled = () => {
    if (options.signal?.aborted) throw options.signal.reason || new DOMException('Cancelled', 'AbortError');
  };
  const prepared = (Array.isArray(companies) ? companies : []).map(prepareCompanyClassificationInput);
  const results = [];
  const diagnostics = [];
  let consecutiveErrors = 0;

  for (let index = 0; index < prepared.length; index += 1) {
    checkCancelled();
    const company = prepared[index];
    let completedDiagnostic;
    let fatalError;
    if (!company.subjects.length) {
      results.push({ ...baseRecord(company), modelOutputStatus: 'not_attempted' });
      completedDiagnostic = { id: company.id, status: 'not_attempted', latencyMs: 0 };
      if (includeDiagnostics) diagnostics.push({ ...completedDiagnostic, rawResponse: '', message: 'No sanitised subject lines were available for this sender.' });
    } else {
      const started = globalThis.performance?.now?.() ?? Date.now();
      let content = '';
      let error = '';
      try {
        const response = await engine.chat.completions.create(buildChatRequest(config, company));
        checkCancelled();
        content = response?.choices?.[0]?.message?.content || '';
        consecutiveErrors = 0;
      } catch (caught) {
        checkCancelled();
        if (['AbortError', 'TimeoutError'].includes(caught?.name)) throw caught;
        error = caught?.name || 'EngineError';
        consecutiveErrors += 1;
        if (consecutiveErrors >= MAX_CONSECUTIVE_ENGINE_ERRORS) fatalError = caught;
      }
      const latencyMs = Math.round((globalThis.performance?.now?.() ?? Date.now()) - started);

      if (error) {
        results.push({ ...baseRecord(company), modelOutputStatus: 'engine_error' });
        completedDiagnostic = { id: company.id, status: 'engine_error', latencyMs };
        if (includeDiagnostics) diagnostics.push({ ...completedDiagnostic, rawResponse: '', message: error });
      } else {
        const record = finalizeModelOutput(content, company, guardOptions);
        results.push(record);
        completedDiagnostic = { id: company.id, status: record.modelOutputStatus, latencyMs };
        if (includeDiagnostics) diagnostics.push({
          id: company.id,
          status: record.modelOutputStatus,
          evidence: record.evidence,
          kind: record.kind,
          subjectIndices: [...record.subjectIndices],
          guardReason: record.guardReason,
          guardAction: record.guardAction,
          rawResponse: content,
          latencyMs
        });
      }
    }
    checkCancelled();
    // The real-mail trial receives structured results and timing, never generations.
    // A copy prevents consumers from mutating the returned pipeline records.
    onRecord(structuredClone(results.at(-1)), { ...completedDiagnostic });
    onProgress({ phase: 'classify', current: index + 1, total: prepared.length, percent: Math.round(((index + 1) / prepared.length) * 100) });
    if (fatalError) throw fatalError;
  }
  return { results, diagnostics, configId: config.id };
}
