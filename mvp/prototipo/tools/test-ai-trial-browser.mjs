#!/usr/bin/env node
/**
 * Optional real-browser UI checks using fictional data and a mocked model.
 * The controller, trial core, classifier pipeline and evidence guard are real.
 * No Gmail, GPU, model download or external page request is permitted.
 *
 * From mvp/prototipo:
 *   npm ci --ignore-scripts
 *   npx playwright install chromium --only-shell
 *   npm run test:browser
 *
 * Optional: VETO_BROWSER_EXECUTABLE selects an already installed Chromium.
 * VETO_BROWSER_SCREENSHOT saves a fictional-result screenshot for local QA.
 * VETO_PLAYWRIGHT_MODULE selects a preinstalled Playwright module path.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { resolve, dirname, join, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const referenceByDomain = {
  'cedar.example': 'likely_account', 'aurora.example': 'likely_account',
  'birch.example': 'purchase', 'lima.example': 'purchase',
  'morrow.example': 'newsletter', 'caderno.example': 'newsletter',
  'field.example': 'unknown', 'arquivo.example': 'unknown'
};

// Function syntax is checked with this file. It is serialized into the single
// mocked runtime module; every other browser module is served from the repo.
function installModelMock(runClassification, getConfig, createReviewSuggestion) {
  const qa = window.__qa = {
    mode: 'normal', inputs: [], configId: null, calls: 0, disposed: 0,
    waiting: null, late: null, lateDelivered: false
  };
  const answers = {
    'cedar.example': 'account_access_or_profile', 'aurora.example': 'account_access_or_profile',
    'birch.example': 'order_or_shipment', 'lima.example': 'payment_or_receipt',
    'morrow.example': 'editorial_or_marketing', 'caderno.example': 'editorial_or_marketing',
    'field.example': 'insufficient_or_ambiguous', 'arquivo.example': 'insufficient_or_ambiguous'
  };
  function waitForAbort(signal, stage) {
    qa.waiting = stage;
    return new Promise((resolve, reject) => {
      const cancel = () => reject(signal.reason || new DOMException('Cancelled', 'AbortError'));
      if (signal.aborted) cancel(); else signal.addEventListener('abort', cancel, { once: true });
    });
  }
  window.VetoLocalModel = {
    info: { modelName: 'Fictional browser-test model' },
    async checkSupport({ signal } = {}) {
      if (qa.mode === 'hold-support') return waitForAbort(signal, 'support');
      return { supported: true };
    },
    async classify(companies, onProgress, options) {
      qa.calls++; qa.inputs = structuredClone(companies); qa.configId = options.configId;
      if (qa.mode === 'setup-error') { const e = new Error('Fixture'); e.name = 'RuntimeSetupError'; throw e; }
      onProgress({ phase: 'ready', loadMs: 1 });
      if (qa.mode === 'hold-inference') return waitForAbort(options.signal, 'inference');
      if (qa.mode === 'late-result') {
        qa.waiting = 'late';
        return new Promise((resolve) => {
          qa.late = () => {
            // Deliberately ignore cancellation to exercise stale-result defence.
            options.onRecord({ id: companies[0].id, kind: 'unknown', modelKind: 'unknown',
              evidence: 'insufficient_or_ambiguous', subjectIndices: [], modelOutputStatus: 'model_abstained' }, { latencyMs: 1 });
            onProgress({ phase: 'classify', current: 1, total: companies.length });
            qa.lateDelivered = true; resolve([]);
          };
        });
      }
      const engine = { chat: { completions: { async create(request) {
        if (qa.mode === 'engine-error') throw new Error('Fictional engine failure');
        const last = request.messages.at(-1).content;
        const domain = Object.keys(answers).find((key) => last.includes(key));
        if (!domain) throw new Error('Unexpected fictional input');
        const evidence = answers[domain];
        const content = qa.mode === 'malformed' ? 'deliberately invalid JSON' : JSON.stringify({
          evidence, subject_indices: evidence === 'insufficient_or_ambiguous' ? [] : [0, 1]
        });
        return { choices: [{ message: { content } }] };
      } } } };
      const result = await runClassification(engine, companies, {
        ...options, config: getConfig(options.configId), onProgress, includeDiagnostics: false
      });
      return result.results;
    },
    createReviewSuggestion,
    async dispose() { qa.disposed++; }
  };
}
const mockModule = `
import { runClassification } from './local-llm-pipeline.mjs';
import { getConfig } from './local-llm-config.mjs';
import { createReviewSuggestion } from './local-llm-core.mjs';
(${installModelMock.toString()})(runClassification, getConfig, createReviewSuggestion);
export const VetoLocalModel = window.VetoLocalModel;
`;

async function asset(url) {
  const path = resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!path.startsWith(root + sep)) return { status: 403, body: '' };
  if (url.pathname === '/local-llm.js') return { status: 200, body: mockModule, contentType: 'text/javascript' };
  if (url.pathname === '/favicon.ico') return { status: 204, body: '' };
  try { return { status: 200, body: await readFile(path), contentType: MIME[extname(path)] || 'application/octet-stream' }; }
  catch { return { status: 404, body: '' }; }
}

let browser, server, workspace;
try {
  const { chromium } = await import(process.env.VETO_PLAYWRIGHT_MODULE || 'playwright');
  workspace = await mkdtemp(join(tmpdir(), 'veto-trial-browser-'));
  server = createServer(async (req, res) => {
    try {
      const result = await asset(new URL(req.url, 'http://127.0.0.1'));
      res.writeHead(result.status, { 'Content-Type': result.contentType || 'text/plain', 'Cache-Control': 'no-store' });
      res.end(result.body);
    } catch { res.writeHead(500); res.end(); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true,
    ...(process.env.VETO_BROWSER_EXECUTABLE ? { executablePath: process.env.VETO_BROWSER_EXECUTABLE } : {}) });
  let passed = 0;

  async function check(name, run) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, serviceWorkers: 'block' });
    const blocked = [], errors = [];
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      // Serve the same local files under a fictional host solely to test the
      // deployed-host gate. No request is sent to that host or to any service.
      if (url.origin === 'https://veto-trial.invalid') return route.fulfill(await asset(url));
      blocked.push(url.origin); return route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await page.goto(`${origin}/ai-scan-trial.html`);
      await page.waitForFunction(() => !!window.VetoAITrial && !!window.VetoLocalModel);
      await run(page);
      assert.deepEqual(blocked, [], 'no external network request is permitted');
      assert.deepEqual(errors, [], 'no unhandled page error is permitted');
      passed++; console.log(`PASS ${name}`);
    } finally { await context.close(); }
  }
  async function fixture(page) {
    await page.locator('[data-trial="arm"]').click();
    await page.locator('#load-fixture').click();
    await page.locator('dialog[open] [data-reference]').first().waitFor();
    assert.equal(await page.locator('[data-reference]').count(), 8);
    assert.equal(await page.locator('.result').count(), 0);
    assert.equal(await page.locator('[data-trial="export"]').count(), 0);
  }
  async function labels(page) {
    const cards = page.locator('[data-case-id]');
    for (let i = 0; i < await cards.count(); i++) {
      const card = cards.nth(i), text = await card.textContent();
      const domain = Object.keys(referenceByDomain).find((key) => text.includes(key));
      assert.ok(domain, 'every fictional card has a known test reference');
      await card.locator('select').selectOption(referenceByDomain[domain]);
    }
    await page.locator('[data-trial="consent"]').check();
  }
  async function report(page) {
    const event = page.waitForEvent('download');
    await page.locator('[data-trial="export"]').click();
    const download = await event;
    const path = join(workspace, 'report.json'); await download.saveAs(path);
    const text = await readFile(path, 'utf8');
    const result = JSON.parse(text);
    assert.equal(result.schema, 'veto-gmail-ai-trial/1');
    assert.doesNotMatch(text, /"(?:senderName|subjects|domain|rawResponse|gmailId|accessToken)"\s*:|\.example|PRIVATE_/i);
    assert.ok(result.rows.every((row) => /^case-\d{4}$/.test(row.id)));
    assert.equal(result.summary.baselineIntegrity.unchanged, true);
    return result;
  }

  await check('blind labels, real guard/pipeline, export privacy and post-reveal corrections', async (page) => {
    await fixture(page);
    assert.equal(await page.locator('[data-trial="run"]').isDisabled(), true);
    assert.equal(await page.evaluate(() => window.__qa.calls), 0);
    await labels(page); await page.locator('[data-trial="run"]').click();
    await page.locator('[data-trial="export"]').waitFor();
    assert.equal(await page.locator('.result').count(), 8);
    assert.equal(await page.evaluate(() => window.__qa.configId), 'v9-compact');
    const first = await report(page);
    assert.equal(first.summary.run.complete, true); assert.equal(first.summary.run.validOutputs, 8);
    assert.equal(first.summary.model.correctAddedSuggestions, 6);
    assert.equal(first.summary.final.incorrectAddedSuggestions, 0);
    const initial = first.rows[0].referenceLabel;
    await page.locator('[data-reference]').first().selectOption(initial === 'unknown' ? 'purchase' : 'unknown');
    const corrected = await report(page);
    assert.equal(corrected.rows[0].referenceLabel, initial);
    assert.equal(corrected.summary.review.postRevealEditedRows, 1);
    assert.deepEqual(corrected.summary.final, first.summary.final);
    assert.deepEqual(await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) })), { local: [], session: [] });
    if (process.env.VETO_BROWSER_SCREENSHOT) await page.screenshot({ path: process.env.VETO_BROWSER_SCREENSHOT, fullPage: true });
  });

  for (const mode of ['hold-support', 'hold-inference']) await check(`cancel during ${mode} preserves baseline`, async (page) => {
    await fixture(page); await labels(page); await page.evaluate((value) => { window.__qa.mode = value; }, mode);
    await page.locator('[data-trial="run"]').click();
    await page.waitForFunction(() => !!window.__qa.waiting);
    await page.locator('[data-trial="cancel"]').click(); await page.locator('[data-trial="export"]').waitFor();
    const result = await report(page);
    assert.equal(result.summary.run.outcome, 'cancelled'); assert.equal(result.summary.run.complete, false);
    assert.equal(result.summary.run.validOutputs, 0); assert.equal(result.summary.run.pendingRows, 8);
    assert.equal(result.summary.final.suggestionPrecision, null);
  });

  await check('engine failures remain failures and retain partial records', async (page) => {
    await fixture(page); await labels(page); await page.evaluate(() => { window.__qa.mode = 'engine-error'; });
    await page.locator('[data-trial="run"]').click(); await page.locator('[data-trial="export"]').waitFor();
    const result = await report(page);
    assert.equal(result.summary.run.outcome, 'failed'); assert.equal(result.summary.run.engineFailures, 3);
    assert.equal(result.summary.run.pendingRows, 5); assert.equal(result.summary.run.explicitAbstentions, 0);
  });

  await check('malformed output is never a successful abstention', async (page) => {
    await fixture(page); await labels(page); await page.evaluate(() => { window.__qa.mode = 'malformed'; });
    await page.locator('[data-trial="run"]').click(); await page.locator('[data-trial="export"]').waitFor();
    const result = await report(page);
    assert.equal(result.summary.run.formatFailures, 8); assert.equal(result.summary.run.validOutputs, 0);
    assert.equal(result.summary.run.explicitAbstentions, 0); assert.equal(result.summary.final.suggestionPrecision, null);
  });

  await check('clearing invalidates late callbacks and permits a fresh blind trial', async (page) => {
    await fixture(page); await labels(page); await page.evaluate(() => { window.__qa.mode = 'late-result'; });
    await page.locator('[data-trial="run"]').click(); await page.waitForFunction(() => window.__qa.waiting === 'late');
    await page.locator('[data-trial="clear"]').click();
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await page.evaluate(() => { window.__qa.late(); window.__qa.mode = 'normal'; });
    await page.waitForFunction(() => window.__qa.lateDelivered);
    await fixture(page);
    assert.equal(await page.locator('.result').count(), 0);
    assert.equal(await page.locator('[data-reference]').first().inputValue(), '');
  });

  await check('unconfirmed and stale Gmail revocation cannot unlock inference', async (page) => {
    await fixture(page); await labels(page);
    await page.evaluate(() => window.VetoAITrial.releaseGmail(false, 'synthetic-fixture'));
    assert.equal(await page.locator('[data-trial="run"]').isDisabled(), true);
    await page.evaluate(() => window.VetoAITrial.releaseGmail(true, 'another-scan'));
    assert.equal(await page.locator('[data-trial="run"]').isDisabled(), true);
    await page.evaluate(() => window.VetoAITrial.releaseGmail(true, 'synthetic-fixture'));
    assert.equal(await page.locator('[data-trial="run"]').isEnabled(), true);
    assert.equal(await page.evaluate(() => window.__qa.calls), 0);
  });

  await check('deployed-host gate keeps trial controls unavailable', async (page) => {
    await page.goto('https://veto-trial.invalid/ai-scan-trial.html');
    await page.waitForFunction(() => !!window.VetoLocalModel);
    assert.equal(await page.evaluate(() => typeof window.VetoAITrial), 'undefined');
    assert.equal(await page.locator('#ai-trial-controls').isHidden(), true);
    assert.equal(await page.locator('[data-trial="arm"]').count(), 0);
  });
  console.log(`Browser checks: ${passed} passed. Fictional fixtures and a mocked model; this does not measure model accuracy.`);
} catch (error) {
  console.error(error?.stack || error);
  console.error('Browser checks did not pass. Install the pinned optional dependencies and Chromium, then rerun. No result should be treated as a successful browser check.');
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  if (workspace) await rm(workspace, { recursive: true, force: true });
}
