import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createScanTrial } from '../local-ai-trial.mjs';
import { auditTrialReport, formatTrialAudit } from '../local-ai-trial-report.mjs';

const EVIDENCE = { purchase: 'order_or_shipment', newsletter: 'editorial_or_marketing',
  likely_account: 'account_access_or_profile', unknown: 'insufficient_or_ambiguous' };
function exported({ partial = false, excluded = false, source = 'gmail-snapshot' } = {}) {
  const baselineRows = Array.from({ length: 5 }, (_, i) => ({ id: `secret-${i}`, kind: 'unknown', evidence: { subject: 'Secret original' } }));
  const candidates = baselineRows.map((row) => ({ id: row.id, domain: 'secret.example', senderName: 'Secret Person', subjects: ['Secret subject'] }));
  const trial = createScanTrial({ baselineRows, candidates, source });
  const references = ['purchase', 'newsletter', 'unknown', 'purchase', excluded ? 'indeterminate' : 'unknown'];
  const rows = trial.reviewRows();
  rows.forEach((row, i) => trial.setLabel(row.id, references[i]));
  trial.start();
  for (const [i, row] of rows.entries()) {
    if (partial && i >= 3) break;
    if (i === 4) {
      trial.recordResult({ id: row.id, modelOutputStatus: 'engine_error' }, { latencyMs: 200 });
      continue;
    }
    const kind = i === 3 ? 'unknown' : 'purchase';
    trial.recordResult({ id: row.id, kind, modelKind: kind, evidence: EVIDENCE[kind],
      subjectIndices: kind === 'unknown' ? [] : [0], modelOutputStatus: kind === 'unknown' ? 'model_abstained' : 'model_classified',
      guardAction: 'none' }, { latencyMs: 100 });
  }
  trial.finish(partial ? 'cancelled' : 'completed', { modelLoadMs: 100, inferenceMs: 600, totalMs: 700 });
  trial.assertBaseline(baselineRows); trial.reveal();
  return trial.exportReport();
}
const clone = (value) => structuredClone(value);

test('independent audit reproduces hand-checked paired totals rather than treating all mistakes as equal', () => {
  const audit = auditTrialReport(exported());
  const m = audit.final;
  assert.equal(m.correctAddedSuggestions, 1);
  assert.equal(m.incorrectAddedSuggestions, 2);
  assert.equal(m.missedPositiveRelationships, 2);
  assert.equal(m.suggestionPrecision, 1 / 3);
  assert.equal(m.unknownFalsePositiveRate, 1 / 2);
  assert.equal(m.baselineCorrect, 2);
  assert.equal(m.simulatedCorrect, 2);
  assert.equal(m.improved, 1); assert.equal(m.harmed, 1); assert.equal(m.neitherCorrect, 2);
  assert.equal(audit.checks.completedRun, true); assert.equal(audit.checks.noInferenceFailures, false);
  assert.equal(audit.checks.baselineReportedUnchanged, true);
  assert.equal(JSON.stringify(audit).includes('secret'), false);
});

test('changed summary totals, denominators, counts or confidence intervals are rejected', () => {
  const changes = [
    (x) => { x.summary.final.correctAddedSuggestions = 5; },
    (x) => { x.summary.model.suggestionPrecision = 1; },
    (x) => { x.summary.final.unknownFalsePositiveRate = 0; },
    (x) => { x.summary.final.suggestionPrecisionCi.low = 0.99; },
    (x) => { x.summary.run.engineFailures = 0; },
    (x) => { x.summary.review.labelledRows = 10; },
    (x) => { x.summary.population.selectedRows = 4; }
  ];
  for (const change of changes) {
    const file = exported(); change(file);
    assert.throws(() => auditTrialReport(file), /MISMATCH/);
  }
});

test('provenance and schema are pinned; fixture source remains visible', () => {
  assert.equal(auditTrialReport(exported({ source: 'synthetic-fixture' })).checks.gmailSnapshot, false);
  for (const key of ['configId', 'promptSha256', 'modelId', 'runtimeVersion', 'guardVersion']) {
    const file = exported(); file.provenance[key] = 'unverified';
    assert.throws(() => auditTrialReport(file), /PROVENANCE/);
  }
  const bad = exported(); bad.schema = 'veto-ai-run/1';
  assert.throws(() => auditTrialReport(bad), /SCHEMA/);
  assert.throws(() => auditTrialReport([exported(), exported()]), /OBJECT/);
});

test('strict allowlists reject mail text or unexpected data at every report level', () => {
  for (const target of [
    (x) => x, (x) => x.provenance, (x) => x.rows[0], (x) => x.summary,
    (x) => x.summary.population, (x) => x.summary.run, (x) => x.summary.run.counts,
    (x) => x.summary.review, (x) => x.summary.timing, (x) => x.summary.baselineIntegrity,
    (x) => x.summary.final, (x) => x.summary.model.suggestionPrecisionCi
  ]) {
    const file = exported(); target(file).rawSubject = 'PRIVATE EMAIL CONTENT';
    assert.throws(() => auditTrialReport(file), /FIELDS/);
  }
  const file = exported(); file.rows[0].id = 'name@secret.example';
  assert.throws(() => auditTrialReport(file), /CASE_ID/);
});

test('duplicate IDs, inconsistent outcomes and failure rows claiming predictions are rejected', () => {
  const duplicate = exported(); duplicate.rows[1].id = duplicate.rows[0].id;
  assert.throws(() => auditTrialReport(duplicate), /CASE_ID/);
  const bad = exported(); bad.rows[4].finalKind = 'purchase';
  assert.throws(() => auditTrialReport(bad), /FAILED_ROW_HAS_PREDICTION/);
  const unknown = exported(); unknown.rows[0].outputStatus = 'model_abstained';
  assert.throws(() => auditTrialReport(unknown), /INCONSISTENT_OUTPUT/);
  const pending = exported({ partial: true }); pending.summary.run.outcome = 'completed';
  assert.throws(() => auditTrialReport(pending), /COMPLETED_WITH_MISSING/);
});

test('partial trials keep the full selected cohort and identify missing results', () => {
  const audit = auditTrialReport(exported({ partial: true }));
  assert.equal(audit.run.complete, false); assert.equal(audit.run.pendingRows, 2);
  assert.equal(audit.final.evaluatedRows, 5); assert.equal(audit.final.coverage, 3 / 5);
  assert.equal(audit.final.validOutputs, 3);
  assert.match(formatTrialAudit(audit), /pending 2/);
});

test('indeterminate references and corrections cannot silently change the original denominator', () => {
  const file = exported({ excluded: true });
  const audit = auditTrialReport(file);
  assert.equal(audit.final.evaluatedRows, 4); assert.equal(audit.final.excludedRows, 1);
  assert.equal(audit.final.unknownReferenceRows, 1); assert.equal(audit.checks.noExcludedCases, false);
  file.rows[0].correctedLabelAfterReveal = 'unknown'; file.rows[0].postRevealEditCount = 1;
  file.summary.review.postRevealEditCount = 1; file.summary.review.postRevealEditedRows = 1;
  assert.equal(auditTrialReport(file).final.correctAddedSuggestions, 1);
});

test('zero suggestions print N/A precision, including load failures; no acceptance claim is made', () => {
  const trial = createScanTrial({ baselineRows: [{ id: 'one', kind: 'unknown' }],
    candidates: [{ id: 'one', subjects: ['Example'] }] });
  trial.setLabel(trial.reviewRows()[0].id, 'unknown'); trial.start(); trial.finish('failed'); trial.reveal();
  const audit = auditTrialReport(trial.exportReport());
  assert.equal(audit.final.suggestionPrecision, null);
  assert.equal(audit.checks.baselineReportedUnchanged, false);
  assert.match(formatTrialAudit(audit), /Suggestion precision: N\/A \(0\/0/);
  assert.match(formatTrialAudit(audit), /not a production acceptance gate/);
});

test('integrity and timing are type checked; reordered valid rows remain auditable', () => {
  const file = exported(); file.rows.reverse();
  assert.equal(auditTrialReport(file).final.correctAddedSuggestions, 1);
  const bad = clone(file); bad.summary.baselineIntegrity.checked = false;
  assert.throws(() => auditTrialReport(bad), /BASELINE_CHECK/);
  const timing = clone(file); timing.summary.timing.totalMs = 'secret';
  assert.throws(() => auditTrialReport(timing), /TIMING/);
});

test('CLI validates before writing, rejects multiple inputs, and never overwrites an existing report', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'veto-trial-report-'));
  try {
    const input = path.join(folder, 'input.json'), output = path.join(folder, 'analysis.json');
    const cli = fileURLToPath(new URL('../tools/ai-trial-report.mjs', import.meta.url));
    fs.writeFileSync(input, JSON.stringify(exported()));
    let run = spawnSync(process.execPath, [cli, input, output], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /1 correct additions; 2 incorrect additions/);
    assert.equal(JSON.parse(fs.readFileSync(output)).schema, 'veto-gmail-ai-trial-analysis/1');
    run = spawnSync(process.execPath, [cli, input, output], { encoding: 'utf8' });
    assert.equal(run.status, 2); assert.match(run.stderr, /OUTPUT_EXISTS/);
    const invalid = exported(); invalid.summary.final.correctAddedSuggestions = 500;
    fs.writeFileSync(input, JSON.stringify(invalid));
    const absent = path.join(folder, 'must-not-write.json');
    run = spawnSync(process.execPath, [cli, input, absent], { encoding: 'utf8' });
    assert.equal(run.status, 2); assert.equal(fs.existsSync(absent), false);
    fs.writeFileSync(input, 'PRIVATE INVALID JSON');
    run = spawnSync(process.execPath, [cli, input], { encoding: 'utf8' });
    assert.equal(run.status, 2); assert.equal(run.stderr.includes('PRIVATE'), false);
    run = spawnSync(process.execPath, [cli, input, output, absent], { encoding: 'utf8' });
    assert.equal(run.status, 2); assert.match(run.stderr, /Usage:/);
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
});
