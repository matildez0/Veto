import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEV_V2 } from '../ai-eval/dev-v2.mjs';
import { canonicalJson, sha256Hex } from '../local-llm-hash.mjs';

const CLI = fileURLToPath(new URL('../tools/ai-eval.mjs', import.meta.url));
const EVIDENCE = { likely_account: 'account_access_or_profile', purchase: 'order_or_shipment', newsletter: 'editorial_or_marketing', unknown: 'insufficient_or_ambiguous' };

/** SYNTHETIC mock model (NOT Qwen): an oracle that errs on every Nth case. Only for exercising the tooling. */
function mockRun(flipEvery, salt = 0) {
  return DEV_V2.map((c, i) => {
    const wrong = flipEvery && (i + salt) % flipEvery === 0;
    const kind = wrong ? (c.expected === 'unknown' ? 'purchase' : 'unknown') : c.expected;
    const indices = kind === 'unknown' ? [] : [0];
    return { id: c.id, rawResponse: JSON.stringify({ evidence: EVIDENCE[kind], subject_indices: indices }), latencyMs: 100 + i, status: 'ok' };
  });
}
async function runFile(dir, name, runs) {
  const file = path.join(dir, name);
  writeFileSync(file, JSON.stringify({
    schema: 'veto-ai-run/1', datasetId: 'dev-v2', datasetSha256: await sha256Hex(canonicalJson(DEV_V2)),
    configId: 'mock', guardVersion: 'guard-2.0', model: { id: 'MOCK', runtime: 'none' }, repeats: 1, runs
  }));
  return file;
}

test('CLI: baseline-only mode prints the keyword baseline and sealed-holdout warning', () => {
  const out = execFileSync('node', [CLI, '--dataset', 'holdout-v2'], { encoding: 'utf8' });
  assert.match(out, /SEALED HOLDOUT/);
  assert.match(out, /KEYWORD-ONLY BASELINE/);
});

test('CLI: replays a run, separates model / keyword / final views, reports reproducibility', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'veto-ai-'));
  const file = await runFile(dir, 'run.json', [mockRun(9, 0), mockRun(9, 1)]);
  const jsonOut = path.join(dir, 'report.json');
  const out = execFileSync('node', [CLI, '--dataset', 'dev-v2', '--run', file, '--json', jsonOut], { encoding: 'utf8' });
  assert.match(out, /MODEL ONLY/);
  assert.match(out, /FINAL = MODEL \+ GUARD/);
  assert.match(out, /reproducibility over 2 runs/);
  assert.match(out, /repeats metadata \(1\) differs from recorded runs \(2\)/);
  assert.match(out, /ALL REPETITIONS/);
  assert.match(out, /run 2:/);
  assert.match(out, /Synthetic data cannot validate/);
  const report = JSON.parse(readFileSync(jsonOut, 'utf8'));
  assert.equal(report.runs[0].repetitions.length, 2);
  assert.deepEqual(report.runs[0].repetitions[0].scored, report.runs[0].first);
  assert.equal(report.runs[0].first.model.total, DEV_V2.length);
  assert.ok(report.runs[0].first.model.accuracy < 1 && report.runs[0].first.model.accuracy > 0.8);
  // The guard can only make the oracle's positive errors safer here.
  assert.ok(report.runs[0].first.final.unknownFalsePositiveRate <= report.runs[0].first.model.unknownFalsePositiveRate);
});

test('CLI: detects a dataset mismatch and refuses non-run files', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'veto-ai-'));
  const file = path.join(dir, 'bad.json');
  writeFileSync(file, JSON.stringify({ schema: 'something-else', runs: [] }));
  assert.throws(() => execFileSync('node', [CLI, '--dataset', 'dev-v2', '--run', file], { encoding: 'utf8', stdio: 'pipe' }));
  const ok = await runFile(dir, 'ok.json', [mockRun(0)]);
  const out = execFileSync('node', [CLI, '--dataset', 'holdout-v2', '--run', ok], { encoding: 'utf8' });
  assert.match(out, /recorded on dataset "dev-v2"/);
});

test('seal tool verifies, and refuses to re-initialise or to change the sealed holdout', () => {
  const SEAL = fileURLToPath(new URL('../tools/ai-seal.mjs', import.meta.url));
  assert.match(execFileSync('node', [SEAL, '--verify'], { encoding: 'utf8' }), /holdout-v2\s+sealed-holdout/);
  assert.throws(() => execFileSync('node', [SEAL, '--init'], { stdio: 'pipe' }), /refusing to overwrite/);
});
