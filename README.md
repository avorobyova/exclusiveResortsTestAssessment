# Exclusive Resorts inquiry QA

This project tests the [production membership inquiry UI](https://exclusiveresorts.com/inquire/) with intercepted submissions. The [test plan](docs/test-plan.md) covers 15 cases. The [exploratory report](docs/findings.md) includes a reproducible stale validation message, lost preferences and accessibility observations.

**Verification status** — 4 guard tests and 51 Newman assertions passed locally. Playwright discovered 26 browser cases, but both browser processes failed at startup on this Mac. The mock contract is provisional. See [execution evidence and limitations](docs/verification.md) before interpreting results.

## Start here

Use Node.js 22 and npm from the directory containing package.json. Install locked dependencies and browser binaries once.

```sh
npm ci
npx playwright install chromium webkit
npm run guard
npm run api
npm run smoke
```

On Linux, use `npx playwright install --with-deps chromium webkit` if OS dependencies are missing. Newman is installed locally. Postman Desktop is optional.

| Command | Purpose |
|---|---|
| `npm test` | Full regression on both browser engines |
| `npm run smoke -- --project=chromium` | Four high-value smoke checks in Chromium |
| `npx playwright test -g @negative` | Validation and recovery |
| `npx playwright test -g @contract` | Intercepted happy path with request assertions |
| `npx playwright test -g @known` | Reproduce the stale first-name error |
| `npm run report` | Open the most recent HTML report |
| `npx playwright test --list` | Discover tests without launching browsers |

## How the UI tests work

[InquiryPage](pages/InquiryPage.js) scopes role-based locators to the form containing First Name. This avoids accidentally exercising the newsletter. The [fixture](fixtures/inquiry.js) registers a context-wide route before navigation and blocks service workers and WebSockets. Only GET requests are forwarded during initial loading. The [guard](fixtures/network.js) then locks before any typing. It fulfills matching lead POSTs locally and aborts other routed requests, including attempted GET submissions. There is no live submission switch.

The happy path checks identity, contact method, consent, SMS, request count and a visible confirmation. It attaches only the matched path and field names. A different body format or client verification requirement can prevent this test from passing. Investigate with the guard active. The tests intentionally do not work around bot challenges.

The known defect test marks only the final stale-warning assertion as an expected failure after checking the setup. An unexpected pass means the issue may have been fixed. The [spec](tests/inquiry.spec.js) includes test IDs and tags for filtering.

## Postman and Newman

`npm run api` starts a temporary loopback server, runs the collection and closes it. For interactive use, start `npm run mock`, import [collection.json](api/collection.json) and [environment.json](api/environment.json) into Postman Desktop, select the environment and run the collection. Or leave the mock running and execute in a second terminal from the project root.

```sh
npx newman run api/collection.json -e api/environment.json --ignore-redirects
npx newman run api/collection.json -e api/environment.json --env-var target=staging --ignore-redirects
```

Stop the standalone server with Ctrl+C before using `npm run api`. Port 43127 must be available. The single variable `target` selects production or staging **on localhost**. Both use the same illustrative contract. No credentials or third-party API calls are needed.

Ten examples check valid submissions, omissions, false consent, malformed values, GET rejection, Unicode, international formats, length and optional preferences. Each checks HTTP status, JSON, response time below two seconds and response fields. These assertions test the simulator. The collection uses observed form names, a synthetic baseline and assumed response bodies. It does not establish a live API contract or real response time.

## CI and handoff

[GitHub Actions](.github/workflows/playwright.yml) runs on push, pull request or manual dispatch. The local guard and Newman checks gate the browser job. Playwright runs at most two workers with one CI retry, saves failure screenshots and uploads its HTML report for seven days. No repository secrets are required. A blocked production page fails the run.

Use the [15-minute walkthrough](docs/walkthrough.md) for the demo and intentional locator failure. With another day, first verify the browser suite in a supported environment and reconcile the mock against an approved redacted request and response. Then cover delayed double-submit and retry behavior, complete the offline rendering check and test error announcements with a screen reader.
