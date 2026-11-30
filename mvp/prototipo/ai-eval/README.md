# AI evaluation datasets and protocol

| Dataset | Role | Cases | May tune on it? |
|---|---|---|---|
| `dev-v2` | development | 72 (18 per label, 36 PT / 36 EN) | yes |
| `holdout-v2` | **sealed holdout** | 96 (24 per label, 48 PT / 48 EN) | **never** |
| `legacy-dev-32` | legacy development | 32 | yes (leaks into the legacy prompt) |
| `legacy-48` | legacy regression | 48 | regression only (was used to tune the old guard) |

`manifest.json` records each dataset's SHA-256. `node mvp/prototipo/tools/ai-seal.mjs --verify` and a unit test fail if a sealed dataset changes.

## Staged protocol

1. **Automated tests** — `node --test mvp/prototipo/tests/*.test.mjs` (no GPU).
2. **Model functional test** — `ai-test.html` (fictional metadata; checks the model runs and emits valid JSON).
3. **Development benchmark** — `ai-eval.html`, dataset `dev-v2` (and `legacy-dev-32`), configuration `(todas as configurações)`, 1-3 repeats. Download each JSON.
4. **Evidence-guard regression** — the unit tests above, plus `legacy-48`.
5. **Analyse offline** — `node mvp/prototipo/tools/ai-eval.mjs --dataset dev-v2 --run <file.json>`. Compare configurations and the guard policies (`--policy abstain|relabel`) on the **same recorded outputs**. Decide using `dev-v2` only.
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
