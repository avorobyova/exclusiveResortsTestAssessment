# 15-minute walkthrough

| Time | Demonstration |
|---|---|
| 0–2 min | Open the test plan. Explain why consent and dropped inquiries take priority. Show the staging DNS result and the production-only read boundary. |
| 2–5 min | Run npm run guard and npm run api. Compare API-01 with API-05. Identify which values came from the DOM and which were chosen for the simulator. |
| 5–8 min | Run npm run smoke -- --project=chromium. Show the scoped form locator, the guard lock before data entry and TC-02's request-shape attachment if captured. If blocked, show the failure honestly and walk through the guard tests. |
| 8–10 min | In a disposable copy after a successful TC-01, temporarily change the Submit locator to Submit demo in pages/InquiryPage.js. Run npx playwright test -g TC-01 --project=chromium. Inspect the locator failure in the HTML report. Restore Submit and rerun. |
| 10–13 min | Reproduce BUG-01 with 51 letters, Tab, Select All, Backspace and Tab. Explain why a stale error can mislead screen-reader users. Show the assertion that distinguishes the known defect from setup failures. |
| 13–15 min | Show the CI artifact and remaining risks. Ask how to obtain a sanitized server contract, what retention is intended for scheduling and whether staging requires private DNS. |

Before presenting, verify browser access on the demo machine. Keep a recent report available. Never disable interception to get a passing test.
