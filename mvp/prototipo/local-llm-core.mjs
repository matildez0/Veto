/**
 * Pure helpers for Veto's browser-local generative AI layer.
 * Classification decisions and output validation stay testable without loading WebLLM.
 */

export const MODEL_ID = 'Qwen3.5-2B-q4f16_1-MLC';
export const MODEL_NAME = 'Qwen3.5 2B (quantizado)';
export const MODEL_DOWNLOAD_MB = 1080;
export const ESTIMATED_VRAM_MB = 2200;
export const WEBLLM_VERSION = '0.2.89';

/**
 * Real-scan reliability gate. Flip `validatedForRealScans` ONLY when a frozen
 * configuration has passed the acceptance gate on a sealed, human-labelled,
 * consented hold-out (see ai-eval/README.md). Synthetic data cannot do this.
 */
export const RELIABILITY = Object.freeze({
  validatedForRealScans: false,
  reason: 'No frozen configuration has passed an independent, human-labelled validation yet.'
});

export const ALLOWED_KINDS = Object.freeze([
  'likely_account',
  'purchase',
  'newsletter',
  'unknown'
]);

export const ALLOWED_EVIDENCE = Object.freeze([
  'account_creation_or_registration',
  'account_access_or_profile',
  'order_or_shipment',
  'payment_or_receipt',
  'editorial_or_marketing',
  'insufficient_or_ambiguous'
]);

const KIND_BY_EVIDENCE = Object.freeze({
  account_creation_or_registration: 'likely_account',
  account_access_or_profile: 'likely_account',
  order_or_shipment: 'purchase',
  payment_or_receipt: 'purchase',
  editorial_or_marketing: 'newsletter',
  insufficient_or_ambiguous: 'unknown'
});

/**
 * Conservative domain validation. The full From address is never passed to AI.
 */
export function sanitizeDomainForModel(value, maxLength = 253) {
  const domain = String(value ?? '').trim().toLowerCase();
  if (!domain || domain.length > maxLength || !/^[a-z0-9.-]+$/.test(domain)) return '';
  const labels = domain.split('.');
  if (labels.length < 2 || labels.some((label) => (
    !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  ))) return '';
  return domain;
}

/**
 * Remove common high-risk values from sender names and subject lines.
 * This is metadata minimisation, not a general-purpose PII detector.
 */
export function sanitizeTextForModel(value, maxLength = 180) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi, '[URL]')
    .replace(/\b[A-Z]{2}\d{2}(?:[\s-]?[A-Z0-9]){11,30}\b/gi, '[IBAN]')
    .replace(/\b(?:\d[\s.-]?){13,19}\b/g, '[CARD]')
    .replace(/(?<![\w])\+?\d{2,3}[\s.-]\d{3}[\s.-]\d{3}[\s.-]\d{3}(?![\w])/g, '[PHONE]')
    .replace(/\b\d{9}\b/g, '[ID]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]')
    .replace(/<\[EMAIL\]>/g, '[EMAIL]')
    .replace(/\b\d{4,8}\b/g, '[CODE]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export const sanitizeSubjectForModel = sanitizeTextForModel;

function boundedCount(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(10000, Math.floor(number))) : fallback;
}

function calculateActivitySpanDays(firstDate, lastDate, explicitSpan) {
  if (Number.isFinite(Number(explicitSpan))) {
    return Math.max(0, Math.min(3650, Math.floor(Number(explicitSpan))));
  }
  const first = Date.parse(firstDate || '');
  const last = Date.parse(lastDate || '');
  if (!Number.isFinite(first) || !Number.isFinite(last)) return 0;
  return Math.max(0, Math.min(3650, Math.floor(Math.abs(last - first) / 86400000)));
}

/**
 * Build the minimum useful local context. No full email address, email body,
 * attachment, Gmail ID, recipient address or unsubscribe URL is included.
 */
export function prepareCompanyClassificationInput(company, index = 0) {
  const subjects = Array.isArray(company?.subjects) ? company.subjects : [];
  const cleanSubjects = [...new Set(subjects
    .map((subject) => sanitizeTextForModel(subject, 180))
    .filter(Boolean))].slice(0, 8);

  return {
    // Preserve a caller-provided local correlation ID (used by benchmark/holdout
    // datasets). Production scanner inputs omit it and continue to fall back to
    // the array index. This ID is never included in the model prompt.
    id: company?.id !== undefined && company?.id !== null && String(company.id) !== ''
      ? String(company.id)
      : String(index),
    senderName: sanitizeTextForModel(company?.senderName || '', 60),
    domain: sanitizeDomainForModel(company?.domain || ''),
    emailCount: boundedCount(company?.emailCount ?? company?.count),
    recentCount: boundedCount(company?.recentCount),
    activitySpanDays: calculateActivitySpanDays(
      company?.firstDate,
      company?.lastDate,
      company?.activitySpanDays
    ),
    subjects: cleanSubjects
  };
}

/**
 * Parse and strictly validate model output. The model cannot create sectors,
 * companies, contacts, URLs or recipients. Positive labels must cite at least
 * one supplied subject index; unknown must abstain with no supporting indices.
 */
export function parseClassificationResponse(raw, localId = '', subjectCount = 0) {
  if (typeof raw !== 'string' || !raw.trim() || String(localId) === '') return [];
  const withoutFence = raw
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
  const start = withoutFence.indexOf('{');
  const end = withoutFence.lastIndexOf('}');
  if (start < 0 || end <= start) return [];

  let parsed;
  try { parsed = JSON.parse(withoutFence.slice(start, end + 1)); } catch { return []; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];

  // One model request classifies one sender, so a model-generated ID or
  // results[] wrapper is unnecessary and prone to semantic confusion.
  const allowedKeys = new Set(['evidence', 'subject_indices']);
  const keys = Object.keys(parsed);
  if (keys.length !== allowedKeys.size || keys.some((key) => !allowedKeys.has(key))) return [];

  const evidence = String(parsed.evidence ?? '');
  const kind = KIND_BY_EVIDENCE[evidence];
  if (!kind || !ALLOWED_KINDS.includes(kind)) return [];

  const subjectIndices = parsed.subject_indices;
  if (!Array.isArray(subjectIndices) || subjectIndices.length > 8
    || subjectIndices.some((value) => !Number.isInteger(value) || value < 0)) return [];
  const maxSubjects = Number(subjectCount);
  if (Number.isFinite(maxSubjects) && subjectIndices.some((value) => value >= maxSubjects)) return [];
  if (new Set(subjectIndices).size !== subjectIndices.length) return [];
  if (kind !== 'unknown' && subjectIndices.length === 0) return [];

  // Some model generations cite the neutral subjects it considered even when
  // selecting insufficient_or_ambiguous. Those indices are not positive
  // evidence. Validate that they are in range, then discard them so a valid
  // abstention is not misreported as a parser failure.
  const normalizedSubjectIndices = kind === 'unknown' ? [] : subjectIndices;
  return [{ id: String(localId), kind, evidence, subjectIndices: normalizedSubjectIndices }];
}

// The evidence guard lives in local-llm-guard.mjs (guard-2.x). It is re-exported
// here so existing imports keep working. See that file for design rules.
export {
  GUARD_VERSION,
  DEFAULT_GUARD_OPTIONS,
  reconcileClassificationEvidence,
  keywordBaselineClassify
} from './local-llm-guard.mjs';

/** Convert a validated result into an unconfirmed UI suggestion. */
export function createReviewSuggestion(result) {
  if (!result || KIND_BY_EVIDENCE[result.evidence] !== result.kind || result.kind === 'unknown') return null;
  if (!Array.isArray(result.subjectIndices) || result.subjectIndices.length === 0) return null;
  return { kind: result.kind, evidence: result.evidence, subjectIndices: [...result.subjectIndices] };
}

export function evaluateClassificationBenchmark(cases, predictions) {
  const labels = [...ALLOWED_KINDS];
  const predictionById = new Map((Array.isArray(predictions) ? predictions : []).map((item) => [String(item.id), item]));
  const matrix = Object.fromEntries(labels.map((expected) => [
    expected,
    Object.fromEntries([...labels, 'no_valid_output'].map((predicted) => [predicted, 0]))
  ]));
  let correct = 0;
  let validOutputs = 0;
  let modelAbstentions = 0;
  let parseFailures = 0;
  let evidenceGuardAdjustments = 0;
  let actionable = 0;
  let correctActionable = 0;
  let unknownCount = 0;
  let falsePromotions = 0;
  const rows = [];

  for (const [index, item] of (Array.isArray(cases) ? cases : []).entries()) {
    const id = String(item.id ?? index);
    const expected = labels.includes(item.expected) ? item.expected : 'unknown';
    const result = predictionById.get(id);
    const outputStatus = result?.modelOutputStatus || (result ? 'model_classified' : 'no_valid_output');
    if (outputStatus === 'model_abstained') modelAbstentions++;
    if (outputStatus === 'parse_failed') parseFailures++;
    if (outputStatus === 'model_guarded') evidenceGuardAdjustments++;
    const predicted = result && labels.includes(result.kind) && outputStatus !== 'parse_failed' && outputStatus !== 'not_attempted'
      ? result.kind
      : 'no_valid_output';
    const isCorrect = predicted === expected;
    matrix[expected][predicted] += 1;
    if (isCorrect) correct += 1;
    if (predicted !== 'no_valid_output') validOutputs += 1;
    if (expected === 'unknown') {
      unknownCount += 1;
      if (predicted !== 'unknown' && predicted !== 'no_valid_output') falsePromotions += 1;
    }
    if (predicted !== 'unknown' && predicted !== 'no_valid_output') {
      actionable += 1;
      if (isCorrect) correctActionable += 1;
    }
    rows.push({
      id,
      domain: String(item.domain || ''),
      senderName: String(item.senderName || ''),
      subjects: Array.isArray(item.subjects) ? [...item.subjects] : [],
      expected,
      predicted,
      evidence: result && ALLOWED_EVIDENCE.includes(result.evidence) ? result.evidence : null,
      subjectIndices: result && Array.isArray(result.subjectIndices) ? [...result.subjectIndices] : [],
      modelOutputStatus: outputStatus,
      guardReason: result?.guardReason || '',
      correct: isCorrect
    });
  }

  const perClass = Object.fromEntries(labels.map((label) => {
    const tp = matrix[label][label];
    const fp = labels.reduce((sum, expected) => sum + (expected === label ? 0 : matrix[expected][label]), 0);
    const fn = labels.reduce((sum, predicted) => sum + (predicted === label ? 0 : matrix[label][predicted]), 0)
      + matrix[label].no_valid_output;
    const precision = tp + fp ? tp / (tp + fp) : 0;
    const recall = tp + fn ? tp / (tp + fn) : 0;
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
    return [label, { support: labels.reduce((sum, predicted) => sum + matrix[label][predicted], 0) + matrix[label].no_valid_output, precision, recall, f1 }];
  }));

  const total = rows.length;
  const macroF1 = labels.length ? labels.reduce((sum, label) => sum + perClass[label].f1, 0) / labels.length : 0;
  return {
    total,
    correct,
    accuracy: total ? correct / total : 0,
    macroF1,
    validOutputRate: total ? validOutputs / total : 0,
    modelAbstentions,
    parseFailures,
    evidenceGuardAdjustments,
    actionableCoverage: total ? actionable / total : 0,
    actionablePrecision: actionable ? correctActionable / actionable : 0,
    unknownFalsePromotionRate: unknownCount ? falsePromotions / unknownCount : 0,
    falsePromotionsOfUnknown: falsePromotions,
    expectedUnknown: unknownCount,
    perClass,
    matrix,
    rows
  };
}
