# AI evaluation datasets and protocol

| Dataset | Role | Cases | May tune on it? |
|---|---|---|---|
| `dev-v2` | development | 72 (18 per label, 36 PT / 36 EN) | yes |
| `dev-v3` | development | 120 (30 per label, 60 PT / 60 EN) | yes |
| `holdout-v2` | **sealed holdout** | 96 (24 per label, 48 PT / 48 EN) | **never** |
| `legacy-dev-32` | legacy development | 32 | yes (leaks into the legacy prompt) |
| `legacy-48` | legacy regression | 48 | regression only (was used to tune the old guard) |

`manifest.json` records each dataset's SHA-256. `node mvp/prototipo/tools/ai-seal.mjs --verify` and a unit test fail if a sealed dataset changes.

## Staged protocol

1. **Automated tests** — `node --test mvp/prototipo/tests/*.test.mjs` (no GPU).
2. **Model functional test** — `ai-test.html` (fictional metadata; checks the model runs and emits valid JSON).
3. **Development benchmark** — `ai-eval.html`, dataset `dev-v2` (and `legacy-dev-32`), configuration `(todas as configurações)`, 1-3 repeats. Download each JSON.
4. **Evidence-guard regression** — the unit tests above, plus `legacy-48`.
5. **Analyse offline** — `node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v2 --run <file.json>`. Compare configurations and the guard policies (`--policy abstain|relabel`) on the **same recorded outputs**. Decide using development datasets only (`dev-v2` and `dev-v3`).
6. **Freeze** one configuration, one guard version and one policy. Write the decision down before step 7.
7. **Sealed holdout** — `ai-eval.html`, dataset `holdout-v2`, the frozen configuration, **once**. Analyse with `ai-eval.mjs`. Do not change anything in response; a change means writing `holdout-v3`.
8. **Real Gmail pipeline** — only if steps 3-7 succeed, and only through the explicit developer opt-in described in `LOCAL_AI_AUDIT.md`.

## Reading the report

Every report has three views on the same cases. The model is only useful if
**MODEL + GUARD clearly beats KEYWORD-ONLY**. The tool says so explicitly when it does not.
Intervals are Wilson 95%; with 24 cases per class they are wide, so do not over-read small gaps.

## The sealed holdout was scored once, without a model

At seal time the model-free keyword baseline scored 72.9% accuracy on `holdout-v2`
(97.9% suggestion precision, 4.2% unknown false positives, 65.3% positive recall;
97% on `standard`, 0% on `paraphrase`). That is the bar a model must beat. It is
recorded in `manifest.json`; no model has been run on this set.

## Follow-up: comparing repeated runs

Keep the original JSON for each configuration, rather than merging runs by
hand. The CLI accepts multiple `--run` arguments. It now shows each recorded
repetition's model and final accuracy, precision, coverage, unknown false
positives, invalid outputs and acceptance gate; the JSON report includes full
per-repetition scores. Compare consistency as well as accuracy. A mismatched
`repeats` field is reported; the actual `runs` array is authoritative for the
repeat count. Do not select a configuration based on a single best repetition.

The evaluation page requires exactly one configuration and one repetition for
the sealed holdout. This is a UI guardrail, not an enforcement mechanism
across sessions. Do not open the holdout while still tuning. The current dev
keyword baseline is already 100% (not independent); it cannot be exceeded on
that dataset. If this comparison cannot justify an independent evaluation,
stop and design fresh development cases before freezing a candidate. Do not
relax acceptance thresholds or tune against the sealed holdout to force a pass.

### dev-v3 semantic challenge

Run `v9-compact` on `dev-v3` before changing prompts or guards. The 120 fictional cases are balanced across labels and languages and include paraphrases, mixed signals and keyword traps. Compare model-only, keyword-only and guarded results, particularly on paraphrases. Guard 2.0 cannot accept a positive label without a matching deterministic cue; a correct model-only answer can therefore be downgraded. Do not treat synthetic cases as independent or real-world validation. Keep the existing holdout sealed.

### Patch 06: V10 semantic prompt experiment (development only)

`v10-semantic` changes only the system prompt relative to `v9-compact`.
It clarifies evidence by meaning in English and European Portuguese, separates
account access from access to documents or shipment tracking, distinguishes
commercial collections from public services, clarifies editorial series versus
headline-only subjects, and makes precedence explicit for mixed evidence.
The V9 few-shot turns, numbered input, schema, model, decoding parameters and
`guard-2.0` remain identical. The system prompt hash is pinned by a test;
previous configuration requests are pinned separately. The existing developer
config selector also recognizes V10, but do not use it with Gmail yet.

The recorded V9 dev-v3 reference (2026-11-30, 120 cases, one repetition):

| Metric | Keywords only | V9 model only | V9 + guard |
|---|---:|---:|---:|
| Accuracy | 63.3% | 74.2% | 54.2% |
| Suggestion precision | 89.7% | 92.6% | 94.9% |
| Unknown false-positive rate | 20.0% | 13.3% | 6.7% |
| Positive recall | 57.8% | 70.0% | 41.1% |
| Invalid output rate | 0% | 0% | 0% |

Run `v10-semantic` on `dev-v3` with two repetitions, then on `dev-v2` with
one repetition as a regression check. Keep exported JSONs separate and compare
with the existing V9 results on the SAME dataset. Evaluate raw accuracy,
Portuguese and newsletter recall, paraphrases, precision, unknown false
positives, invalid outputs, guard downgrades and repeatability. Do not select
based on one best repetition. Prefer a candidate only if semantic gains are
not purchased by unacceptable false positives or regressions. The final
production acceptance gate is unchanged; raw improvement alone is not enough.

Example offline comparison (replace filenames with your own paths):

```sh
node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v3 --run v9-dev-v3.json --run v10-dev-v3.json --json comparison-dev-v3.json
```

This is tuning on development data, not independent validation. No dataset,
manifest, holdout freeze log, guard policy, default config or acceptance target
is changed by patch 06. The simple prompt leakage check detects exact full
subject copies, not all semantic overlap. Do not run holdout-v2 or connect
Gmail until a candidate and guard are justified and the security risk is addressed.

### Patch 07: V9-only semantic verifier replay (development)

Open `ai-verify.html` on localhost and choose a saved **single-repetition**
`veto-ai-run/1` for `v9-compact` on `dev-v3` or `dev-v2`. The source run is
validated against the current dataset and prompt hashes, model, runtime, guard
and case IDs. The experiment replays the original V9 outputs instead of running
classification again. Only valid positive predictions with non-instruction-like
subjects are sent to the same local model for a second, narrower confirm/reject
inference, using just the cited sanitised subjects and proposed class. Unknown
cannot be promoted. Invalid verifier outputs are counted as invalid and never
produce a suggestion. The hybrid is the intersection of the old guard and the
semantic verifier; it cannot recover cases with no supporting keyword.

Download the new `veto-ai-verifier-run/1` JSON; it includes the original source
and raw verification outputs, timings and verifier version/hash. Replay with
`node mvp/prototipo/tools/ai-verify.mjs path/to/verifier.json` (optional second
argument: output path for the full metrics and paired case report). Compare
keywords, V9 raw, guard-2.0, semantic-only and hybrid AND on identical cases.
The same-model verifier is not independent evidence; synthetic results cannot
validate real scans. This page does not load Gmail or modify scanner behaviour.
V10 is excluded from this experiment; prior configuration history remains intact.
The existing external CDN dependency is not hardened by this patch.
