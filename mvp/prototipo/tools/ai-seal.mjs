#!/usr/bin/env node
/**
 * Dataset seal. Usage (from the repository root):
 *   node mvp/prototipo/tools/ai-seal.mjs --verify   (default) check hashes against the manifest
 *   node mvp/prototipo/tools/ai-seal.mjs --init     create the manifest (refuses to overwrite)
 *   node mvp/prototipo/tools/ai-seal.mjs --update-dev  refresh hashes of tuning-allowed datasets only; never the sealed holdout
 * The sealed holdout hash can never be changed in place. If it must change, write holdout-v3.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DATASETS } from '../ai-eval/index.mjs';
import { canonicalJson, sha256Hex } from '../local-llm-hash.mjs';
import { scoreKeywordBaseline } from '../local-llm-eval.mjs';
import { GUARD_VERSION } from '../local-llm-guard.mjs';
import { CLASSIFIER_CONFIGS, PROMPT_COMPACT_V9, PROMPT_LEGACY_V8 } from '../local-llm-config.mjs';

const MANIFEST = path.join(path.dirname(fileURLToPath(import.meta.url)), '../ai-eval/manifest.json');
const mode = process.argv.includes('--init') ? 'init' : process.argv.includes('--update-dev') ? 'update-dev' : 'verify';

const hashes = {};
for (const [id, dataset] of Object.entries(DATASETS)) hashes[id] = await sha256Hex(canonicalJson(dataset.cases));

if (mode === 'init') {
  if (fs.existsSync(MANIFEST)) { console.error('manifest.json already exists; refusing to overwrite a seal.'); process.exit(2); }
  const holdout = DATASETS['holdout-v2'].cases;
  const m = scoreKeywordBaseline(holdout);
  const manifest = {
    schema: 'veto-ai-eval-manifest/1',
    datasets: Object.fromEntries(Object.entries(DATASETS).map(([id, d]) => [id, { role: d.role, tuningAllowed: d.tuningAllowed, cases: d.cases.length, sha256: hashes[id] }])),
    freezeLog: [{
      event: 'holdout-v2 sealed',
      guardVersion: GUARD_VERSION,
      configs: Object.keys(CLASSIFIER_CONFIGS),
      promptSha256: { 'v8-legacy': await sha256Hex(PROMPT_LEGACY_V8), 'v9-compact': await sha256Hex(PROMPT_COMPACT_V9) },
      note: 'Guard, prompts and policies were frozen before holdout-v2 was written. The model-free keyword baseline was scored ONCE at seal time. No model was run.',
      keywordBaselineAtSeal: {
        accuracy: m.accuracy, suggestionPrecision: m.suggestionPrecision, unknownFalsePositiveRate: m.unknownFalsePositiveRate,
        coverage: m.coverage, positiveRecall: m.positiveRecall,
        byDifficulty: Object.fromEntries(Object.entries(m.byDifficulty).map(([k, v]) => [k, { n: v.n, accuracy: v.accuracy }]))
      }
    }]
  };
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log('manifest written');
  process.exit(0);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
if (mode === 'update-dev') {
  for (const [id, entry] of Object.entries(manifest.datasets)) {
    if (hashes[id] === entry.sha256) continue;
    if (!entry.tuningAllowed) { console.error(`REFUSED: ${id} is sealed and its content changed. Write a new holdout version instead.`); process.exit(3); }
    entry.sha256 = hashes[id]; entry.cases = DATASETS[id].cases.length;
    manifest.freezeLog.push({ event: `${id} development hash refreshed`, guardVersion: GUARD_VERSION });
    console.log(`updated ${id}`);
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  process.exit(0);
}
let bad = 0;
for (const [id, entry] of Object.entries(manifest.datasets)) {
  const ok = hashes[id] === entry.sha256;
  if (!ok) bad += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(14)} ${entry.role.padEnd(20)} ${entry.cases} cases ${hashes[id].slice(0, 12)}`);
}
if (bad) { console.error(`\n${bad} dataset(s) differ from the sealed manifest.`); process.exit(1); }
