# Patch 08 — controlled Gmail comparison

## Purpose and status

This is a candidate for a controlled local trial, not a production accuracy release. It targets the supplied `Veto(2).zip` working tree, including changes through Patch 07. The ZIP records Git HEAD `ada63c7` (`More Tests and evaluations`) and additional working-tree changes; the patch is relative to those actual uploaded files, not a fresh `main` checkout.

The candidate is **Qwen3.5 2B / WebLLM 0.2.89 / V9 compact / guard-2.0 with the abstain policy**. The V9 prompt, examples, generation parameters, parser, evidence cues and four product categories are unchanged. The all-reject semantic verifier is not in this execution path. `validatedForRealScans` stays false.

The new trial answers: *Does AI provide useful additional suggestions for senders that this actual Gmail scan left unresolved, and what mistakes and time costs does it introduce?* It does not automatically replace canonical classifications or establish whole-mailbox accuracy.

### Evidence before this patch

Both supplied V9 exports were checked against their dataset/prompt hashes and replayed:

| Measure | dev-v2 (72) | dev-v3 (120) |
|---|---:|---:|
| Raw-model correct classifications | 61 | 89 |
| Model + guard correct classifications | 62 | 65 |
| Correct positive suggestions | 44 | 37 |
| Incorrect positive suggestions | 0 | 2 |
| Suggestion precision | 100% (44/44) | 94.9% (37/39) |
| Coverage | 61.1% | 32.5% |
| False positives on reference unknown | 0/18 | 2/30 |
| Invalid model outputs | 0 | 0 |

These are synthetic development sets. On dev-v3 the guard removed 26 correct positive predictions while correcting two errors. Its conservatism has a large recall cost. The offline “keyword-only” comparator uses the expanded guard vocabulary; it is **not the original Gmail scanner's rule layer**.

## What the patch changes

1. **Local runtime:** browser and worker load a pinned local WebLLM JavaScript bundle. A dependency-free installer checks the npm archive's SHA-512 integrity and the bundle/licence SHA-256 digests and sizes. There is no executable runtime-CDN fallback.
2. **Failure handling:** model initialization has a 15-minute deadline; each inference request has a 60-second deadline. Cancellation and worker failures terminate the worker and settle the UI. Completed results survive a later failed case. Ordinary parse/engine failures are not counted as valid abstentions.
3. **Same-scan comparison:** an explicitly armed trial bypasses inline AI, finishes and saves the real no-AI scan, and captures its unresolved sender metadata. AI cannot start until the Gmail revocation callback confirms that access ended.
4. **Blind reference labels:** the reviewer labels a bounded sample before inference. All initial labels lock at start. Corrections after reveal remain visible but do not rewrite the initial score.
5. **Session-only review:** subjects and sender identity stay in this page's memory. A new scan, account clearing/sign-out, page exit, or the clear-trial button discards the trial and cancels pending inference. Closing the review dialog alone preserves it.
6. **Content-free reports:** the default JSON has counts, enums, timings and per-trial IDs such as `case-0001`. It excludes domains, names, subjects, Gmail IDs, OAuth tokens, raw model output and exception text. The offline audit independently recomputes its arithmetic and rejects inconsistent reports.

The existing catalogue, scanner subject rules, sector assignment, privacy contacts, request sending, unsubscribe flow and mobile app are not changed. AI suggestions are shown inside the comparison panel; they are not automatically written into the canonical company list. This preserves a clean no-AI baseline for evaluation.

Self-hosting WebLLM addresses the AI layer's executable CDN dependency. It does **not** establish full isolation of the existing Veto page: Google, Supabase and UI dependencies retain their existing trust model. Public model weights/configuration/tokenizer/WASM are still downloaded through WebLLM and browser-cached. Sanitization reduces common identifiers but is not comprehensive personal-data removal; keep the review panel and screenshots private.

## 1. Apply the patch

Close existing Veto test tabs. Keep the current ZIP as your backup. In Windows Command Prompt:

```bat
cd /d C:\Users\Renato\Documents\GitHub\Veto
git branch --show-current
git status --short
git apply --check "%USERPROFILE%\Downloads\08-veto-gmail-ai-trial.patch"
git apply "%USERPROFILE%\Downloads\08-veto-gmail-ai-trial.patch"
```

Continue on `local-llm-scan`. Existing uncommitted changes from the previous patches are expected. Successful `--check` normally prints nothing. If it reports a failed hunk, stop and supply the error; do not force the patch or reset the repository. No commit, push or merge is required for this trial.

## 2. Verify code and install the pinned runtime

Use Node.js 22 or newer, matching the project's CI:

```bat
node --version
node --test mvp/prototipo/tests/*.test.mjs
node mvp/prototipo/tools/ai-seal.mjs --verify
node mvp/prototipo/tools/setup-local-ai-runtime.mjs
node mvp/prototipo/tools/setup-local-ai-runtime.mjs --check
```

All Node tests must pass. The seal check must confirm the existing datasets are unchanged. The runtime installer should finish with a verified/installed message; `--check` must confirm that the bundle and licence match their committed digests. This JavaScript runtime download is separate from the much larger model download.

Generated runtime assets live under `mvp/prototipo/vendor` and are Git-ignored. Every fresh checkout/deployment that needs local AI must run the setup command. The installer executes no package install scripts. Repeating it reuses matching files.

### Optional automated browser checks

The existing Node suite does not require npm dependencies. For the additional browser suite:

```bat
cd mvp\prototipo
npm ci --ignore-scripts
npx playwright install chromium --only-shell
npm run test:browser
cd ..\..
```

Expect eight `PASS` lines and `Browser checks: 8 passed`. These use fictional data and a mock model while exercising the real UI, pipeline and guard; they do not prove model accuracy. The harness denies external browser requests. In the patch preparation environment its syntax was verified, but a missing Chromium binary and a denied browser download prevented execution. Treat it as unverified until it passes on your computer.

## 3. Start the server

From the repository root:

```bat
py -m http.server 8765 --bind 127.0.0.1
```

If `py` is unavailable, use `python` instead. Keep that window open. Use one hostname consistently throughout testing; the following examples use `localhost`:

- Functional trial: `http://localhost:8765/mvp/prototipo/ai-scan-trial.html`
- Development benchmark: `http://localhost:8765/mvp/prototipo/ai-eval.html`
- Application settings: `http://localhost:8765/mvp/prototipo/index.html#definicoes`

Hard-refresh the pages with Ctrl+F5 after applying the patch. Do not clear all site data just to refresh scripts: that can remove your cached model and saved app state.

## 4. Run the fictional functional trial first

Open `ai-scan-trial.html`:

1. Click **Preparar próxima análise / Prepare next scan**.
2. Click **Carregar amostra fictícia**. The comparison dialog opens with eight unresolved cases and one already classified baseline case outside the AI cohort.
3. Read the label guide and assign a label to every displayed case. Do not use the model to generate the reference labels. There must be no AI answer visible yet.
4. Tick the local-inference consent box. **Guardar rótulos e executar IA / Save labels and run AI** should become enabled only after all labels are present.
5. Run the model. The same browser/origin may reuse cached public model files, but allow a fresh download if the cache cannot be reused.
6. Confirm the final report distinguishes raw model, guarded suggestions, failures and abstentions. It must say that baseline classifications/evidence are unchanged.
7. Save the report. Its source must be `synthetic-fixture`. Inspect it locally: no `.example` domain, subjects or sender names should appear.
8. Prepare another fictional trial and cancel during loading or inference. The dialog must finish with an incomplete/cancelled report; missing cases must not appear as successful `unknown` outputs. Clearing the trial must remove its rows and stop further updates.

This is a functional check, not an accuracy target. A model misclassification is something to record; a stuck UI, missing controls, unknown case IDs, unexpected data in the report, or a changed baseline is a stop condition before Gmail.

## 5. Rerun the frozen V9 development benchmarks

On `ai-eval.html`, choose **dev-v2**, **v9-compact**, **1 repetition** and execute. Save the JSON. Repeat with **dev-v3**, the same configuration, and one repetition. Do not select all configurations or use the semantic verifier for this trial.

Compare with the table above. This patch did not intentionally change predictions, but serving the runtime differently and using the actual browser/GPU still needs verification. If the results change materially, keep both exports and investigate before Gmail; do not silently accept new scores or tune against the test items.

Optional offline replay:

```bat
node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v2 --run "C:\path\to\new-dev-v2.json"
node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v3 --run "C:\path\to\new-dev-v3.json"
```

The sealed holdout remains separate. These checks are a regression gate for a local engineering trial, not permission to enable general production inference. Do not repeatedly run or tune on the holdout while changing the implementation.

## 6. Check local Gmail setup

Open the actual Veto app on the same origin. The active public `GOOGLE_CLIENT_ID` in this source is:

```text
788465290091-1499vipmp7l7fv0t9oguigev9mlptibq.apps.googleusercontent.com
```

The README previously named a different, commented-out client; this patch corrects that documentation without changing the app's client ID.

In the matching Google Cloud project, use a Web application OAuth client and authorize the local JavaScript origins. For the hostname used here, Google documents adding both:

```text
http://localhost
http://localhost:8765
```

Origins do not include `/mvp/prototipo/index.html`. Keep the account in the OAuth test-user list while the application is in testing. Existing Veto/Supabase sign-in is separate from the Gmail read permission. If the existing sign-in flow fails, resolve that configuration first; this patch does not change sign-in providers or request new Gmail scopes.

Official Google references:

- https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid
- https://developers.google.com/identity/oauth2/web/guides/use-token-model

To prevent old developer flags from enabling the legacy inline AI path on an ordinary scan, run these once in the app's developer console:

```js
localStorage.removeItem('veto-local-ai-experimental-v1');
localStorage.removeItem('veto-local-ai-config-v1');
localStorage.setItem('veto-local-ai-enabled-v1', '0');
```

These do not delete the model cache or scan results. The new comparison has its own explicit, session-only preparation button and consent. It needs no hidden localStorage override.

## 7. First Gmail trial: dedicated test account

Use a dedicated test Gmail account first to exercise the actual integration:

1. Sign in to Veto as usual. In **Definições / Settings**, find **Comparação local: IA vs. sem IA / Local comparison: AI vs. no AI**.
2. Keep the sample at **up to 20 cases**, then click **Preparar próxima análise / Prepare next scan**.
3. Go to the scan and use the normal **Ligar Gmail e começar / Connect Gmail and start** flow. Grant the existing read permission.
4. Wait for the ordinary scan to finish. Its results must appear and be saved before any model download or inference begins.
5. Confirm the scan log reports that Gmail access ended. If revocation cannot be confirmed, the comparison must remain blocked; preserve the ordinary result and resolve access before repeating.
6. Open **Comparação de IA disponível / AI comparison available**. It must describe this scan's counts. Only senders whose baseline label was `unknown` enter the cohort.
7. Label the displayed cases, consent, run AI and export the comparison report.

An account with zero eligible senders is a valid no-AI outcome, but cannot measure AI's incremental benefit. Do not alter real messages merely to force a desired metric. Use an account with enough varied mail or proceed to the intended mailbox after the mechanics pass.

## 8. Bounded trial on the intended mailbox

Repeat the same preparation and scan flow on the intended mailbox. Keep the first trial at 20 cases; expand to 40 or 80 only after the mechanics and reference-labeling process work.

Label every sampled case, including those that will later receive no AI suggestion. Reference labels are based on the displayed sanitized subjects. A clear service notice without account/purchase/newsletter evidence is `unknown`. Use **Cannot assess** only for genuinely unusable or uninterpretable evidence; excluded cases are reported explicitly and must not hide difficult negatives. This is a review status, not a fifth product category.

Sampling uses a seeded shuffle before labeling, independent of email arrival order or predictions. The export records the eligible, selected, unsampled and missing-input counts. The comparison uses the same captured subjects and account-specific grouped senders on both sides; do not compare two separately fetched Gmail scans as though they were identical populations.

If you later check message bodies yourself in Gmail, keep that as a separate richer investigation. Do not rewrite the initial blind labels to match the AI or share message bodies with this test. Post-reveal corrections stay distinct.

The trial is session-only. Save the content-free report before reloading or signing out. Real-mail subjects remain visible in the local review panel: do not send screenshots of them.

## 9. Audit and interpret the Gmail report

From the repository root:

```bat
node mvp/prototipo/tools/ai-trial-report.mjs "%USERPROFILE%\Downloads\veto-ai-trial-gmail-snapshot-2026-11-30.json"
```

Use the actual downloaded filename/date, including any browser suffix. Optionally add a new output filename to save the recomputed analysis:

```bat
node mvp/prototipo/tools/ai-trial-report.mjs "C:\path\to\trial.json" "trial-analysis-01.json"
```

The tool refuses to overwrite an existing analysis file. It checks structure, versions, IDs, denominators, statuses and arithmetic. Consistent JSON is not a cryptographic proof that a run occurred or that a human label is correct.

Assess these quantities together:

| Question | Report evidence |
|---|---|
| Did it add useful information? | Correct added suggestions and positive relationships still missed |
| Did it mislead the user? | Incorrect added suggestions, including wrong positive categories and false positives on `unknown` |
| How selective was it? | Coverage, precision with denominators/intervals, and excluded references |
| Was it reliable? | Completion, missing results, parse/validation failures, engine failures |
| Did it preserve the baseline? | Post-run integrity check must report unchanged classifications/evidence |
| Was it practical? | Model setup, inference, total added elapsed time, and elapsed human-review time |

The accept-all simulation compares labels only within the reviewed unresolved cohort. Canonical labels in the actual app are unchanged. A positive wrong-category suggestion can be misleading without reducing overall accuracy relative to baseline `unknown`, so a positive net gain alone is not sufficient.

Zero suggestions means precision is N/A, not 100%. A small sample with zero mistakes is encouraging but does not establish a future error rate of zero. Reports from repeated scans may contain the same senders; opaque IDs restart in each export, so do not sum them as independently validated examples.

The first decision is whether the guarded suggestions are useful enough for further controlled testing. General release still requires sufficient distinct, independently labeled real cases and the existing reliability criteria. A promising 20-case trial does not open the production gate.

## What to return for the next review

Send the two new synthetic V9 exports and the content-free Gmail trial JSON. State your browser, whether model files were cached, and any reproducible error/cancellation behavior. If you describe a false positive, use a manually anonymized paraphrase rather than a real sender or subject. Keep a private local note linking case IDs to your own review if you need to revisit them; the export deliberately cannot reconstruct that identity mapping.

## Disable or reverse only this patch

To stop testing, clear the trial, leave the next-scan preparation button off, and keep the old experimental flags removed. The ordinary scan continues with its original catalogue/rules. To remove Patch 08 after checking for later edits:

```bat
git apply --reverse --check "%USERPROFILE%\Downloads\08-veto-gmail-ai-trial.patch"
git apply --reverse "%USERPROFILE%\Downloads\08-veto-gmail-ai-trial.patch"
```

If the reverse check fails, stop and inspect the conflict rather than forcing it. Reversal does not remove previously cached public model files. Do not reset the branch or remove the earlier patches to undo this one.
