# Verification record

## Manual findings on production

The [final issue report](ListOfIssues.md) contains the reproduction steps and [recordings](ListOfIssues.md#evidences-and-follow-up). The staging host returned `net::ERR_NAME_NOT_RESOLVED`. The observations below come from production. The retests refer to the [test plan](test-plan.md).

| Finding | Severity | Observed | Retest or decision |
|---|---|---|---|
| BUG-01 | Medium | Phone with both optional menus blank produced a generic review banner without field highlights. | TC-08 · Use a valid ZIP and vary each menu independently. Compare with an invalid ZIP to isolate the cause. |
| BUG-02 | Medium | With Text selected, Postal Code showed no error on blur for `-` or a single digit. Submit triggered a US ZIP error. | TC-07 · Compare blur, first Submit and retry after correction. The issue tests enter Postal Code first. The separate punctuation check uses `!`. |
| BUG-03 | Medium | Offline submission prompted a field review without identifying any invalid input. | TC-15 and TC-13 · Restore connectivity, check retained values and retry. Verify one lead after retry or a slow double-click on staging. |
| BUG-04 | Low, provisional | The decoded request added `+` to an 11-digit US number and preserved all digits. The page showed confirmation. | TC-05 · Confirm formatting requirements and inspect the stored test record. Close as expected if intentional and preserved. |
| UX-01 | Low | Phone → Email → Phone cleared Morning and Saturday-Sunday. | TC-09 · Confirm retention with product. Automation records whether each choice returns. |
| UX-02 | Medium | Chrome on macOS with VoiceOver announced required status for email consent but omitted it for both names, Email, Postal Code and Phone. | TC-11 · Repeat in Safari. Let each announcement finish. Automated tab order checks cannot verify speech. |

## Automated checks

| Check | Observed result | Interpretation |
|---|---|---|
| Playwright discovery | 23 scenarios × 2 browser projects | 46 discovered, including 10 issue scenarios per engine. |
| Headless Chromium and Chrome on macOS | CloudFront returned HTTP 403 for the initial inquiry page. | The form never loaded. The response did not identify the blocking rule. |
| Headed Chromium on macOS | All four smoke tests passed using `npm run smoke -- --project=chromium`. | Visible windows are now the macOS default. The submission was intercepted locally. |
| WebKit local run | 23 scenarios, 15 expected outcomes (including TC-10b’s expected failure), 8 failures | Seven issue scenarios failed. The separate TC-11 tab sequence also failed at the Phone radio. |
| Request guard | 8 Node tests passed | Checks routing, synthetic body encodings and wrapped payloads, plus offline failure and local retry. Does not prove browser integration. |
| Newman | 10 requests, 51 assertions, zero failures | Loopback contract only. |
| GitHub Actions | [Run 52033505466](https://github.com/avorobyova/exclusiveResortsTestAssessment/actions/runs/52033505466) on `12bc03d` | Headed Chromium under Xvfb loaded the form. No HTTP 403 errors. Playwright reported 32 passed and 14 failed. |

### Linux CI failure analysis

The same seven scenarios failed in Chromium and WebKit on both attempts. Each row counts distinct tests across both engines, excluding retries. The [issue tests](../tests/issues.spec.js) intercept submissions before delivery.

| Finding | Failed tests | Failure evidence |
|---|---:|---|
| BUG-01 · TC-08 | 6 | Both blank, time only and days only each produced the review banner with zero inquiry requests. The fully populated control passed. |
| BUG-02 · TC-07 | 4 | Neither `-` nor `1` showed an inline alert on blur. Submit revealed the error. |
| BUG-03 · TC-15 | 2 | The aborted request triggered field-review guidance without a connection message. This run simulated request failure only. |
| UX-02 · TC-11 | 2 | Five required text fields lacked native and ARIA required attributes. This supports the manual finding but cannot verify speech. |

BUG-04 and UX-01 are observation checks pending API and product decisions. Their passing status does not resolve the findings.

### Local retest after test corrections

Running `npx playwright test tests/issues.spec.js` across Chromium and WebKit produced the same 14 failures and 6 passes in the 20 issue scenarios. Both browsers reported offline status before Submit and online status before retry. The misleading banner persisted, but the intercepted retry succeeded once. Both invalid postal values lacked feedback on blur and immediately before Submit. After correction, each produced one intercepted Text inquiry and confirmation.

### Earlier WebKit findings with intercepted submissions

- **BUG-01** — All three variants with at least one blank menu showed the generic banner without an inquiry POST. Filling both menus produced one intercepted request and confirmation.
- **BUG-02** — Entering Postal Code first reproduced delayed feedback for both `-` and `1`. Both cases showed an error after Submit and allowed a corrected request. With the phone already filled in an earlier run, validation appeared on blur.
- **BUG-03** — The simulated disconnect showed the field-review message. Retry succeeded with the local response.
- **BUG-04 and UX-01** — The request added `+` and preserved the digits. Both preferences cleared. These observations still require API and product decisions.
- **UX-02** — All five text inputs lacked required semantics. The consent control exposed them. This check does not measure VoiceOver speech.

A separate command-line HEAD request to the production page returned CloudFront 403. The in-app browser loaded the page normally. The HEAD result alone does not explain the CI failure. Do not bypass a challenge. Retain the HTTP status and request an approved test environment.

## Contract assumptions to verify

The membership form has no explicit action URL. The UI exposed FirstName, LastName, Email, ZIP, Phone, preferredContactType, preferredTime, preferredDays, termsAgreement and smsOptIn. The DOM does not establish the wire format. Only Phone showed the scheduling controls. The example.com domain triggered a UI validation warning in exploration, so the browser fixture uses a different domain with traffic locked. Newman uses example.com locally.

The BUG-04 recording shows a request to `submit-form/` with `form: "SHORT_FORM"` and URL-encoded fields inside `values`. At 00:43, `%2B` decodes to a literal plus. The open question is whether the API requires that prefix.

The [guard](../fixtures/network.js) counts each POST to `/submit-form` or `/submit-form/` after locking. It reads flat fields or decodes `SHORT_FORM` values once. It simulates success only when FirstName and Email are present. Verify interception with TC-02 before interpreting zero requests as validation. TC-02 expects `+1` for a ten-digit fixture, a different input from BUG-04.

The Newman collection uses a local simulator. Neither its results nor the recorded confirmation establish the production response schema, server-side consent enforcement or CRM delivery. On staging, capture a redacted request and response, check rejection without email consent, and verify SMS opt-out, phone and preferences in an isolated record.
