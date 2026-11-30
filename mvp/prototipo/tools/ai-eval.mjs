#!/usr/bin/env node
/**
 * Offline evaluation of the local AI layer. No browser, GPU or network needed.
 *
 *   node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v2
 *       model-free keyword baseline only
 *   node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v2 --run my-run.json
 *       replay a run exported by ai-eval.html through the CURRENT parser and guard
 *   ... --policy relabel     evaluate the alternative guard policy on the same raw outputs
 *   ... --run a.json --run b.json   compare several configurations side by side
 *   ... --json report.json   also write the full machine-readable report
 */
import fs from 'node:fs';
import { DATASETS } from '../ai-eval/index.mjs';
import { canonicalJson, sha256Hex } from '../local-llm-hash.mjs';
import { scoreKeywordBaseline, scoreRun, replayRun, reproducibility, acceptanceGate } from '../local-llm-eval.mjs';
import { GUARD_VERSION } from '../local-llm-guard.mjs';

function arg(name, many = false) {
  const values = [];
  for (let i = 2; i < process.argv.length; i += 1) if (process.argv[i] === `--${name}` && process.argv[i + 1]) values.push(process.argv[i + 1]);
  return many ? values : values[0];
}
const pct = (v) => (v === null || v === undefined ? '  n/a ' : `${(v * 100).toFixed(1).padStart(5)}%`);
const ci = (c) => (c ? `[${(c.low * 100).toFixed(0)}-${(c.high * 100).toFixed(0)}]` : '');

function printView(title, m) {
  console.log(`\n  ${title}`);
  console.log(`    accuracy ${pct(m.accuracy)} ${ci(m.accuracyCi)}   macro-F1 ${pct(m.macroF1)}   suggestion precision ${pct(m.suggestionPrecision)} ${ci(m.suggestionPrecisionCi)}`);
  console.log(`    coverage ${pct(m.coverage)}   positive recall ${pct(m.positiveRecall)}   unknown false-positive ${pct(m.unknownFalsePositiveRate)} (${m.unknownFalsePositives}/${m.expectedUnknown})   invalid ${pct(m.invalidOutputRate)} (${m.invalidOutputs})`);
}
function printDetail(m) {
  console.log('    per class        support  precision  recall    F1');
  for (const [label, c] of Object.entries(m.perClass)) console.log(`      ${label.padEnd(15)} ${String(c.support).padStart(4)}   ${pct(c.precision)}  ${pct(c.recall)} ${pct(c.f1)}  recall CI ${ci(c.recallCi)}`);
  console.log('    by language      ' + Object.entries(m.byLanguage).map(([k, v]) => `${k}: ${pct(v.accuracy)} (n=${v.n})`).join('   '));
  console.log('    by difficulty    ' + Object.entries(m.byDifficulty).map(([k, v]) => `${k}: ${pct(v.accuracy)} (n=${v.n})`).join('   '));
}

const datasetId = arg('dataset') || 'dev-v2';
const dataset = DATASETS[datasetId];
if (!dataset) { console.error(`Unknown dataset "${datasetId}". Choose: ${Object.keys(DATASETS).join(', ')}`); process.exit(2); }
const cases = dataset.cases;
const datasetHash = await sha256Hex(canonicalJson(cases));
const policy = arg('policy') === 'relabel' ? 'relabel' : 'abstain';
const guardOptions = { mismatchPolicy: policy };

console.log(`Dataset ${datasetId}  role=${dataset.role}  cases=${cases.length}  sha256=${datasetHash.slice(0, 12)}  guard=${GUARD_VERSION}  policy=${policy}`);
if (!dataset.tuningAllowed) console.log('*** SEALED HOLDOUT: do NOT use these results to change prompts, cues, policies or thresholds. ***');
else console.log('(development data: results here are NOT independent validation)');

const report = { dataset: datasetId, datasetSha256: datasetHash, guardVersion: GUARD_VERSION, policy, keywordBaseline: scoreKeywordBaseline(cases), runs: [] };
printView('KEYWORD-ONLY BASELINE (no model; the guard vocabulary as a classifier)', report.keywordBaseline);
printDetail(report.keywordBaseline);

for (const file of arg('run', true)) {
  const run = JSON.parse(fs.readFileSync(file, 'utf8'));
  console.log(`\n================ ${file}`);
  if (run.schema !== 'veto-ai-run/1') { console.error('Not a veto-ai-run/1 file.'); process.exit(2); }
  console.log(`config=${run.configId}  model=${run.model?.id}  runtime=${run.model?.runtime}  guard at run time=${run.guardVersion}  repeats=${run.runs.length}`);
  if (run.datasetId !== datasetId) console.log(`!! run was recorded on dataset "${run.datasetId}", evaluating against "${datasetId}"`);
  if (run.datasetSha256 && run.datasetSha256 !== datasetHash) console.log('!! dataset content differs from the one used for this run; results may be meaningless.');

  if (run.repeats !== undefined && run.repeats !== run.runs.length) console.log(`!! repeats metadata (${run.repeats}) differs from recorded runs (${run.runs.length}); using recorded runs.`);
  const replayed = run.runs.map((entries) => replayRun(cases, entries, guardOptions));
  const repetitions = replayed.map((entries) => {
    const scored = scoreRun(cases, entries);
    return { scored, gate: acceptanceGate(scored.final) };
  });
  const first = repetitions[0].scored;
  printView('MODEL ONLY (raw decision, before guard) — run 1', first.model);
  printView('KEYWORD-ONLY (same cases)', first.guardOnly);
  printView('FINAL = MODEL + GUARD (what Veto would show) — run 1', first.final);
  printDetail(first.final);
  console.log(`\n  guard accounting: label changes ${first.guard.labelChanges} (${first.guard.downgrades} downgrades, ${first.guard.relabels} relabels), citation repairs ${first.guard.indexRecoveries}`);
  console.log(`                    guard helped ${first.guard.helped}, hurt ${first.guard.hurt}, no effect on correctness ${first.guard.neutral}`);
  const p = first.modelAddsValue;
  console.log(`  model vs keywords (final vs keyword-only): only model+guard right ${p.onlyFirstCorrect}, only keywords right ${p.onlySecondCorrect}, both ${p.bothCorrect}, neither ${p.neitherCorrect}`);
  if (p.onlyFirstCorrect <= p.onlySecondCorrect) console.log('  => The model does NOT beat the keyword baseline on this data.');
  const latency = run.runs.flat().map((e) => e.latencyMs).filter(Number.isFinite).sort((a, b) => a - b);
  if (latency.length) console.log(`  latency per sender: median ${latency[Math.floor(latency.length / 2)]} ms, max ${latency.at(-1)} ms`);
  if (replayed.length > 1) {
    const rep = reproducibility(cases, run.runs, guardOptions);
    console.log(`  reproducibility over ${rep.runs} runs: identical raw text ${pct(rep.identicalRawRate)}, identical final label ${pct(rep.identicalFinalRate)}${rep.unstable.length ? `, unstable ids: ${rep.unstable.map((u) => u.id).join(', ')}` : ''}`);
  }
  if (repetitions.length > 1) {
    console.log('  ALL REPETITIONS (model accuracy | final accuracy | precision | coverage | unknown FP | invalid | gate)');
    repetitions.forEach(({ scored, gate }, i) => {
      const m = scored.final;
      console.log(`    run ${i + 1}: ${pct(scored.model.accuracy)} | ${pct(m.accuracy)} | ${pct(m.suggestionPrecision)} | ${pct(m.coverage)} | ${pct(m.unknownFalsePositiveRate)} | ${pct(m.invalidOutputRate)} | ${gate.pass ? 'PASS' : 'NOT MET'}`);
    });
  }
  const gate = repetitions[0].gate;
  console.log(`  acceptance gate (engineering targets, run 1): ${gate.pass ? 'PASS' : 'NOT MET'}  ` + gate.checks.map((c) => `${c.name}${c.ok ? '✓' : '✗'}`).join(' '));
  for (const caveat of gate.caveats) console.log(`    note: ${caveat}`);
  report.runs.push({ file, configId: run.configId, first, gate, repetitions });
}

const out = arg('json');
if (out) { fs.writeFileSync(out, JSON.stringify(report, null, 2)); console.log(`\nreport written to ${out}`); }
