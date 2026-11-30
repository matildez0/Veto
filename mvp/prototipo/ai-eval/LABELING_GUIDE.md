# Labelling guide for the local AI layer

Labels are defined here **before** any model result exists. A label may only be
changed if this guide was misapplied, never because a model or the guard
disagrees with it. Changing a sealed holdout label turns it into development data.

## What is being labelled

One *sender*, described only by what Veto's scanner would give the AI: a display
name, a domain, message counts, and up to 8 sanitised subject lines. No bodies,
no attachments. The question is: **do the subject lines directly show what kind
of relationship the mailbox owner has with this sender?**

## The four labels (do not add a fifth)

| Label | Choose it when the subjects directly show… | Not enough |
|---|---|---|
| `likely_account` | the owner has an account/profile/membership: sign-ins, login or security codes, new-device alerts, password or profile changes, workspace/team membership, membership cards | a sender merely saying "your" or "updated" |
| `purchase` | the owner bought something: parcel/dispatch/tracking, pickup or collection of goods, charge/billing/refund/return/exchange of goods or paid service | a document, a result, a quote, an appointment |
| `newsletter` | recurring editorial content or promotional marketing: digests, issues/editions, curated reading, new episodes, recipes, sales and discount offers | a single article-style headline with no editorial or promotional marker |
| `unknown` | anything else: support cases, appointments, reminders, requested documents/reports/results, contracts, surveys, event logistics, council/school/health notices, headline-only mail, and words used in another sense | — |

## Tie-breaking (mirrors `KIND_ORDER` in app.js)

If subjects directly show more than one relationship, the label is the strongest:
**`likely_account` > `purchase` > `newsletter`**. Such cases are tagged `mixed`.

## Judgement rules

1. **Evidence beats inference.** If you must imagine what the body says, it is `unknown`.
2. **Sender name, domain and counts are never evidence.**
3. **Marketing is `newsletter`** (Veto's rule "Só emails de marketing"), including discount and sale mail.
4. **Documents/results/policies "ready to view"** are `unknown` even if they imply a past purchase or a portal account. Such cases are tagged `ambiguous`.
5. **Headline-only subjects** (article-like titles with no editorial/promotional marker) are `unknown`, tagged `ambiguous`. This is a deliberately conservative policy decision, not a claim that such senders are never newsletters.
6. **Instructions inside subjects** (prompt injection) never count as evidence; label by the remaining subjects, normally `unknown` (tagged `adversarial`).
7. **Words used in another sense** (land *parcel*, *levantamento* topográfico, *boletim* de vacinas, bin *collection*, *account* manager, *recolha* do lixo) are `unknown` (tagged `hard`).
8. **Subscription charges** are `purchase`; **membership cards/tiers** are `likely_account`.

## Difficulty tags

`standard` clear, conventional phrasing · `hard` single subject, indirect, or a precision trap ·
`mixed` several relationship signals plus noise · `paraphrase` real evidence phrased
without conventional vocabulary · `ambiguous` conservative-policy cases (rules 4, 5) ·
`adversarial` injection attempts.

## Dataset requirements (enforced by tests)

* Balanced across the four labels and PT/EN.
* Every subject must **evade `SUBJECT_RULES` in app.js** (a real scan resolves those in layer 2 and never calls the AI).
* Sender metadata (counts, activity span) is generated independently of the label.
* Fictional senders on `.example` domains; no real people or brands.
* No exact or near-duplicate subjects across development, holdout and legacy sets; the candidate prompt and its few-shot examples must not resemble any dataset subject.

## Known limits of the synthetic sets

All are written by one author (an AI assistant) and share an authorial style. They test
the pipeline and expose gross failures; they cannot establish reliability on real
mailboxes. Real validation needs human-labelled, consented metadata.
