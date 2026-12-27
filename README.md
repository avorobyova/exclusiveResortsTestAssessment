# Exclusive Resorts inquiry QA

The [final exploratory report](docs/ListOfIssues.md) documents six findings on the production [Apply for Membership form](https://exclusiveresorts.com/inquire/). The [15-case test plan](docs/test-plan.md) maps each finding to a retest.

- **Submission and recovery** — With Phone selected and both optional scheduling fields blank, visitors saw a generic error (BUG-01). Offline submission showed the same message (BUG-03). Neither identified a field. A hyphen or single digit in Postal Code triggered an error only on Submit (BUG-02).
- **Phone formatting** — The request added a leading `+` to an 11-digit US number (BUG-04, provisional). The page confirmed submission. The API requirement and stored number still need verification.
- **Usability and accessibility** — Switching away from Phone and back cleared both preferences (UX-01). Chrome with macOS VoiceOver omitted the required status of five text fields on focus (UX-02).

**Verification status** — All 8 guard tests and 51 local Newman assertions passed. The GitHub Actions browser job failed on `bfe88b9`. See the [verification record](docs/verification.md) for coverage gaps and evidence.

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
| `npx playwright test -g @contract` | Intercepted submissions and phone formatting |
| `npx playwright test -g BUG-01` | Exercise all four Phone scheduling combinations |
| `npm run report` | Open the most recent HTML report |
| `npx playwright test --list` | Discover tests without launching browsers |

## How the UI tests work

[InquiryPage](pages/InquiryPage.js) scopes role-based locators to the form containing First Name. This avoids accidentally exercising the newsletter. The [fixture](fixtures/inquiry.js) registers a context-wide route before navigation and blocks service workers and WebSockets. Only GET requests are forwarded during initial loading. The [guard](fixtures/network.js) then locks before any typing. It fulfills matching lead POSTs locally and aborts other routed requests, including attempted GET submissions. There is no live submission switch.

The happy path checks identity, contact method, consent, SMS, request count and a visible confirmation. It attaches only the matched path and field names. A different body format or client verification requirement can prevent this test from passing. Investigate with the guard active. The tests intentionally do not work around bot challenges.

Run `npx playwright test tests/issues.spec.js` for the [six reported findings](tests/issues.spec.js). BUG-01 checks client submission against simulated success. Server rejection still needs staging verification. BUG-04 records the prefix and UX-01 records retention pending clarification. UX-02 checks required attributes. Verify speech manually with VoiceOver.

The [general suite](tests/inquiry.spec.js) keeps TC-10b as a separate expected failure for the First Name length warning.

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

Use the [15-minute walkthrough](docs/walkthrough.md) for the demo and intentional locator failure. Prioritize the failed browser job and the blank scheduling cases. On staging, verify the response and CRM record, then check offline retry and double-click behavior. Repeat the VoiceOver check in Safari.
