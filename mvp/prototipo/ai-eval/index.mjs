/** Registry of every evaluation dataset and its role. Roles decide what may be done with it. */
import { DEV_V3 } from './dev-v3.mjs';
import { DEV_V2 } from './dev-v2.mjs';
import { HOLDOUT_V2 } from './holdout-v2.mjs';
import { LOCAL_AI_BENCHMARK } from '../local-llm-benchmark-data.mjs';
import { LOCAL_AI_HOLDOUT } from '../local-llm-holdout-data.mjs';

export const DATASETS = Object.freeze({
  'dev-v2': {
    id: 'dev-v2', role: 'development', tuningAllowed: true, cases: DEV_V2,
    note: 'Realistic, layer-2-filtered, metadata independent of label. Tune here.'
  },
  'dev-v3': {
    id: 'dev-v3', role: 'development', tuningAllowed: true, cases: DEV_V3,
    note: 'Semantic paraphrases, mixed evidence and precision traps. Tune here; not independent validation.'
  },
  'holdout-v2': {
    id: 'holdout-v2', role: 'sealed-holdout', tuningAllowed: false, cases: HOLDOUT_V2,
    note: 'Sealed. Run once per frozen configuration. Never tune on it.'
  },
  'legacy-dev-32': {
    id: 'legacy-dev-32', role: 'development-legacy', tuningAllowed: true, cases: LOCAL_AI_BENCHMARK,
    note: 'Original 32 cases. Near-paraphrases appear in the legacy prompt. Newsletter metadata confounded with label.'
  },
  'legacy-48': {
    id: 'legacy-48', role: 'regression-legacy', tuningAllowed: true, cases: LOCAL_AI_HOLDOUT,
    note: 'Formerly called a holdout. Used to tune the old guard: regression only. 13/48 would be resolved by layer 2 in real scans.'
  }
});
