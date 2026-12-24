# Verification record

| Check | Observed result | Interpretation |
|---|---|---|
| Production exploratory browser | Form loaded. [Findings](findings.md) include field behavior and mobile checks. | No submission. This was a focused pass, shorter than the requested 45–60 minute session. |
| Staging | ERR_NAME_NOT_RESOLVED in the in-app browser | Production selected for UI reads. |
| Playwright discovery | 13 scenarios × 2 browser projects | 26 discovered. No browser pass count. |
| Chromium launch | macOS bootstrap_check_in permission denied, code 1100 | Blocked before navigation. |
| WebKit launch | macOS Abort trap 6 at process startup | Blocked before navigation. |
| Request guard | 4 Node tests passed | Checks routing decisions and three synthetic body encodings. Does not prove browser integration. |
| Newman | 10 requests, 51 assertions, zero failures | Loopback contract only. |
| GitHub Actions | Workflow included, no hosted execution | No CI result claimed. |

A separate command-line HEAD request to the production page returned CloudFront 403. The in-app browser loaded the page normally. Browser access in CI remains unconfirmed. Do not bypass a challenge. Retain the HTTP status and request an approved test environment.

## Contract assumptions to verify

The membership form has no explicit action URL. The UI exposed FirstName, LastName, Email, ZIP, Phone, preferredContactType, preferredTime, preferredDays, termsAgreement and smsOptIn. The DOM does not establish the wire format. Only Phone showed the scheduling controls. The example.com domain triggered a UI validation warning in exploration, so the browser fixture uses a different domain with traffic locked. Newman uses example.com locally.

The guard matches flat POST bodies containing FirstName and Email. A different schema, a verification dependency, blocked dynamic resource, an alternative response format or a confirmation redirect can fail TC-02. In that case, examine the intercepted request in a controlled environment, record only redacted field names, confirm the contract with the team and adjust the matcher and mock together. Keep the default deny rule. A missing matched request alone does not prove client enforcement. Negative tests also check visible errors.

The API collection was authored in Postman v2.1 JSON and executed with Newman. Its baseline is a constructed example. The actual route, status codes, error messages, JSON envelope, consent representation and CRM behavior remain unverified. No real production success response was collected.
