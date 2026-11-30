> **Patch 08:** For the current V9 candidate and controlled Gmail comparison, follow [LOCAL_AI_GMAIL_TRIAL.md](LOCAL_AI_GMAIL_TRIAL.md). Older benchmark figures and experimental workflows below are historical; they are not a production approval.

# Local AI classification (desktop-browser MVP)

> **Audit notice (2026-11-30).** Figures such as 47/48 and 36/48 in this document describe the legacy 32- and 48-case sets. Those figures do **not** measure the language model: the evidence guard's keyword vocabulary alone scores 48/48 on the 48-case set with no model, and that set was used to tune the guard. Read `LOCAL_AI_AUDIT.md` and `ai-eval/README.md` for the current methodology, datasets and the real-scan gate. Until a frozen configuration passes independent validation, the local AI is disabled in real scans unless a developer opts in.


## Purpose

Veto's optional third detection layer uses a small generative language model running locally in the desktop browser. It provides unconfirmed relationship suggestions for companies that remain `unknown` after the company catalogue and deterministic rules.

The only supported relationship states remain:

- `likely_account`
- `purchase`
- `newsletter`
- `unknown`

No fifth category has been introduced. `unknown` means the evidence does not establish one of the three positive relationship types.

## Model and runtime

- Model: `Qwen3.5-2B-q4f16_1-MLC`
- Runtime: WebLLM `0.2.89`
- Execution: browser WebGPU in a dedicated Web Worker
- Generation: JSON-schema-constrained flat output (`evidence`, `subject_indices`), temperature 0. **Correction (audit):** `enable_thinking: false` is sent at the top level of the request and WebLLM 0.2.89 ignores it (it only reads `extra_body.enable_thinking`), so thinking was *not* disabled in earlier runs. The production default `baseline-v8` still reproduces that request exactly; fixed variants are separate configurations. See `LOCAL_AI_AUDIT.md`.
- Model size: approximately 1.08 GB of model files
- Estimated VRAM: approximately 2.2 GB according to the WebLLM built-in model catalogue
- Licence: Qwen3.5 model Apache-2.0; verify the exact bundled MLC build before redistribution

The model is downloaded on first use and cached by the browser. The previous Qwen2.5 and Transformers.js classifier caches are not reused.

## Data minimisation and privacy

The model receives the following locally-read metadata for each unresolved sender:

- Sender display name (sanitised and length-limited)
- Aggregated sender domain (never the full email address)
- Total mailbox message count for the aggregated sender and recent message count
- Approximate activity span in days
- Up to eight distinct, sanitised subject lines

It does **not** receive email bodies, attachments, full sender addresses, Gmail message IDs, recipient addresses or unsubscribe URLs. The data is passed to the model inside the browser and is not sent to a hosted AI inference API. Public model/runtime files are downloaded from their distribution hosts; those hosts receive ordinary network metadata such as IP address and requested file paths.

This sanitisation masks common email addresses, IBAN-like values, card-like numbers, nine-digit identifiers and numeric codes. It is a conservative minimisation step, not a general-purpose personal-data detector.

## Classification and safety

Each request classifies exactly one sender. The model returns one flat JSON object containing only a predefined `evidence` code and `subject_indices`. The application associates the response with the sender locally; the model is never asked to reproduce an opaque ID. This avoids an unnecessary correlation field that can be confused with the evidence label. Thinking mode is explicitly disabled to reduce latency and avoid unneeded reasoning output for this short classification task. Veto deterministically maps the evidence code to one of the four existing relationship states. Positive suggestions must cite at least one valid subject-line index. For `unknown`, valid subject indices may appear in the raw response as lines the model considered; the application discards them because they do not support a positive relationship. Malformed outputs, unexpected fields, invalid evidence codes and invalid subject references are rejected. After parsing, a conservative local evidence-consistency guard checks the model-cited subjects for direct account, purchase or newsletter cues. If the proposed category is unsupported, the guard changes it only when one alternative category has a unique direct cue; otherwise it downgrades the suggestion to `unknown`. Guard adjustments are reported separately from the model's raw decision.

Sender names/domains and message counts are context only; the model is instructed not to infer a relationship from a domain, brand or message frequency alone. The model cannot classify sectors, invent company identities, generate privacy contacts, email addresses, URLs or request recipients.

The model's output remains an unconfirmed suggestion. It never mutates the canonical relationship label or evidence produced by the catalogue/rules. GDPR request generation, privacy contacts, newsletter unsubscribe and Gmail sending do not use AI output as an authority.

## Functional smoke test

Start the local server from the repository root, then open:

`http://127.0.0.1:8765/mvp/prototipo/ai-test.html`

The page uses fictional examples, does not connect to Gmail, and tests model loading, constrained JSON output and local classification.

## Development benchmark

Open:

`http://127.0.0.1:8765/mvp/prototipo/ai-benchmark.html`

It runs 32 fictional cases (eight for each existing label) in Portuguese and English. The examples include fabricated sender names/domains, message counts, activity spans and subjects. It does not connect to Gmail and must never contain real email data.

Metrics include accuracy, macro F1, valid-output rate, actionable coverage, actionable precision and the false-promotion rate for `unknown`. A high accuracy result on this small synthetic set is not proof of real-world accuracy. Use a separate, human-labelled, consented and appropriately anonymised hold-out dataset before considering production activation.

## Development checks

From the repository root:

```bash
node --test mvp/prototipo/tests/*.test.mjs
node --check mvp/prototipo/local-llm.js
node --check mvp/prototipo/local-llm-worker.js
node --check mvp/prototipo/local-llm-core.mjs
node --check mvp/prototipo/app.js
```

These checks validate local helper logic and JavaScript syntax. They do not execute WebGPU inference or establish predictive accuracy; those require the browser smoke test and labelled evaluation data.

## Known limitations

- Subject lines and sender metadata may still be insufficient to infer the user's actual relationship with a company. The model must abstain in that case.
- Self-reported model confidence is intentionally not requested or trusted.
- Prompt examples and benchmark examples must remain separate to avoid leakage.
- The current 32-case benchmark is a development set, not a statistically representative sample.
- Browser, GPU and available VRAM vary. The optional AI layer must fail safely; the catalogue and deterministic rules must continue working without it.


## Diagnostic mode for synthetic tests

The functional smoke-test and benchmark pages use `VetoLocalModel.classifyWithDiagnostics()` with fictional examples only. This returns the exact raw JSON text generated by the model plus a status distinguishing `model_classified`, `model_abstained`, `parse_failed`, and `not_attempted`. The ordinary scanner continues to call `classify()` and does not expose raw generations in the UI. Do not call diagnostic mode with real mailbox data or share raw responses from real messages.

The benchmark's valid-output rate excludes JSON/schema validation failures. A deliberate, schema-valid `unknown` is counted as a valid model abstention; a malformed response that Veto safely converts to an unknown fallback is counted as a parse failure, not a valid model answer. It also reports local evidence-guard adjustments so a corrected or downgraded suggestion is not misrepresented as the model's original output.

## Separate synthetic hold-out validation

Open:

`http://127.0.0.1:8765/mvp/prototipo/ai-holdout.html`

This separate page runs 48 newly authored fictional examples, 12 per existing relationship label and balanced between Portuguese and English. Its identifiers, domains and exact subject strings do not overlap the 32-case development benchmark. The hold-out page does not tune thresholds or prompts; it only reports the frozen Qwen3.5 + evidence-guard configuration. Do not adjust the model, prompt, evidence rules or acceptance thresholds based on this set and continue calling it an independent hold-out. Once used for tuning, it becomes development data and a new hold-out is needed.

This is still a synthetic engineering check. Before release decisions, evaluate against a separate human-labelled set of consented and appropriately anonymised email metadata/subjects, with a pre-agreed labelling guide and adjudication for disagreements.


### Local result correlation IDs

The classifier preserves an optional caller-provided local `id` so benchmark and holdout results can be matched to their source examples. When the production scanner does not provide an ID, the classifier falls back to the input array index. This correlation ID is used only inside the browser and is not included in the LLM prompt.


### Evidence-guard behaviour after the first hold-out review

The 48-example synthetic hold-out has now been reviewed and is no longer an untouched independent validation set. It may be used as development data for the next evidence-guard iteration. The guard checks all supplied subject lines for direct relationship evidence (not only the exact indexes initially cited by the model), rebuilds supporting subject indexes from matching lines, and uses narrower contextual cues for account, purchase/refund, and editorial/newsletter evidence. Generic appointment/treatment sessions are not account evidence. A new independently authored hold-out is required after these changes.


### Evidence-guard iteration after the 48-case review

The former 48-case hold-out produced 36/48 correct (75.0%), 96.2% precision among positive suggestions, 8.3% false promotions among the unknown examples, and 25 local evidence-guard adjustments. Analysis showed two guard limitations: it inspected only model-cited subjects, and its cue vocabulary missed legitimate account verification/password/profile access, refunds/returns, and editorial/newsletter signals. It also treated the generic word "session" as account evidence, which could misclassify treatment sessions.

The next development iteration checks all supplied subjects, rebuilds supporting subject indexes from matching lines, expands contextual account/purchase/newsletter cues, and no longer treats a generic treatment/appointment session as account evidence. Because the 48-case set has now informed these changes, `ai-holdout.html` is relabelled as a development/regression page. A new, untouched hold-out and later a human-labelled real-email dataset are required for independent validation.
