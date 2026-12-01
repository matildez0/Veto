# Veto: Security and Privacy

> Companion to [MVP_SCOPE.md](MVP_SCOPE.md) and [PRODUCT_STRATEGY.md](PRODUCT_STRATEGY.md). Status: draft waiting for review.
>
> This document describes where data goes, what permissions Veto asks for, how data on the phone is protected, what can go wrong, and what must be done before a public launch.

## 1. The privacy promise

Veto uses one sentence, and only this sentence, to describe how it handles email:

> **Emails downloaded by the app are analysed on the device. Veto does not receive or store emails or exposure maps on its servers.**

This wording is deliberate. Emails come from Google's servers to the phone, so it would be false to say they "never leave" anywhere. The network also carries technical traffic (IP address, connection metadata) to Google, to the catalogue host, and to the app stores. What Veto can honestly promise is that **its own infrastructure never receives the email content or the exposure results**. The paid plan also uses Supabase to store the account identity, subscription state, and the email addresses of linked Gmail accounts; it does not store the messages or analysis results.

Phrases the team must not use in the app, the website, the pitch, or the privacy policy:

- "We collect nothing" or "zero data".
- "Your emails never leave your phone."
- "We only have access to the emails we analyse." (The `gmail.readonly` scope technically allows reading all mail, even if Veto only asks for some.)
- "Guaranteed private" or "100% secure".

## 2. Data flow

```mermaid
flowchart LR
    G[(Google servers<br/>user's Gmail)] -->|OAuth, metadata of candidate messages| P
    C[(GitHub Pages<br/>signed catalogue)] -->|public file, no user data| P
    subgraph P[User's phone]
        A[Veto app] --> DB[(Encrypted local database)]
        A --> K[OS secure storage<br/>OAuth token, DB key]
    end
    A -->|mailto: draft or copied text| M[User's email app]
    M -->|user taps send| X[Company's privacy contact]
```

| Data | Where it comes from | Where it is stored | Who else can see it |
|---|---|---|---|
| Email metadata (sender, subject, date) | Gmail API | Processed in memory; only results are kept | Google (it already holds the mailbox) |
| Exposure results (companies, categories, evidence) | Produced on the phone | Encrypted local database | Nobody outside the phone |
| Request history, dates, notes | Entered by the user | Encrypted local database | Nobody outside the phone |
| Request text sent to a company | Prepared by Veto, sent by the user | User's email app and mailbox | The company receiving it, and the user's email provider |
| Reply status of a request (sender, date, `Auto-Submitted` header and the ~200-character snippet of messages in the request's own Gmail thread) | Gmail API, only for requests Veto sent | Processed in memory and discarded; only the reply date and category (reply, more information requested, receipt, bounce, suggested result) are kept with the request | Nobody outside the device |
| Unsubscribe link and one-click flag (`List-Unsubscribe`, `List-Unsubscribe-Post`), and the date and method of an unsubscribe | Gmail API, during the scan; the user's action | Local storage, with the company | The service named in the link, only when the user confirms an unsubscribe (see section 4) |
| OAuth token | Google | OS secure storage (Keychain, Keystore) | Nobody outside the phone |
| Company catalogue | GitHub Pages | Cached on the phone | Public |

## 3. External dependencies

"The catalogue is the only thing Veto hosts" is no longer true after adding paid plans. The product relies on:

- **Google OAuth and the Gmail API**, to authorise and read metadata.
- **The app distribution channel**: direct APK install and iOS development builds this semester; Google Play and the App Store later.
- **The user's email app**, which actually sends each request.
- **GitHub Pages**, which serves the catalogue.
- **Supabase**, for authentication, subscription metadata, and linked Gmail account addresses.
- **Stripe**, for recurring payments and subscription events.

Each of these can fail, change its rules, or see technical traffic. The app must keep working in demo mode, and keep showing the local history, if any of them is unavailable.

## 4. OAuth permissions

**Scope.** Veto requests only `gmail.readonly` for scanning. For cleanup, it opens a pre-filtered Gmail search and the user selects and moves messages to the Trash manually. Veto never requests permission to modify the mailbox and cannot delete messages itself.

**Testing mode.** During the semester, the Google project stays in Testing mode:
- Only accounts on the test user list can connect, and they see an "unverified app" warning.
- For projects like this one, **refresh tokens expire after about seven days**, so testers have to authorise again roughly once a week. This fits Veto's model of connecting for each scan.
- Testing mode does not remove the obligation to protect testers' data and to follow Google's API policies.

**Reply check.** With the same `gmail.readonly` access (at the end of a scan, or from "Check for replies" on the Requests page), Veto opens only the Gmail threads of requests it sent itself (it stores their thread IDs). From each message it reads `From`, the date, `Auto-Submitted` and the `snippet` (the ~200-character excerpt Gmail shows in the list). It never fetches the full body or attachments, and it does not search the rest of the mailbox.

The snippet is classified on the device, in memory, with keyword lists in five languages (identity or more information requested, receipt, data sent, erased, refused, no data held, marketing objection accepted) and discarded immediately; only the category is stored with the request, never the text. Rules:
- A reply that asks for more information keeps the request open and the deadline running.
- A receipt (by `Auto-Submitted`, by keywords, or any unclassified reply within 48 hours of sending) only adds a note; the deadline keeps running.
- Any other reply completes the request as "replied", with a suggested result when the snippet indicates one; the user confirms or corrects it, or reopens the request.
- If a request was completed by a detected reply and no result was confirmed, Veto asks once, after the 30-day deadline, whether the reply resolved it.
- A bounce from `mailer-daemon` flags the address. Requests sent from the user's own email app are not checked.

This is the only place where Veto reads any message text. It is a deliberate, narrow exception to "headers only", and it must stay on the device.

**Bulk unsubscribe (Veto+).** The user picks the companies and confirms once, after a preview that shows how each one will be unsubscribed. Only the `https:` and `mailto:` links from `List-Unsubscribe` are used (never `javascript:` or other schemes).
- **One click (RFC 8058).** Only when the message carried `List-Unsubscribe-Post: List-Unsubscribe=One-Click` and an `https:` link. The browser sends `List-Unsubscribe=One-Click` by `POST` to that URL with `mode: 'no-cors'`, `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`, with a 15-second timeout. The response is opaque, so Veto reports "request sent", not "confirmed". The receiving service (often the email service provider sending for the company) sees the user's IP address and the subscriber token in the URL, exactly as with a click on the link.
- **By email (`mailto:`).** Veto sends the unsubscribe email from the account that receives the marketing, with `gmail.send` requested for this action and revoked when it ends (the same flow as requests). Only the first valid address is used; the subject is a single line of at most 200 characters and the body at most 2,000 characters, both taken from the `mailto:` link (default "Unsubscribe").
- **`https:` without one click.** The browser only opens one tab per click, so the user opens each page from the results screen.
- Only the date and method of each unsubscribe are stored locally. Nothing goes through Veto's servers. Unsubscribing does not erase data: the screen says so and offers an erasure request to the same companies.

**Connection per scan.** "Temporary connection" is a behaviour Veto has to build, not something OAuth provides automatically. After a scan, the app can revoke or discard the token, and ask again at the next scan. The team decides in Phase 0 whether the token is revoked after every scan or kept until the user disconnects; either way, "Disconnect Gmail" and "Delete everything" must revoke it, and this must be checked in the user's Google account settings.

## 5. Local storage and threat model

Local analysis does not make local data automatically safe. The list of companies someone deals with, and their request history, can reveal a lot about them: health services, dating apps, debt collectors, political organisations. The phone is where this data lives, so the phone is where it has to be protected.

### What we protect

- The OAuth token.
- The exposure results and the evidence behind them.
- The request history, notes, and dates.
- The user's name and email address inside drafts.

### Threats and controls

| Threat | Control in the MVP |
|---|---|
| **Lost or stolen phone.** | Local database encrypted (for example SQLCipher, or the framework's encrypted storage), with the key held in Keychain or Keystore. Optional app lock with the phone's biometrics or PIN. |
| **Automatic cloud backups** copying the database to iCloud or Google Drive. | Veto's data files excluded from system backups (iOS backup exclusion attribute; Android backup rules / `allowBackup` disabled for these files). The history is therefore lost with the phone, which the user is told about. |
| **Screenshots and the app switcher** showing results to others. | Sensitive screens hidden in the app switcher on iOS and Android. On Android, screenshots of sensitive screens blocked (`FLAG_SECURE`); iOS does not allow blocking screenshots, so the switcher view is covered instead. |
| **Development logs and crash reports** containing senders, subjects, or tokens. | No email content, company names, or tokens written to logs in release builds. No third-party analytics. If a crash reporter is used, it is configured to exclude all user data, and its use is stated in the privacy policy. |
| **Tampered catalogue** redirecting requests to an attacker's address. | Catalogue served over HTTPS and signed by the team; the app verifies the signature before using it, and keeps the last valid version if verification fails. |
| **"Delete everything" or disconnection not working.** | Both are tested explicitly in Milestone B: local files removed, key destroyed, token revoked. |
| **Other apps on the phone.** | Data kept in the app's private storage; no shared folders, no clipboard use except when the user taps "Copy request". |

**Action:** open a GitHub issue "Threat model and local data protection" with this table as a checklist. Each row gets a test before Milestone B is signed off.

### Losing or replacing the phone

The exposure history and request history still exist only on the phone. The Veto backend does not hold a copy of that history. Supabase stores the account identity, subscription metadata, and linked Gmail account addresses so that a paid plan and its five-account limit survive reinstalling the app.

## 6. What can be said honestly

- Veto does not operate a server that receives or stores users' emails or exposure maps.
- Veto's Supabase backend stores account identity, subscription metadata, and linked Gmail account addresses for paid plans.
- The analysis of downloaded emails happens on the device.
- Data on the device is encrypted and excluded from system backups.
- Google, the catalogue host, and the app stores receive the technical traffic that any app generates. Veto does not log or correlate it.
- The request templates are legally reviewed and cite the correct GDPR articles.
- The user can wipe everything and revoke Gmail access in one action.

The app's privacy policy must match this list exactly.

## 7. Architectural rule

Written in the repository and checked in code review:

> No feature may send email content, email metadata, or exposure results to a server (Veto's or a third party's) unless it first goes through a new data protection risk assessment and a review of the Google verification requirements. AI features run on the device by default.

This rule protects the privacy promise, and it also keeps Veto outside the external security assessment that Google requires when restricted data passes through an app's servers (see Section 8).

## 8. Requirements before a public launch

| Situation | What it means for the team |
|---|---|
| Prototype with fictional emails | The product can be developed and demonstrated without connecting real inboxes. Google OAuth verification is not needed. |
| Limited testing with real Gmail | Testing mode allows defined test users, with an "unverified app" warning. This does not remove the duty to protect their data or to comply with the API's policies. |
| Public launch with Gmail access | Restricted permissions such as `gmail.readonly` generally require OAuth verification before production use. Google reviews the justification for the scopes, the consent screen, and the privacy policy. |
| Restricted data passing through Veto's servers | Google requires an external security assessment by an approved assessor, repeated at least once a year. This applies if a backend receives emails or forwards them to an AI service. The architectural rule in Section 7 is designed to avoid it. |
| Processing personal data | The GDPR requires security measures proportionate to the risk, and regular testing of those measures. It does not automatically require ISO 27001 or SOC 2 for a startup. |
| Processing likely to be high-risk | A Data Protection Impact Assessment (DPIA, in Portuguese AIPD) may be mandatory before starting. Whether Veto falls into this category depends on the final design and scale, but analysing mailboxes, especially with AI, justifies a formal assessment. |

### Preparing during the semester

So that verification is not a surprise later, the team prepares during the semester:

- A public privacy policy that matches Section 6.
- A project domain and home page.
- The consent screen text and a written justification for `gmail.readonly`.
- A first version of the DPIA, based on this document.

### A path that does not depend on Google verification

After the MVP, Veto will also accept **email export files** (`.mbox` from Google Takeout, `.eml` files from other clients), processed on the device. This lets people use Veto without OAuth at all, works with providers other than Gmail, and gives the product a public path even while Google verification is pending.

### When to revisit this document

- Before any public release.
- When a feature changes what data is processed or where (for example, reply assistance in paid plans, or any AI model).
- When Google or Apple change their policies for restricted scopes or background processing.
