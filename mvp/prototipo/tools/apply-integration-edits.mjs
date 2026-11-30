#!/usr/bin/env node
/**
 * Applies four small, anchor-checked edits to files that already exist in your
 * repository (and that other work may also touch), preserving each file's line endings:
 *
 *   1. app.js        real-scan reliability gate for the local AI layer
 *   2. i18n.js       English text for the gate's message
 *   3. index.html    cache-busting version of local-llm.js (8.0 -> 9.0)
 *   4. prototipo.yml CI no longer checks a file that does not exist; checks the new modules
 *
 * Safe to run twice (each edit is skipped if already present). If an anchor is
 * not found the script changes NOTHING in that file and tells you.
 *
 *   node mvp/prototipo/tools/apply-integration-edits.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROTOTIPO = path.resolve(HERE, '..');
const ROOT = path.resolve(PROTOTIPO, '../..');

function edit(file, label, transform) {
  const original = fs.readFileSync(file, 'utf8');
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const text = original.replace(/\r\n/g, '\n');
  const result = transform(text);
  if (result === 'already') return console.log(`skip  ${label}: already applied`);
  if (result === null) return console.log(`FAIL  ${label}: anchor not found, file left untouched`);
  fs.writeFileSync(file, result.replace(/\n/g, eol));
  console.log(`done  ${label}`);
}

// 1. Real-scan reliability gate ------------------------------------------------
edit(path.join(PROTOTIPO, 'app.js'), 'app.js reliability gate', (text) => {
  if (text.includes('veto-local-ai-experimental-v1')) return 'already';
  const anchor = `  const modelo = window.VetoLocalModel;
  if (!modelo) {
    registo.aviso('ia', tt('IA local indisponível; a análise continua sem esta camada'));
    return 0;
  }
`;
  if (text.split(anchor).length !== 2) return null;
  const gate = `
  // Reliability gate: the local AI layer stays OFF in real scans until a frozen
  // configuration has passed independent validation (see ai-eval/README.md).
  // Developers can opt in on purpose with, in the browser console:
  //   localStorage.setItem('veto-local-ai-experimental-v1', '1')
  let experimental = false;
  try { experimental = localStorage.getItem('veto-local-ai-experimental-v1') === '1'; } catch (erro) { /* sem armazenamento */ }
  if (!modelo.reliability?.validatedForRealScans && !experimental) {
    registo.aviso('ia', tt('IA local desligada: ainda não passou a validação independente; a análise continua com o catálogo e as regras'));
    return 0;
  }
`;
  return text.replace(anchor, anchor + gate);
});

// 2. English text -----------------------------------------------------------------
edit(path.join(PROTOTIPO, 'i18n.js'), 'i18n.js gate message', (text) => {
  if (text.includes('IA local desligada: ainda não passou')) return 'already';
  const anchor = `  "IA local indisponível; a análise continua sem esta camada": "Local AI is unavailable; the scan will continue without this layer",\n`;
  if (text.split(anchor).length !== 2) return null;
  return text.replace(anchor, anchor + `  "IA local desligada: ainda não passou a validação independente; a análise continua com o catálogo e as regras": "Local AI is off: it has not passed independent validation yet; the scan continues with the catalogue and rules",\n`);
});

// 3. index.html version --------------------------------------------------------------
edit(path.join(PROTOTIPO, 'index.html'), 'index.html local-llm.js version', (text) => {
  if (text.includes('src="local-llm.js?v=9.0"')) return 'already';
  const anchor = 'src="local-llm.js?v=8.0"';
  if (text.split(anchor).length !== 2) return null;
  return text.replace(anchor, 'src="local-llm.js?v=9.0"');
});

// 4. CI -------------------------------------------------------------------------------------
edit(path.join(ROOT, '.github/workflows/prototipo.yml'), 'CI workflow', (text) => {
  if (text.includes('local-llm-guard.mjs')) return 'already';
  const anchor = `          node --check mvp/prototipo/local-classifier-worker.js
          node --check mvp/prototipo/local-llm-core.mjs
`;
  if (text.split(anchor).length !== 2) return null;
  return text.replace(anchor, `          node --check mvp/prototipo/local-llm-worker.js
          node --check mvp/prototipo/local-llm-core.mjs
          node --check mvp/prototipo/local-llm-guard.mjs
          node --check mvp/prototipo/local-llm-config.mjs
          node --check mvp/prototipo/local-llm-pipeline.mjs
          node --check mvp/prototipo/local-llm-eval.mjs
      - name: Sealed datasets unchanged
        run: node mvp/prototipo/tools/ai-seal.mjs --verify
`);
});
