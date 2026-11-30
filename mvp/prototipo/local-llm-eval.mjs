/**
 * Evaluation for the local AI layer. Pure functions; no browser or GPU needed.
 *
 * Three systems are ALWAYS scored side by side on the same cases:
 *   model      - the language model's own decision, before any guard
 *   guardOnly  - the guard's keyword vocabulary used as a classifier (no model)
 *   final      - model + guard, i.e. what Veto would actually show
 * If `final` does not clearly beat `guardOnly`, the model adds no value.
 *
 * Metrics are reported with Wilson 95% intervals because these datasets are
 * small. A point estimate on 24 items is not a finding.
 */
import { ALLOWED_KINDS, prepareCompanyClassificationInput } from './local-llm-core.mjs';
import { keywordBaselineClassify, DEFAULT_GUARD_OPTIONS } from './local-llm-guard.mjs';
import { finalizeModelOutput } from './local-llm-pipeline.mjs';

const LABELS = [...ALLOWED_KINDS];
const POSITIVE = LABELS.filter((label) => label !== 'unknown');

/** Wilson score interval for a proportion. Returns null when n is 0. */
export function wilsonInterval(successes, n, z = 1.96) {
  if (!n) return null;
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const margin = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { low: Math.max(0, centre - margin), high: Math.min(1, centre + margin) };
}

const ratio = (numerator, denominator) => (denominator ? numerator / denominator : null);

/**
 * @param cases         dataset items {id, expected, language?, difficulty?}
 * @param predictedById Map id -> predicted label, or null when there was no valid output
 */
export function computeMetrics(cases, predictedById) {
  const matrix = Object.fromEntries(LABELS.map((expected) => [
    expected, Object.fromEntries([...LABELS, 'no_valid_output'].map((predicted) => [predicted, 0]))
  ]));
  const rows = [];
  let correct = 0, invalid = 0, suggestions = 0, correctSuggestions = 0, unknownTotal = 0, unknownFalsePositives = 0;
  const groups = { language: {}, difficulty: {} };
  const bump = (kind, key, ok) => {
    if (!key) return;
    const bucket = (groups[kind][key] ||= { n: 0, correct: 0 });
    bucket.n += 1; if (ok) bucket.correct += 1;
  };

  for (const item of cases) {
    const id = String(item.id);
    const expected = LABELS.includes(item.expected) ? item.expected : 'unknown';
    const raw = predictedById.get(id);
    const predicted = LABELS.includes(raw) ? raw : 'no_valid_output';
    const ok = predicted === expected;
    matrix[expected][predicted] += 1;
    if (ok) correct += 1;
    if (predicted === 'no_valid_output') invalid += 1;
    if (POSITIVE.includes(predicted)) { suggestions += 1; if (ok) correctSuggestions += 1; }
    if (expected === 'unknown') { unknownTotal += 1; if (POSITIVE.includes(predicted)) unknownFalsePositives += 1; }
    bump('language', item.language, ok);
    bump('difficulty', item.difficulty, ok);
    rows.push({ id, expected, predicted, correct: ok, language: item.language || '', difficulty: item.difficulty || '' });
  }

  const total = cases.length;
  const perClass = Object.fromEntries(LABELS.map((label) => {
    const tp = matrix[label][label];
    const fp = LABELS.reduce((sum, other) => sum + (other === label ? 0 : matrix[other][label]), 0);
    const support = Object.values(matrix[label]).reduce((a, b) => a + b, 0);
    const fn = support - tp;
    const precision = ratio(tp, tp + fp);
    const recall = ratio(tp, tp + fn);
    const f1 = precision && recall ? (2 * precision * recall) / (precision + recall) : 0;
    return [label, { support, tp, fp, fn, precision, recall, f1, recallCi: wilsonInterval(tp, support) }];
  }));

  const positiveSupport = POSITIVE.reduce((sum, label) => sum + perClass[label].support, 0);
  const positiveHits = POSITIVE.reduce((sum, label) => sum + perClass[label].tp, 0);
  const finish = (bucket) => ({ ...bucket, accuracy: ratio(bucket.correct, bucket.n), ci: wilsonInterval(bucket.correct, bucket.n) });

  return {
    total, correct,
    accuracy: ratio(correct, total) ?? 0,
    accuracyCi: wilsonInterval(correct, total),
    macroF1: LABELS.reduce((sum, label) => sum + perClass[label].f1, 0) / LABELS.length,
    suggestionCount: suggestions,
    suggestionPrecision: ratio(correctSuggestions, suggestions),
    suggestionPrecisionCi: wilsonInterval(correctSuggestions, suggestions),
    coverage: ratio(suggestions, total) ?? 0,
    positiveRecall: ratio(positiveHits, positiveSupport),
    unknownFalsePositiveRate: ratio(unknownFalsePositives, unknownTotal) ?? 0,
    unknownFalsePositiveCi: wilsonInterval(unknownFalsePositives, unknownTotal),
    unknownFalsePositives, expectedUnknown: unknownTotal,
    invalidOutputRate: ratio(invalid, total) ?? 0,
    invalidOutputs: invalid,
    perClass, confusion: matrix,
    byLanguage: Object.fromEntries(Object.entries(groups.language).map(([k, v]) => [k, finish(v)])),
    byDifficulty: Object.fromEntries(Object.entries(groups.difficulty).map(([k, v]) => [k, finish(v)])),
    rows
  };
}

/** The model-free baseline: the guard's vocabulary used as a classifier. */
export function scoreKeywordBaseline(cases) {
  const predicted = new Map(cases.map((item) => {
    const prepared = prepareCompanyClassificationInput(item);
    return [String(item.id), keywordBaselineClassify(prepared.subjects).kind];
  }));
  return computeMetrics(cases, predicted);
}

/**
 * Score one run (array of final records from the pipeline) three ways.
 * Also reports whether the guard helped or hurt, case by case.
 */
export function scoreRun(cases, records) {
  const byId = new Map(records.map((record) => [String(record.id), record]));
  const isInvalid = (r) => !r || ['parse_failed', 'not_attempted', 'engine_error'].includes(r.modelOutputStatus);
  const model = new Map(), final = new Map();
  let downgrades = 0, relabels = 0, indexRecoveries = 0, helped = 0, hurt = 0, neutral = 0;
  for (const item of cases) {
    const id = String(item.id);
    const r = byId.get(id);
    model.set(id, isInvalid(r) ? null : r.modelKind);
    final.set(id, isInvalid(r) ? null : r.kind);
    if (!isInvalid(r)) {
      if (r.guardAction === 'downgraded') downgrades += 1;
      if (r.guardAction === 'relabelled') relabels += 1;
      if (r.guardAction === 'indices_recovered') indexRecoveries += 1;
      const modelOk = r.modelKind === item.expected, finalOk = r.kind === item.expected;
      if (finalOk && !modelOk) helped += 1; else if (modelOk && !finalOk) hurt += 1; else neutral += 1;
    }
  }
  const modelMetrics = computeMetrics(cases, model);
  const finalMetrics = computeMetrics(cases, final);
  const guardOnly = scoreKeywordBaseline(cases);
  const n = cases.length;
  return {
    model: modelMetrics, guardOnly, final: finalMetrics,
    guard: {
      labelChanges: downgrades + relabels, downgrades, relabels, indexRecoveries,
      labelChangeRate: ratio(downgrades + relabels, n) ?? 0,
      helped, hurt, neutral
    },
    // Does the model add anything on top of keywords? (paired comparison)
    modelAddsValue: pairedComparison(cases, final, new Map(guardOnly.rows.map((row) => [row.id, row.predicted])))
  };
}

/** Paired discordance between two systems: who is right when they disagree. */
export function pairedComparison(cases, predictedA, predictedB) {
  let onlyA = 0, onlyB = 0, both = 0, neither = 0;
  for (const item of cases) {
    const id = String(item.id);
    const a = predictedA.get(id) === item.expected, b = predictedB.get(id) === item.expected;
    if (a && b) both += 1; else if (a) onlyA += 1; else if (b) onlyB += 1; else neither += 1;
  }
  return { onlyFirstCorrect: onlyA, onlySecondCorrect: onlyB, bothCorrect: both, neitherCorrect: neither };
}

/**
 * Replay recorded raw model outputs through the CURRENT parser and guard.
 * This is how guard changes are evaluated without a GPU, and why a run file
 * stores raw responses rather than conclusions.
 */
export function replayRun(cases, runRecords, guardOptions = DEFAULT_GUARD_OPTIONS) {
  const byId = new Map(runRecords.map((entry) => [String(entry.id), entry]));
  return cases.map((item) => {
    const prepared = prepareCompanyClassificationInput(item);
    const entry = byId.get(prepared.id);
    if (!prepared.subjects.length) return { id: prepared.id, kind: 'unknown', modelOutputStatus: 'not_attempted', modelKind: null, guardAction: 'none' };
    if (!entry || entry.status === 'engine_error') return { id: prepared.id, kind: 'unknown', modelOutputStatus: 'engine_error', modelKind: null, guardAction: 'none' };
    return finalizeModelOutput(entry.rawResponse || '', prepared, guardOptions);
  });
}

/** Repeatability across repeated runs of identical inputs. */
export function reproducibility(cases, runs, guardOptions = DEFAULT_GUARD_OPTIONS) {
  if (!Array.isArray(runs) || runs.length < 2) return { runs: runs?.length || 0, comparable: false };
  const replayed = runs.map((run) => replayRun(cases, run, guardOptions));
  const rawById = (run) => new Map(run.map((entry) => [String(entry.id), entry.rawResponse || '']));
  const raws = runs.map(rawById);
  let identicalRaw = 0, identicalFinal = 0; const unstable = [];
  for (const item of cases) {
    const id = String(item.id);
    const rawSet = new Set(raws.map((m) => m.get(id)));
    const finalSet = new Set(replayed.map((run) => run.find((r) => String(r.id) === id)?.kind));
    if (rawSet.size === 1) identicalRaw += 1;
    if (finalSet.size === 1) identicalFinal += 1;
    else unstable.push({ id, finalKinds: [...finalSet] });
  }
  return {
    runs: runs.length, comparable: true, cases: cases.length,
    identicalRawRate: identicalRaw / cases.length,
    identicalFinalRate: identicalFinal / cases.length,
    unstable
  };
}

export const DEFAULT_TARGETS = Object.freeze({
  accuracy: 0.95,
  suggestionPrecision: 0.98,
  unknownFalsePositiveRate: 0.02,
  invalidOutputRate: 0,
  minimumCases: 200
});

/**
 * Check engineering targets. Passing this on SYNTHETIC data never makes the AI
 * validated for real scans; that needs human-labelled, consented real examples.
 */
export function acceptanceGate(metrics, targets = DEFAULT_TARGETS) {
  const checks = [
    { name: 'accuracy', value: metrics.accuracy, target: targets.accuracy, ok: metrics.accuracy >= targets.accuracy },
    { name: 'suggestionPrecision', value: metrics.suggestionPrecision, target: targets.suggestionPrecision, ok: metrics.suggestionPrecision !== null && metrics.suggestionPrecision >= targets.suggestionPrecision },
    { name: 'unknownFalsePositiveRate', value: metrics.unknownFalsePositiveRate, target: targets.unknownFalsePositiveRate, ok: metrics.unknownFalsePositiveRate <= targets.unknownFalsePositiveRate },
    { name: 'invalidOutputRate', value: metrics.invalidOutputRate, target: targets.invalidOutputRate, ok: metrics.invalidOutputRate <= targets.invalidOutputRate },
    { name: 'sampleSize', value: metrics.total, target: targets.minimumCases, ok: metrics.total >= targets.minimumCases }
  ];
  const caveats = [];
  if (metrics.suggestionPrecisionCi && metrics.suggestionPrecisionCi.low < targets.suggestionPrecision) {
    caveats.push(`Suggestion-precision 95% interval lower bound is ${(metrics.suggestionPrecisionCi.low * 100).toFixed(1)}%, below the ${(targets.suggestionPrecision * 100).toFixed(0)}% target: the sample is too small to demonstrate it.`);
  }
  caveats.push('Synthetic data cannot validate real-scan reliability.');
  return { pass: checks.every((check) => check.ok), checks, caveats };
}
