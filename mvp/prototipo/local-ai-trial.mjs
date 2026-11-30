/**
 * In-memory, paired evaluation of optional AI suggestions on one Gmail scan.
 * No storage, network, DOM, or access token belongs in this module.
 *
 * The baseline is the scanner's actual output, not the offline keyword guard.
 * Human reference labels are locked BEFORE inference and remain the primary
 * reference even if the reviewer later corrects one after seeing a prediction.
 */
import {
  ALLOWED_KINDS, MODEL_ID, WEBLLM_VERSION, prepareCompanyClassificationInput,
  createReviewSuggestion
} from './local-llm-core.mjs';
import { GUARD_VERSION } from './local-llm-guard.mjs';
import { canonicalJson } from './local-llm-hash.mjs';

export const TRIAL_SCHEMA = 'veto-gmail-ai-trial/1';
export const TRIAL_CONFIG_ID = 'v9-compact';
export const TRIAL_PROMPT_SHA256 = '8f9af41a0fa4abfdacc244b3210360eb9c16471b5bac4bb928a6561ebee45477';
export const TRIAL_LABELS = Object.freeze([...ALLOWED_KINDS, 'indeterminate']);
const POSITIVE = new Set(ALLOWED_KINDS.filter((kind) => kind !== 'unknown'));
const VALID_STATUS = new Set(['model_classified', 'model_abstained', 'model_guarded']);
const FAILURE_STATUS = new Set(['parse_failed', 'engine_error', 'not_attempted', 'validation_failed']);
const GUARD_ACTIONS = new Set(['none', 'downgraded', 'relabelled', 'indices_recovered']);
const copy = (value) => JSON.parse(JSON.stringify(value));
const ratio = (a, b) => b ? a / b : null;
const duration = (value) => Number.isFinite(value) && value >= 0 ? Math.round(value) : null;

function interval(successes, count) {
  if (!count) return null;
  const z = 1.96, p = successes / count, d = 1 + z * z / count;
  const middle = (p + z * z / (2 * count)) / d;
  const radius = z * Math.sqrt(p * (1 - p) / count + z * z / (4 * count * count)) / d;
  return { low: Math.max(0, middle - radius), high: Math.min(1, middle + radius) };
}

function baselineSnapshot(rows) {
  if (!Array.isArray(rows)) throw new TypeError('TRIAL_BASELINE_REQUIRED');
  const snapshot = new Map();
  for (const row of rows) {
    const id = String(row?.id ?? '');
    if (!id || snapshot.has(id) || !ALLOWED_KINDS.includes(row?.kind)) {
      throw new Error('TRIAL_INVALID_BASELINE');
    }
    // Only the canonical fields supplied by the scanner adapter are compared.
    // These private strings are NEVER included in exportReport().
    snapshot.set(id, {
      kind: row.kind,
      value: canonicalJson(copy({ kind: row.kind, evidence: row.evidence ?? null }))
    });
  }
  return snapshot;
}

/** A reproducible shuffle, independent of email arrival order or predictions. */
function shuffled(values, seed) {
  let state = seed >>> 0;
  const random = () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function normaliseResult(result, row, diagnostic) {
  const latencyMs = duration(diagnostic?.latencyMs);
  const failed = (status) => ({
    status, kind: null, modelKind: null, evidence: null,
    subjectIndices: [], guardAction: 'none', latencyMs
  });
  const status = result?.modelOutputStatus;
  if (FAILURE_STATUS.has(status)) return failed(status);
  if (!VALID_STATUS.has(status) || !ALLOWED_KINDS.includes(result.kind)
    || !ALLOWED_KINDS.includes(result.modelKind)) return failed('validation_failed');
  if (result.kind === 'unknown') {
    if (result.evidence !== 'insufficient_or_ambiguous'
      || !Array.isArray(result.subjectIndices) || result.subjectIndices.length) {
      return failed('validation_failed');
    }
  } else {
    const indices = result.subjectIndices;
    if (!createReviewSuggestion(result) || !Array.isArray(indices)
      || indices.length === 0 || indices.length > 8 || new Set(indices).size !== indices.length
      || indices.some((i) => !Number.isInteger(i) || i < 0 || i >= row.input.subjects.length)) {
      return failed('validation_failed');
    }
  }
  const action = result.guardAction ?? 'none';
  const changed = result.kind !== result.modelKind;
  const expectedStatus = changed ? 'model_guarded'
    : result.kind === 'unknown' ? 'model_abstained' : 'model_classified';
  if (!GUARD_ACTIONS.has(action) || status !== expectedStatus
    || (action === 'downgraded' && !(result.kind === 'unknown' && POSITIVE.has(result.modelKind)))
    || (action === 'relabelled' && !(POSITIVE.has(result.kind) && POSITIVE.has(result.modelKind) && changed))
    || (['none', 'indices_recovered'].includes(action) && changed)
    || (action === 'indices_recovered' && result.kind === 'unknown')) return failed('validation_failed');
  return {
    status, kind: result.kind, modelKind: result.modelKind,
    evidence: result.evidence, subjectIndices: [...result.subjectIndices],
    guardAction: action, latencyMs
  };
}

/**
 * @param {object} options
 * @param {Array<{id:string,kind:string,evidence?:object}>} options.baselineRows
 * @param {Array<object>} options.candidates Same scan's unresolved sender inputs.
 * @param {number} [options.limit=40] Bounded cohort (1..80), selected before labels.
 * @param {number} [options.sampleSeed=20261130] Caller can generate a per-trial seed.
 *
 * All mutable data stays in this closure. Returned rows/inputs are copies.
 */
export function createScanTrial({ baselineRows, candidates, limit = 40,
  sampleSeed = 20261130, baselineMs = 0, source = 'gmail-snapshot' } = {}) {
  const baseline = baselineSnapshot(baselineRows);
  if (!Array.isArray(candidates) || !Number.isInteger(limit) || limit < 1 || limit > 80
    || !Number.isInteger(sampleSeed) || sampleSeed < 0 || sampleSeed > 0xFFFFFFFF
    || !['gmail-snapshot', 'synthetic-fixture'].includes(source)) {
    throw new Error('TRIAL_INVALID_OPTIONS');
  }
  const candidateIds = new Set();
  const eligible = [];
  let noSubjects = 0;
  for (const candidate of candidates) {
    const sourceId = String(candidate?.id ?? '');
    if (!sourceId || candidateIds.has(sourceId) || baseline.get(sourceId)?.kind !== 'unknown') {
      throw new Error('TRIAL_CANDIDATE_MUST_BE_UNRESOLVED_AND_UNIQUE');
    }
    candidateIds.add(sourceId);
    const input = prepareCompanyClassificationInput(candidate);
    if (!input.subjects.length) { noSubjects++; continue; }
    eligible.push({ sourceId, input });
  }
  // Sorting before shuffling makes selection stable when fetches finish in a
  // different order. IDs are local correlation keys, never exported.
  eligible.sort((a, b) => a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0);
  const rows = shuffled(eligible, sampleSeed).slice(0, limit).map((entry, index) => {
    const id = `case-${String(index + 1).padStart(4, '0')}`;
    return { id, input: { ...entry.input, id }, label: null, correctedLabel: null, correctionCount: 0, result: null };
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const unknownCount = [...baseline.values()].filter((row) => row.kind === 'unknown').length;
  const population = Object.freeze({
    baselineRows: baseline.size, alreadyClassified: baseline.size - unknownCount,
    unresolvedRows: unknownCount, suppliedCandidates: candidates.length,
    missingCandidateInputs: unknownCount - candidates.length,
    noUsableSubjects: noSubjects, eligibleRows: eligible.length,
    selectedRows: rows.length, notSampledRows: eligible.length - rows.length,
    limit, sampleSeed, selection: 'seeded-shuffle-before-reference-labels'
  });
  let state = 'labelling';
  let outcome = null;
  let revealed = false;
  let timing = { baselineMs: duration(baselineMs), modelLoadMs: null, inferenceMs: null, totalMs: null };
  let integrity = { checked: false, unchanged: null, changedRows: 0, missingRows: 0, addedRows: 0 };

  function getRow(id) {
    const row = byId.get(String(id));
    if (!row) throw new Error('TRIAL_UNKNOWN_CASE_ID');
    return row;
  }
  function reviewRows() {
    return rows.map((row) => ({
      id: row.id, input: copy(row.input), baselineKind: 'unknown', label: row.label,
      correctedLabel: row.correctedLabel, correctionCount: row.correctionCount,
      ...(revealed ? { result: row.result ? copy(row.result) : null } : {})
    }));
  }
  function setLabel(id, label) {
    if (!TRIAL_LABELS.includes(label)) throw new Error('TRIAL_INVALID_REFERENCE_LABEL');
    const row = getRow(id);
    if (state === 'labelling') row.label = label;
    else if (revealed) {
      // Corrections are visible, but cannot rewrite the original blind result.
      row.correctedLabel = label;
      row.correctionCount++;
    } else throw new Error('TRIAL_REFERENCE_LABELS_LOCKED');
  }
  function start() {
    if (state !== 'labelling') throw new Error('TRIAL_ALREADY_STARTED');
    if (rows.some((row) => row.label === null)) throw new Error('TRIAL_LABEL_EVERY_CASE_FIRST');
    state = 'running';
  }
  function inputRows() {
    if (state === 'labelling') throw new Error('TRIAL_START_BEFORE_INFERENCE');
    return rows.map((row) => copy(row.input));
  }
  function recordResult(result, diagnostic = {}) {
    if (state !== 'running') throw new Error('TRIAL_NOT_RUNNING');
    const row = getRow(result?.id);
    if (row.result) throw new Error('TRIAL_DUPLICATE_RESULT');
    row.result = normaliseResult(result, row, diagnostic);
  }
  function finish(status = 'completed', timings = {}) {
    if (state !== 'running') throw new Error('TRIAL_NOT_RUNNING');
    if (!['completed', 'cancelled', 'failed'].includes(status)) throw new Error('TRIAL_INVALID_FINISH_STATUS');
    if (status === 'completed' && rows.some((row) => !row.result)) throw new Error('TRIAL_INCOMPLETE_RESULTS');
    outcome = status;
    state = 'finished';
    timing = {
      baselineMs: timing.baselineMs,
      modelLoadMs: duration(timings.modelLoadMs), inferenceMs: duration(timings.inferenceMs),
      totalMs: duration(timings.totalMs)
    };
  }
  function reveal() {
    if (state !== 'finished') throw new Error('TRIAL_FINISH_BEFORE_REVEAL');
    revealed = true;
  }
  function invalidateBaselineCheck() {
    integrity = { checked: false, unchanged: null, changedRows: 0, missingRows: 0, addedRows: 0 };
  }
  function checkBaseline(currentBaselineRows) {
    // A previous successful check is not evidence about a later failed check.
    // Callers also invalidate explicitly if reading the current snapshot throws.
    invalidateBaselineCheck();
    const current = baselineSnapshot(currentBaselineRows);
    let changedRows = 0, missingRows = 0, addedRows = 0;
    for (const [id, before] of baseline) {
      if (!current.has(id)) missingRows++;
      else if (current.get(id).value !== before.value) changedRows++;
    }
    for (const id of current.keys()) if (!baseline.has(id)) addedRows++;
    integrity = { checked: true, unchanged: !(changedRows || missingRows || addedRows), changedRows, missingRows, addedRows };
    return { ...integrity };
  }
  function assertBaseline(currentBaselineRows) {
    const checked = checkBaseline(currentBaselineRows);
    if (!checked.unchanged) throw new Error('TRIAL_BASELINE_CHANGED');
    return checked;
  }

  function metrics(field) {
    const reviewed = rows.filter((row) => ALLOWED_KINDS.includes(row.label));
    let suggestions = 0, correct = 0, incorrect = 0, positive = 0, unknown = 0;
    let falseUnknown = 0, validOutputs = 0, validCorrect = 0, baselineCorrect = 0;
    let simulatedCorrect = 0, improved = 0, harmed = 0, bothCorrect = 0, neitherCorrect = 0;
    let allSuggestions = 0;
    for (const row of rows) if (POSITIVE.has(row.result?.[field])) allSuggestions++;
    for (const row of reviewed) {
      const prediction = row.result?.[field] ?? null;
      const suggestion = POSITIVE.has(prediction);
      const isPositive = POSITIVE.has(row.label);
      if (isPositive) positive++; else unknown++;
      if (prediction !== null) { validOutputs++; if (prediction === row.label) validCorrect++; }
      if (suggestion) {
        suggestions++;
        if (prediction === row.label) correct++; else incorrect++;
        if (row.label === 'unknown') falseUnknown++;
      }
      const before = row.label === 'unknown';
      // This is a clearly named simulation: accept every positive suggestion.
      // In the actual application canonical results remain unchanged.
      const after = (suggestion ? prediction : 'unknown') === row.label;
      if (before) baselineCorrect++;
      if (after) simulatedCorrect++;
      if (after && !before) improved++;
      else if (before && !after) harmed++;
      else if (before) bothCorrect++;
      else neitherCorrect++;
    }
    return {
      evaluatedRows: reviewed.length, excludedRows: rows.length - reviewed.length,
      positiveReferenceRows: positive, unknownReferenceRows: unknown,
      allSuggestions, suggestionCount: suggestions,
      correctAddedSuggestions: correct, incorrectAddedSuggestions: incorrect,
      missedPositiveRelationships: positive - correct,
      suggestionPrecision: ratio(correct, suggestions), suggestionPrecisionCi: interval(correct, suggestions),
      coverage: ratio(allSuggestions, rows.length), evaluatedCoverage: ratio(suggestions, reviewed.length),
      positiveRecall: ratio(correct, positive), unknownFalsePositives: falseUnknown,
      unknownFalsePositiveRate: ratio(falseUnknown, unknown), unknownFalsePositiveCi: interval(falseUnknown, unknown),
      validOutputs, validClassificationCorrect: validCorrect,
      baselineCorrect, simulatedCorrect, baselineAccuracy: ratio(baselineCorrect, reviewed.length),
      simulatedAccuracy: ratio(simulatedCorrect, reviewed.length),
      improved, harmed, bothCorrect, neitherCorrect, netCorrectGain: simulatedCorrect - baselineCorrect
    };
  }
  function score() {
    const counts = Object.fromEntries([...VALID_STATUS, ...FAILURE_STATUS, 'pending'].map((key) => [key, 0]));
    for (const row of rows) counts[row.result?.status ?? 'pending']++;
    const result = {
      population: { ...population },
      review: {
        labelledRows: rows.filter((row) => row.label !== null).length,
        unreviewedRows: rows.filter((row) => row.label === null).length,
        indeterminateRows: rows.filter((row) => row.label === 'indeterminate').length,
        postRevealEditedRows: rows.filter((row) => row.correctionCount > 0).length,
        postRevealEditCount: rows.reduce((sum, row) => sum + row.correctionCount, 0)
      },
      run: {
        state, outcome, revealed, receivedRows: rows.filter((row) => row.result).length,
        pendingRows: counts.pending,
        validOutputs: [...VALID_STATUS].reduce((sum, key) => sum + counts[key], 0),
        explicitAbstentions: rows.filter((row) => row.result?.modelKind === 'unknown').length,
        guardAbstentions: rows.filter((row) => row.result?.kind === 'unknown' && POSITIVE.has(row.result?.modelKind)).length,
        formatFailures: counts.parse_failed + counts.validation_failed,
        engineFailures: counts.engine_error, notAttempted: counts.not_attempted,
        complete: outcome === 'completed' && counts.pending === 0, counts
      },
      timing: { ...timing }, baselineIntegrity: { ...integrity }
    };
    // Metrics would disclose answers to anyone using the review UI, so they are
    // unavailable until the frozen labels and completed/partial run are revealed.
    if (revealed) { result.final = metrics('kind'); result.model = metrics('modelKind'); }
    return result;
  }
  function exportReport() {
    if (!revealed) throw new Error('TRIAL_REVEAL_BEFORE_EXPORT');
    return {
      schema: TRIAL_SCHEMA,
      provenance: {
        source,
        configId: TRIAL_CONFIG_ID, promptSha256: TRIAL_PROMPT_SHA256,
        modelId: MODEL_ID, runtimeVersion: WEBLLM_VERSION, guardVersion: GUARD_VERSION
      },
      comparison: 'same-scan-unresolved-cohort; accept-all-suggestions simulation',
      reference: 'human-labels-locked-before-inference',
      summary: score(),
      // Strict allowlist: do not spread row/input/diagnostic/error objects here.
      rows: rows.map((row) => ({
        id: row.id, baselineKind: 'unknown', referenceLabel: row.label,
        correctedLabelAfterReveal: row.correctedLabel, postRevealEditCount: row.correctionCount,
        outputStatus: row.result?.status ?? 'pending', modelKind: row.result?.modelKind ?? null,
        finalKind: row.result?.kind ?? null, guardAction: row.result?.guardAction ?? 'none',
        latencyMs: row.result?.latencyMs ?? null
      }))
    };
  }
  return Object.freeze({
    reviewRows, setLabel, start, inputRows, recordResult, finish, reveal, score,
    checkBaseline, assertBaseline, invalidateBaselineCheck, exportReport
  });
}
