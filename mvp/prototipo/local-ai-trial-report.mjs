/** Offline audit of ONE content-free Gmail trial export. No inference or pooling. */
import { MODEL_ID, WEBLLM_VERSION, ALLOWED_KINDS } from './local-llm-core.mjs';
import { GUARD_VERSION } from './local-llm-guard.mjs';
import { TRIAL_SCHEMA, TRIAL_CONFIG_ID, TRIAL_PROMPT_SHA256 } from './local-ai-trial.mjs';

const LABELS = new Set(ALLOWED_KINDS);
const positive = (value) => LABELS.has(value) && value !== 'unknown';
const reference = (value) => LABELS.has(value) || value === 'indeterminate';
const ratio = (a, b) => b ? a / b : null;
const count = (value) => Number.isSafeInteger(value) && value >= 0;
const timing = (value) => value === null || count(value);
const STATUSES = ['model_classified', 'model_abstained', 'model_guarded', 'parse_failed', 'engine_error', 'not_attempted', 'validation_failed', 'pending'];
const METRICS = ['evaluatedRows', 'excludedRows', 'positiveReferenceRows', 'unknownReferenceRows', 'allSuggestions',
  'suggestionCount', 'correctAddedSuggestions', 'incorrectAddedSuggestions', 'missedPositiveRelationships',
  'suggestionPrecision', 'suggestionPrecisionCi', 'coverage', 'evaluatedCoverage', 'positiveRecall',
  'unknownFalsePositives', 'unknownFalsePositiveRate', 'unknownFalsePositiveCi', 'validOutputs',
  'validClassificationCorrect', 'baselineCorrect', 'simulatedCorrect', 'baselineAccuracy', 'simulatedAccuracy',
  'improved', 'harmed', 'bothCorrect', 'neitherCorrect', 'netCorrectGain'];
function fail(code) { throw new Error(`TRIAL_REPORT_${code}`); }
function require(condition, code) { if (!condition) fail(code); }
function keys(value, required, optional = []) {
  require(value !== null && typeof value === 'object' && !Array.isArray(value), 'EXPECTED_OBJECT');
  const allowed = new Set([...required, ...optional]);
  require(required.every((key) => Object.hasOwn(value, key))
    && Object.keys(value).every((key) => allowed.has(key)), 'UNEXPECTED_OR_MISSING_FIELDS');
}
function same(actual, expected) {
  if (typeof expected === 'number') {
    require(typeof actual === 'number' && Number.isFinite(actual)
      && (Number.isInteger(expected) ? actual === expected : Math.abs(actual - expected) < 1e-10), 'SUMMARY_MISMATCH');
  } else if (expected !== null && typeof expected === 'object') {
    keys(actual, Object.keys(expected));
    for (const key of Object.keys(expected)) same(actual[key], expected[key]);
  } else require(actual === expected, 'SUMMARY_MISMATCH');
}
function interval(hits, n) {
  if (!n) return null;
  const z = 1.96, z2 = z * z, p = hits / n, d = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / d;
  const half = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / d;
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

// Recomputed directly from exported rows, independently of the browser summary.
function calculate(rows, field) {
  const evaluated = rows.filter((row) => LABELS.has(row.referenceLabel));
  const suggested = (row) => positive(row[field]);
  const correct = (row) => row[field] === row.referenceLabel;
  const sum = (predicate) => evaluated.filter(predicate).length;
  const suggestions = sum(suggested), hits = sum((row) => suggested(row) && correct(row));
  const unknown = sum((row) => row.referenceLabel === 'unknown');
  const positives = evaluated.length - unknown;
  const fp = sum((row) => suggested(row) && row.referenceLabel === 'unknown');
  const before = (row) => row.referenceLabel === 'unknown';
  const after = (row) => (suggested(row) ? row[field] : 'unknown') === row.referenceLabel;
  const simulated = sum(after), allSuggestions = rows.filter(suggested).length;
  return {
    evaluatedRows: evaluated.length, excludedRows: rows.length - evaluated.length,
    positiveReferenceRows: positives, unknownReferenceRows: unknown,
    allSuggestions, suggestionCount: suggestions, correctAddedSuggestions: hits,
    incorrectAddedSuggestions: suggestions - hits, missedPositiveRelationships: positives - hits,
    suggestionPrecision: ratio(hits, suggestions), suggestionPrecisionCi: interval(hits, suggestions),
    coverage: ratio(allSuggestions, rows.length), evaluatedCoverage: ratio(suggestions, evaluated.length),
    positiveRecall: ratio(hits, positives), unknownFalsePositives: fp,
    unknownFalsePositiveRate: ratio(fp, unknown), unknownFalsePositiveCi: interval(fp, unknown),
    validOutputs: sum((row) => LABELS.has(row[field])), validClassificationCorrect: sum(correct),
    baselineCorrect: unknown, simulatedCorrect: simulated,
    baselineAccuracy: ratio(unknown, evaluated.length), simulatedAccuracy: ratio(simulated, evaluated.length),
    improved: sum((row) => !before(row) && after(row)), harmed: sum((row) => before(row) && !after(row)),
    bothCorrect: sum((row) => before(row) && after(row)), neitherCorrect: sum((row) => !before(row) && !after(row)),
    netCorrectGain: simulated - unknown
  };
}

function validateRow(row, total, ids) {
  keys(row, ['id', 'baselineKind', 'referenceLabel', 'correctedLabelAfterReveal', 'postRevealEditCount',
    'outputStatus', 'modelKind', 'finalKind', 'guardAction', 'latencyMs']);
  require(typeof row.id === 'string' && /^case-\d{4}$/.test(row.id)
    && Number(row.id.slice(5)) >= 1 && Number(row.id.slice(5)) <= total && !ids.has(row.id), 'INVALID_CASE_ID');
  ids.add(row.id);
  require(row.baselineKind === 'unknown' && reference(row.referenceLabel)
    && count(row.postRevealEditCount) && timing(row.latencyMs), 'INVALID_ROW');
  require(row.postRevealEditCount === 0 ? row.correctedLabelAfterReveal === null
    : reference(row.correctedLabelAfterReveal), 'INVALID_REFERENCE_EDIT');
  require(STATUSES.includes(row.outputStatus), 'INVALID_OUTPUT_STATUS');
  if (['pending', 'parse_failed', 'engine_error', 'not_attempted', 'validation_failed'].includes(row.outputStatus)) {
    require(row.modelKind === null && row.finalKind === null && row.guardAction === 'none', 'FAILED_ROW_HAS_PREDICTION');
    require(row.outputStatus !== 'pending' || row.latencyMs === null, 'PENDING_ROW_HAS_LATENCY');
    return;
  }
  require(LABELS.has(row.modelKind) && LABELS.has(row.finalKind), 'INVALID_PREDICTION');
  if (row.outputStatus === 'model_abstained') {
    require(row.modelKind === 'unknown' && row.finalKind === 'unknown' && row.guardAction === 'none', 'INCONSISTENT_OUTPUT');
  } else if (row.outputStatus === 'model_classified') {
    require(positive(row.modelKind) && row.modelKind === row.finalKind
      && ['none', 'indices_recovered'].includes(row.guardAction), 'INCONSISTENT_OUTPUT');
  } else {
    require(positive(row.modelKind) && ((row.guardAction === 'downgraded' && row.finalKind === 'unknown')
      || (row.guardAction === 'relabelled' && positive(row.finalKind) && row.finalKind !== row.modelKind)), 'INCONSISTENT_OUTPUT');
  }
}

/**
 * Validate structure/privacy allowlists and recompute totals. Consistency does
 * not authenticate a browser run, a human reference label or model provenance.
 * Reports cannot be pooled: pseudonymous IDs restart in every scan and do not
 * identify repeated senders across files.
 */
export function auditTrialReport(file) {
  keys(file, ['schema', 'provenance', 'comparison', 'reference', 'summary', 'rows']);
  require(file.schema === TRIAL_SCHEMA, 'UNSUPPORTED_SCHEMA');
  keys(file.provenance, ['source', 'configId', 'promptSha256', 'modelId', 'runtimeVersion', 'guardVersion']);
  require(['gmail-snapshot', 'synthetic-fixture'].includes(file.provenance.source), 'INVALID_SOURCE');
  const pinned = { configId: TRIAL_CONFIG_ID, promptSha256: TRIAL_PROMPT_SHA256,
    modelId: MODEL_ID, runtimeVersion: WEBLLM_VERSION, guardVersion: GUARD_VERSION };
  require(Object.entries(pinned).every(([key, value]) => file.provenance[key] === value), 'PROVENANCE_MISMATCH');
  require(file.comparison === 'same-scan-unresolved-cohort; accept-all-suggestions simulation'
    && file.reference === 'human-labels-locked-before-inference', 'INVALID_COMPARISON');
  require(Array.isArray(file.rows) && file.rows.length <= 80, 'INVALID_ROW_COUNT');
  const ids = new Set();
  file.rows.forEach((row) => validateRow(row, file.rows.length, ids));

  const s = file.summary, rows = file.rows;
  keys(s, ['population', 'review', 'run', 'timing', 'baselineIntegrity', 'model', 'final']);
  const p = s.population;
  const populationCounts = ['baselineRows', 'alreadyClassified', 'unresolvedRows', 'suppliedCandidates',
    'missingCandidateInputs', 'noUsableSubjects', 'eligibleRows', 'selectedRows', 'notSampledRows', 'limit', 'sampleSeed'];
  keys(p, [...populationCounts, 'selection']);
  require(populationCounts.every((key) => count(p[key])) && p.limit >= 1 && p.limit <= 80
    && p.sampleSeed <= 0xFFFFFFFF && p.selection === 'seeded-shuffle-before-reference-labels', 'INVALID_POPULATION');
  require(p.baselineRows === p.alreadyClassified + p.unresolvedRows
    && p.unresolvedRows === p.suppliedCandidates + p.missingCandidateInputs
    && p.suppliedCandidates === p.eligibleRows + p.noUsableSubjects
    && p.eligibleRows === p.selectedRows + p.notSampledRows
    && p.selectedRows === rows.length && p.selectedRows === Math.min(p.limit, p.eligibleRows), 'POPULATION_MISMATCH');

  const review = {
    labelledRows: rows.length, unreviewedRows: 0,
    indeterminateRows: rows.filter((row) => row.referenceLabel === 'indeterminate').length,
    postRevealEditedRows: rows.filter((row) => row.postRevealEditCount > 0).length,
    postRevealEditCount: rows.reduce((sum, row) => sum + row.postRevealEditCount, 0)
  };
  same(s.review, review);
  const counts = Object.fromEntries(STATUSES.map((status) => [status, rows.filter((row) => row.outputStatus === status).length]));
  require(['completed', 'cancelled', 'failed'].includes(s.run?.outcome), 'INVALID_OUTCOME');
  require(s.run.outcome !== 'completed' || counts.pending === 0, 'COMPLETED_WITH_MISSING_RESULTS');
  const run = {
    state: 'finished', outcome: s.run.outcome, revealed: true,
    receivedRows: rows.length - counts.pending, pendingRows: counts.pending,
    validOutputs: counts.model_classified + counts.model_abstained + counts.model_guarded,
    explicitAbstentions: rows.filter((row) => row.modelKind === 'unknown').length,
    guardAbstentions: rows.filter((row) => row.finalKind === 'unknown' && positive(row.modelKind)).length,
    formatFailures: counts.parse_failed + counts.validation_failed,
    engineFailures: counts.engine_error, notAttempted: counts.not_attempted,
    complete: s.run.outcome === 'completed' && counts.pending === 0, counts
  };
  same(s.run, run);
  keys(s.timing, ['baselineMs', 'modelLoadMs', 'inferenceMs', 'totalMs'], ['humanReviewMs']);
  require(Object.values(s.timing).every(timing), 'INVALID_TIMING');
  const integrity = s.baselineIntegrity;
  keys(integrity, ['checked', 'unchanged', 'changedRows', 'missingRows', 'addedRows']);
  require([integrity.changedRows, integrity.missingRows, integrity.addedRows].every(count), 'INVALID_BASELINE_CHECK');
  const differences = integrity.changedRows + integrity.missingRows + integrity.addedRows;
  require((integrity.checked === false && integrity.unchanged === null && differences === 0)
    || (integrity.checked === true && integrity.unchanged === (differences === 0)), 'INVALID_BASELINE_CHECK');
  const model = calculate(rows, 'modelKind'), final = calculate(rows, 'finalKind');
  for (const [original, recalculated] of [[s.model, model], [s.final, final]]) {
    keys(original, METRICS); same(original, recalculated);
  }
  const checks = {
    gmailSnapshot: file.provenance.source === 'gmail-snapshot',
    completedRun: run.complete,
    baselineReportedUnchanged: integrity.checked && integrity.unchanged,
    hasAssessableCases: final.evaluatedRows > 0,
    noExcludedCases: final.excludedRows === 0,
    noInferenceFailures: run.formatFailures + run.engineFailures + run.notAttempted + run.pendingRows === 0,
    noUnexpectedRelabelling: rows.every((row) => row.guardAction !== 'relabelled'),
    hasPositiveSuggestions: final.allSuggestions > 0
  };
  return {
    schema: 'veto-gmail-ai-trial-analysis/1', provenance: { ...file.provenance },
    population: { ...p }, review, run, timing: { ...s.timing }, baselineIntegrity: { ...integrity },
    model, final, checks,
    limitations: [
      'One captured unresolved-sender cohort; not whole-mailbox accuracy or independent production validation.',
      'Simulation accepts every positive suggestion; canonical scanner classifications were not automatically changed.',
      'Arithmetic and schema consistency do not authenticate the human reference labels, baseline check or runtime provenance.',
      'Indeterminate references are excluded explicitly; pending and failed inference retains the no-AI fallback in the simulation.',
      'Do not pool files as distinct senders: pseudonymous case IDs restart for every trial.'
    ]
  };
}

export function formatTrialAudit(report) {
  const pct = (value) => value === null ? 'N/A' : `${(value * 100).toFixed(1)}%`;
  const sec = (value) => value === null || value === undefined ? 'N/A' : `${(value / 1000).toFixed(1)} s`;
  const f = report.final;
  const lines = [
    `Source: ${report.provenance.source}; candidate: ${report.provenance.configId}; outcome: ${report.run.outcome}`,
    `Selected: ${report.population.selectedRows}/${report.population.eligibleRows} eligible unresolved senders; assessable references: ${f.evaluatedRows}; excluded: ${f.excludedRows}.`,
    `No AI: ${f.baselineCorrect}/${f.evaluatedRows} correct within this unresolved cohort; 0 added suggestions; ${f.positiveReferenceRows} positive relationships missed.`
  ];
  for (const [name, m] of [['Raw model', report.model], ['AI + guard', f]]) {
    lines.push(`${name}: ${m.correctAddedSuggestions} correct additions; ${m.incorrectAddedSuggestions} incorrect additions; ${m.missedPositiveRelationships}/${m.positiveReferenceRows} positive relationships missed.`);
    lines.push(`  Suggestion precision: ${pct(m.suggestionPrecision)} (${m.correctAddedSuggestions}/${m.suggestionCount} assessable suggestions); coverage: ${pct(m.coverage)} (${m.allSuggestions}/${report.population.selectedRows} selected).`);
    if (m.suggestionPrecisionCi) lines.push(`  Suggestion precision 95% Wilson interval: ${pct(m.suggestionPrecisionCi.low)}–${pct(m.suggestionPrecisionCi.high)}.`);
    lines.push(`  False positives on reference unknown: ${m.unknownFalsePositives}/${m.unknownReferenceRows} (${pct(m.unknownFalsePositiveRate)}); simulation correct: ${m.simulatedCorrect}/${m.evaluatedRows}; improved ${m.improved}, harmed ${m.harmed}, net correct gain ${m.netCorrectGain}.`);
  }
  lines.push(`Output reliability: valid ${report.run.validOutputs}; format/validation failures ${report.run.formatFailures}; engine failures ${report.run.engineFailures}; not attempted ${report.run.notAttempted}; pending ${report.run.pendingRows}.`);
  lines.push(`Elapsed time: no-AI scan ${sec(report.timing.baselineMs)}; model setup ${sec(report.timing.modelLoadMs)}; inference ${sec(report.timing.inferenceMs)}; total added ${sec(report.timing.totalMs)}; human review ${sec(report.timing.humanReviewMs)}.`);
  lines.push(`Recorded checks (not a production acceptance gate): ${Object.entries(report.checks).map(([key, value]) => `${key}=${value ? 'yes' : 'no'}`).join('; ')}.`);
  for (const limitation of report.limitations) lines.push(`Note: ${limitation}`);
  return lines.join('\n');
}
