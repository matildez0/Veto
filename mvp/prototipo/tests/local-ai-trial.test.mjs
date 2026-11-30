import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createScanTrial, TRIAL_CONFIG_ID, TRIAL_PROMPT_SHA256 } from '../local-ai-trial.mjs';
import { getConfig, PROMPT_COMPACT_V9 } from '../local-llm-config.mjs';

const EVIDENCE = {
  likely_account: 'account_access_or_profile', purchase: 'order_or_shipment',
  newsletter: 'editorial_or_marketing', unknown: 'insufficient_or_ambiguous'
};
const result = (id, kind, extra = {}) => ({
  id, kind, modelKind: kind, evidence: EVIDENCE[kind],
  subjectIndices: kind === 'unknown' ? [] : [0],
  modelOutputStatus: kind === 'unknown' ? 'model_abstained' : 'model_classified',
  guardAction: 'none', ...extra
});

function fixture(count = 5, extra = {}) {
  const baselineRows = Array.from({ length: count }, (_, i) => ({
    id: `private-${i}.example`, kind: 'unknown', evidence: { reason: 'original', subject: `private subject ${i}` }
  }));
  baselineRows.push({ id: 'known.example', kind: 'likely_account', evidence: { subject: 'verified baseline' } });
  const candidates = baselineRows.slice(0, count).map((row, i) => ({
    id: row.id, domain: row.id, senderName: `Private Sender ${i}`, subjects: [`Your parcel ${i} is ready`],
    emailCount: 2, recentCount: 1, body: 'private body', gmailId: 'private-gmail-id', token: 'private-token'
  }));
  return { baselineRows, candidates, trial: createScanTrial({ baselineRows, candidates, ...extra }) };
}
function labelled(count = 5, labels = [], options = {}) {
  const data = fixture(count, options);
  data.rows = data.trial.reviewRows();
  for (const [i, row] of data.rows.entries()) data.trial.setLabel(row.id, labels[i] || 'unknown');
  data.trial.start();
  return data;
}

test('trial pins the exact V9 system prompt and does not change production default', () => {
  assert.equal(TRIAL_CONFIG_ID, 'v9-compact');
  assert.equal(getConfig(TRIAL_CONFIG_ID).system, PROMPT_COMPACT_V9);
  assert.equal(createHash('sha256').update(PROMPT_COMPACT_V9).digest('hex'), TRIAL_PROMPT_SHA256);
  assert.equal(getConfig().id, 'baseline-v8');
});

test('the trial copies a prepared snapshot and cannot mutate canonical data', () => {
  const data = fixture(2);
  const original = JSON.stringify(data.baselineRows);
  const inputBefore = data.trial.reviewRows();
  data.candidates[0].subjects[0] = 'later email';
  data.candidates[0].domain = 'changed.example';
  const received = data.trial.reviewRows();
  received[0].input.subjects[0] = 'mutated through caller';
  assert.deepEqual(data.trial.reviewRows(), inputBefore);
  assert.equal(JSON.stringify(data.baselineRows), original);
  for (const row of inputBefore) {
    assert.match(row.id, /^case-\d{4}$/);
    assert.equal(row.input.id, row.id);
    assert.equal('body' in row.input, false);
    assert.equal('gmailId' in row.input, false);
    assert.equal('token' in row.input, false);
  }
});

test('sanitisation bounds the actual captured inference inputs before reference labels', () => {
  const base = [{ id: 'local', kind: 'unknown' }];
  const source = [{ id: 'local', domain: 'good.example', senderName: 'Name <mail@secret.example>',
    subjects: ['Message to name@secret.example with code 123456 and https://secret.example/private', ...Array.from({ length: 20 }, (_, i) => `Title ${i}`)],
    emailCount: 1000000, fullFrom: 'private@secret.example' }];
  const trial = createScanTrial({ baselineRows: base, candidates: source });
  const [row] = trial.reviewRows();
  assert.equal(row.input.subjects.length, 8);
  assert.match(row.input.subjects[0], /\[EMAIL\].*\[CODE\].*\[URL\]/);
  assert.equal(row.input.emailCount, 10000);
  assert.equal('fullFrom' in row.input, false);
  trial.setLabel(row.id, 'unknown'); trial.start();
  assert.deepEqual(trial.inputRows()[0], row.input);
});

test('selection is deterministic, bounded, and independent of candidate arrival order', () => {
  const { baselineRows, candidates, trial } = fixture(50, { limit: 20, sampleSeed: 17 });
  const same = createScanTrial({ baselineRows: [...baselineRows].reverse(), candidates: [...candidates].reverse(), limit: 20, sampleSeed: 17 });
  const other = createScanTrial({ baselineRows, candidates, limit: 20, sampleSeed: 18 });
  assert.deepEqual(trial.reviewRows(), same.reviewRows());
  assert.notDeepEqual(trial.reviewRows(), other.reviewRows());
  const p = trial.score().population;
  assert.equal(p.selectedRows, 20); assert.equal(p.eligibleRows, 50); assert.equal(p.notSampledRows, 30);
  assert.equal(p.alreadyClassified, 1); assert.equal(p.selection, 'seeded-shuffle-before-reference-labels');
});

test('known results and duplicate correlation IDs cannot enter the cohort', () => {
  const { baselineRows, candidates } = fixture(2);
  assert.throws(() => createScanTrial({ baselineRows, candidates: [...candidates, { id: 'known.example', subjects: ['text'] }] }), /UNRESOLVED/);
  assert.throws(() => createScanTrial({ baselineRows, candidates: [...candidates, candidates[0]] }), /UNIQUE/);
  assert.throws(() => createScanTrial({ baselineRows: [...baselineRows, baselineRows[0]], candidates }), /BASELINE/);
  assert.throws(() => createScanTrial({ baselineRows, candidates, limit: 500 }), /OPTIONS/);
});

test('missing metadata and subjects are explicit exclusions rather than hidden unknown predictions', () => {
  const { baselineRows, candidates } = fixture(4);
  candidates[0].subjects = [];
  const trial = createScanTrial({ baselineRows, candidates: candidates.slice(0, 3) });
  assert.equal(trial.score().population.missingCandidateInputs, 1);
  assert.equal(trial.score().population.noUsableSubjects, 1);
  assert.equal(trial.reviewRows().length, 2);
});

test('all references must be saved before inference; output and metrics remain hidden until reveal', () => {
  const { trial } = fixture(2);
  const [first, second] = trial.reviewRows();
  assert.throws(() => trial.inputRows(), /START_BEFORE/);
  assert.throws(() => trial.recordResult(result(first.id, 'purchase')), /NOT_RUNNING/);
  assert.throws(() => trial.start(), /LABEL_EVERY/);
  trial.setLabel(first.id, 'purchase');
  assert.throws(() => trial.start(), /LABEL_EVERY/);
  trial.setLabel(second.id, 'indeterminate'); trial.start();
  assert.throws(() => trial.setLabel(first.id, 'unknown'), /LOCKED/);
  trial.recordResult(result(first.id, 'purchase')); trial.recordResult(result(second.id, 'unknown'));
  assert.equal('result' in trial.reviewRows()[0], false);
  assert.equal('final' in trial.score(), false);
  assert.throws(() => trial.reveal(), /FINISH/);
  trial.finish();
  assert.throws(() => trial.exportReport(), /REVEAL/);
  trial.reveal();
  assert.equal(trial.reviewRows()[0].result.kind, 'purchase');
  assert.equal(trial.score().final.evaluatedRows, 1);
});

test('late, duplicate, or unrelated results cannot be attached to a different case', () => {
  const { trial, rows } = labelled(2);
  assert.throws(() => trial.recordResult(result('not-a-case', 'purchase')), /UNKNOWN_CASE/);
  trial.recordResult(result(rows[1].id, 'newsletter'));
  trial.recordResult(result(rows[0].id, 'purchase'));
  assert.throws(() => trial.recordResult(result(rows[0].id, 'unknown')), /DUPLICATE/);
  trial.finish(); trial.reveal();
  assert.deepEqual(trial.reviewRows().map((row) => row.result.kind), ['purchase', 'newsletter']);
  assert.throws(() => trial.recordResult(result(rows[0].id, 'unknown')), /NOT_RUNNING/);
});

test('paired scoring counts useful additions, misleading positive labels and harm separately', () => {
  const { trial, rows } = labelled(5, ['purchase', 'newsletter', 'unknown', 'purchase', 'unknown']);
  trial.recordResult(result(rows[0].id, 'purchase'), { latencyMs: 100 });
  trial.recordResult(result(rows[1].id, 'purchase'), { latencyMs: 200 });
  trial.recordResult(result(rows[2].id, 'purchase'), { latencyMs: 300 });
  trial.recordResult(result(rows[3].id, 'unknown'), { latencyMs: 400 });
  trial.recordResult({ id: rows[4].id, modelOutputStatus: 'engine_error' }, { latencyMs: 500 });
  trial.finish('completed', { modelLoadMs: 2000, inferenceMs: 1500, totalMs: 3500 }); trial.reveal();
  const { final, run, timing } = trial.score();
  assert.equal(final.correctAddedSuggestions, 1); assert.equal(final.incorrectAddedSuggestions, 2);
  assert.equal(final.missedPositiveRelationships, 2); assert.equal(final.suggestionPrecision, 1 / 3);
  assert.equal(final.coverage, 3 / 5); assert.equal(final.unknownFalsePositiveRate, 1 / 2);
  assert.equal(final.baselineCorrect, 2); assert.equal(final.simulatedCorrect, 2);
  assert.equal(final.improved, 1); assert.equal(final.harmed, 1); assert.equal(final.netCorrectGain, 0);
  assert.equal(final.neitherCorrect, 2); assert.equal(final.bothCorrect, 1);
  assert.equal(final.validOutputs, 4); assert.equal(run.engineFailures, 1);
  assert.equal(run.explicitAbstentions, 1); assert.equal(timing.totalMs, 3500);
  assert.ok(final.suggestionPrecisionCi.low < final.suggestionPrecision);
});

test('raw model and guarded suggestion scores remain separate', () => {
  const { trial, rows } = labelled(1, ['purchase']);
  trial.recordResult(result(rows[0].id, 'unknown', {
    modelKind: 'purchase', modelOutputStatus: 'model_guarded', guardAction: 'downgraded'
  }));
  trial.finish(); trial.reveal();
  assert.equal(trial.score().model.correctAddedSuggestions, 1);
  assert.equal(trial.score().final.correctAddedSuggestions, 0);
  assert.equal(trial.score().run.guardAbstentions, 1);
  assert.equal(trial.score().run.explicitAbstentions, 0);
});

test('zero suggestions have undefined precision; no reviewed unknowns have undefined false-positive rate', () => {
  const { trial, rows } = labelled(1, ['purchase']);
  trial.recordResult(result(rows[0].id, 'unknown')); trial.finish(); trial.reveal();
  const score = trial.score().final;
  assert.equal(score.suggestionPrecision, null); assert.equal(score.suggestionPrecisionCi, null);
  assert.equal(score.unknownFalsePositiveRate, null); assert.equal(score.coverage, 0);
});

test('indeterminate is excluded explicitly and is not a fifth model category', () => {
  const { trial, rows } = labelled(2, ['unknown', 'indeterminate']);
  trial.recordResult(result(rows[0].id, 'unknown')); trial.recordResult(result(rows[1].id, 'purchase'));
  trial.finish(); trial.reveal();
  const score = trial.score();
  assert.equal(score.review.indeterminateRows, 1); assert.equal(score.final.evaluatedRows, 1);
  assert.equal(score.final.excludedRows, 1); assert.equal(score.final.allSuggestions, 1);
  assert.equal(score.final.suggestionCount, 0); assert.equal(score.final.suggestionPrecision, null);
});

test('post-reveal reference edits never rewrite blind accuracy', () => {
  const { trial, rows } = labelled(1, ['unknown']);
  trial.recordResult(result(rows[0].id, 'purchase')); trial.finish(); trial.reveal();
  trial.setLabel(rows[0].id, 'purchase');
  const exported = trial.exportReport();
  assert.equal(exported.summary.final.incorrectAddedSuggestions, 1);
  assert.equal(exported.summary.final.correctAddedSuggestions, 0);
  assert.equal(exported.summary.review.postRevealEditedRows, 1);
  assert.equal(exported.rows[0].referenceLabel, 'unknown');
  assert.equal(exported.rows[0].correctedLabelAfterReveal, 'purchase');
});

test('partial cancellation is measured over the fixed cohort with pending rows and no fabricated outputs', () => {
  const { trial, rows } = labelled(3, ['purchase', 'purchase', 'unknown']);
  trial.recordResult(result(rows[0].id, 'purchase'));
  assert.throws(() => trial.finish(), /INCOMPLETE_RESULTS/);
  trial.finish('cancelled'); trial.reveal();
  const report = trial.exportReport();
  assert.equal(report.summary.run.complete, false); assert.equal(report.summary.run.pendingRows, 2);
  assert.equal(report.summary.final.evaluatedRows, 3); assert.equal(report.summary.final.coverage, 1 / 3);
  assert.equal(report.summary.final.validOutputs, 1);
  assert.equal(report.rows[1].outputStatus, 'pending'); assert.equal(report.rows[1].finalKind, null);
});

test('model load failure is distinct from intentional unknown and preserves the no-AI fallback', () => {
  const { trial } = labelled(2, ['purchase', 'unknown']);
  trial.finish('failed', { modelLoadMs: 1234 }); trial.reveal();
  const report = trial.exportReport();
  assert.equal(report.summary.run.outcome, 'failed'); assert.equal(report.summary.run.pendingRows, 2);
  assert.equal(report.summary.run.explicitAbstentions, 0);
  assert.equal(report.summary.final.simulatedCorrect, report.summary.final.baselineCorrect);
});

test('invalid support or unexpected output fails validation instead of producing a suggestion', () => {
  const { trial, rows } = labelled(4);
  trial.recordResult(result(rows[0].id, 'purchase', { subjectIndices: [99] }));
  trial.recordResult(result(rows[1].id, 'purchase', { evidence: 'account_access_or_profile' }));
  trial.recordResult(result(rows[2].id, 'unknown', { subjectIndices: [0] }));
  trial.recordResult(result(rows[3].id, 'purchase', { modelOutputStatus: 'hallucinated-status' }));
  trial.finish(); trial.reveal();
  assert.equal(trial.score().run.formatFailures, 4);
  assert.equal(trial.score().final.allSuggestions, 0);
});

test('model kind, status and guard action must agree; empty positive evidence fails closed', () => {
  const { trial, rows } = labelled(6);
  trial.recordResult(result(rows[0].id, 'unknown', { modelKind: 'purchase' }));
  trial.recordResult(result(rows[1].id, 'purchase', { modelKind: 'unknown' }));
  trial.recordResult(result(rows[2].id, 'purchase', { subjectIndices: [] }));
  trial.recordResult(result(rows[3].id, 'unknown', { guardAction: 'indices_recovered' }));
  trial.recordResult(result(rows[4].id, 'purchase', { guardAction: 'downgraded' }));
  trial.recordResult(result(rows[5].id, 'purchase', { guardAction: 'invented_action' }));
  trial.finish(); trial.reveal();
  assert.equal(trial.score().run.formatFailures, 6);
  assert.equal(trial.score().run.explicitAbstentions, 0);
});

test('export distinguishes fictional fixtures from Gmail snapshots and pins version strings', () => {
  for (const source of ['gmail-snapshot', 'synthetic-fixture']) {
    const { trial, rows } = labelled(1, ['unknown'], { source });
    trial.recordResult(result(rows[0].id, 'unknown')); trial.finish(); trial.reveal();
    const provenance = trial.exportReport().provenance;
    assert.equal(provenance.source, source);
    assert.equal(provenance.configId, 'v9-compact');
    assert.equal(provenance.runtimeVersion, '0.2.89');
    assert.equal(provenance.guardVersion, 'guard-2.0');
    assert.equal(provenance.modelId, 'Qwen3.5-2B-q4f16_1-MLC');
    assert.match(provenance.promptSha256, /^[0-9a-f]{64}$/);
  }
  assert.throws(() => fixture(1, { source: 'private-mailbox@secret.example' }), /OPTIONS/);
});

test('baseline integrity compares all canonical rows and evidence independently of row order', () => {
  const { trial, baselineRows } = fixture(2);
  assert.equal(trial.score().baselineIntegrity.checked, false);
  assert.equal(trial.assertBaseline([...baselineRows].reverse()).unchanged, true);
  const changed = structuredClone(baselineRows);
  changed[0].kind = 'purchase'; changed[1].evidence.subject = 'changed evidence';
  assert.throws(() => trial.assertBaseline(changed), /BASELINE_CHANGED/);
  assert.equal(trial.score().baselineIntegrity.changedRows, 2);
  const checked = trial.checkBaseline([...baselineRows.slice(1), { id: 'extra', kind: 'unknown' }]);
  assert.equal(checked.missingRows, 1); assert.equal(checked.addedRows, 1);
});

test('a later invalid baseline read never reuses a stale successful integrity check', () => {
  const { trial, baselineRows } = fixture(2);
  trial.assertBaseline(baselineRows);
  assert.equal(trial.score().baselineIntegrity.unchanged, true);
  assert.throws(() => trial.checkBaseline(null), /BASELINE_REQUIRED/);
  assert.deepEqual(trial.score().baselineIntegrity, {
    checked: false, unchanged: null, changedRows: 0, missingRows: 0, addedRows: 0
  });
  trial.assertBaseline(baselineRows);
  trial.invalidateBaselineCheck(); // Reader threw before checkBaseline was called.
  assert.equal(trial.score().baselineIntegrity.checked, false);
  assert.equal(trial.score().baselineIntegrity.unchanged, null);
});

test('export allowlist excludes identifiers, subjects, metadata, model text, errors and malicious extra fields', () => {
  const { trial, rows, baselineRows } = labelled(2, ['purchase', 'unknown']);
  for (const row of rows) trial.recordResult(result(row.id, 'purchase', {
    rawResponse: 'SECRET_MODEL_RESPONSE', domain: 'SECRET_DOMAIN', error: 'SECRET_ERROR',
    modelEvidence: 'SECRET_MODEL_EVIDENCE', guardReason: 'SECRET_GUARD_REASON'
  }), { latencyMs: 99, rawResponse: 'SECRET_DIAGNOSTIC', token: 'SECRET_TOKEN' });
  trial.finish('completed', { modelLoadMs: 100, userAgent: 'SECRET_USER_AGENT' });
  trial.assertBaseline(baselineRows); trial.reveal();
  const report = trial.exportReport(), text = JSON.stringify(report);
  for (const forbidden of ['SECRET_', 'private-', 'private subject', 'Private Sender', 'Your parcel',
    'verified baseline', 'private-gmail-id', 'private-token', 'domain', 'subjects', 'senderName', 'rawResponse', 'userAgent']) {
    assert.equal(text.includes(forbidden), false, forbidden);
  }
  assert.equal(report.rows.length, 2);
  assert.deepEqual(Object.keys(report.rows[0]), ['id', 'baselineKind', 'referenceLabel', 'correctedLabelAfterReveal',
    'postRevealEditCount', 'outputStatus', 'modelKind', 'finalKind', 'guardAction', 'latencyMs']);
  report.rows[0].referenceLabel = 'newsletter'; report.summary.final.suggestionPrecision = 1;
  assert.equal(trial.exportReport().rows[0].referenceLabel, 'purchase');
  assert.equal(trial.exportReport().summary.final.suggestionPrecision, 0.5);
});
