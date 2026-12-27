# Exclusive Resorts | Membership inquiry test plan

**Objective** — Verify that a visitor can submit one usable inquiry with the intended contact preferences and consent, and can recover from errors without losing their work.

## Scope and out-of-scope

### In scope

Test **Apply for Membership** on the [production inquiry page](https://exclusiveresorts.com/inquire/) from the first page load through confirmation or recovery from a failed submission.

- **Form behavior** — Check First Name and Last Name separately, email, US and international postal codes and phone numbers. Verify that choosing Phone reveals two optional scheduling menus.
- **Consent and submission** — Verify that the form requires email/privacy consent and allows submission without SMS opt-in. Inspect intercepted requests for the visitor’s contact details and choices. Simulate success, slow responses and connection failures to check duplicate clicks and retries.
- **Accessibility and mobile use** — Check keyboard navigation, VoiceOver announcements, validation feedback and access to controls at a width of 375 pixels.

### Out of scope

- **CRM delivery and outbound messages** — A confirmation screen cannot establish that the CRM created the correct lead or that an email or SMS reached its recipient. Verify these outcomes with an isolated backend, access to test records and controlled email and SMS destinations.
- **Server-side consent enforcement** — TC-06 checks whether the browser blocks submission without consent. Verifying that the API independently rejects missing or false consent requires direct requests to a test backend and a check that no lead was created.
- **Cross-session deduplication** — TC-13 counts requests from a double-click in one session. Checking whether submissions from separate sessions create duplicate leads requires agreed matching rules and access to CRM test records.
- **Production load and active security testing** — The live form serves real visitors. High request volumes could disrupt inquiries, and active security tests could affect production data. Reserve these tests for an isolated environment.
- **Footer newsletter** — This separate form has its own subscription and consent flow.

## Risk-based prioritization

| Priority | Risk and rationale |
| --- | --- |
| P0 | A blocked inquiry loses a lead. Missing consent, an unintended opt-in or unsafe rendering can harm visitors. Check the request contents as well as the screen. |
| P1 | Invalid contact details, inaccessible controls, unclear errors and duplicate requests can prevent follow-up or generate repeated contact. Exercise corrections and interruptions as well as first attempts. |
| P2 | Resetting optional preferences creates extra work. Confirm the intended behavior before treating a reset as a release blocker. |


## Setup and execution

- **Environment** — The [staging host](https://public-site.stage.exclusiveresorts.com/inquire/) did not resolve during exploration. Use Chromium and WebKit on desktop, a 375 × 812 CSS pixel viewport, and Chrome on macOS with VoiceOver. Start each variant with a fresh form.
- **Submission safety** — Intercept outgoing requests before entering data. Keep live writes blocked during manual and automated runs. Use a local success response unless a case specifies a failure or delay. Count inquiry attempts separately from email validation and analytics.
- **Baseline** — Use the [synthetic fixture](../fixtures/inquiry.js) with QA Candidate, `qa.candidate+inquiry@gmail.com`, ZIP `02108`, phone `2025550142`, Email selected, email/privacy consent checked and SMS unchecked. Change only the values specified in each case.
- **Request verification** — The [recording](ListOfIssues.md#evidences-and-follow-up) shows `submit-form/` with `form: "SHORT_FORM"` and URL-encoded fields in `values`. Decode once before comparing. The [guard](../fixtures/network.js) counts POSTs to `/submit-form/` with or without the trailing slash. It accepts flat fields and decodes the recorded `SHORT_FORM` wrapper. Its success response is simulated. Verify capture with TC-02 before relying on zero-request assertions. If capture fails, mark request checks blocked and retain the network block.

## Test cases

For invalid submissions, expect **no inquiry request and no confirmation**. For valid submissions, expect **one intercepted inquiry and one confirmation** after simulated success. Issue IDs refer to the [exploratory findings](ListOfIssues.md).

| ID | Title | Type | Priority | Steps and test data | Expected result |
| --- | --- | --- | --- | --- | --- |
| TC-01 | Load a fresh inquiry | Smoke / UI | P0 | Open the page and locate the membership form by its heading. Inspect initial selections. | Both name inputs, Email, Postal Code, Phone, three contact choices, both checkboxes and Submit are visible. No radio or checkbox is selected. Scheduling is hidden. |
| TC-02 | Submit without SMS opt-in | Smoke / integration | P0 | Complete the baseline. Focus Submit, press Enter and inspect the decoded request. Return simulated success. | Identity, ZIP including its leading zero, phone and Email preference match the form after agreed normalization. Email consent is true and SMS is false. The page confirms receipt once. |
| TC-03 | Identify missing required values | Negative | P0 | Submit blank. Repeat from baseline, omitting First Name, Last Name, Email, Postal Code, Phone or contact method individually. Try spaces alone in each name. | Each missing value has a specific, associated error on first Submit. Whitespace alone fails. Correcting one field clears its error without erasing other entries. |
| TC-04 | Correct a malformed email | Validation | P1 | Try `foo@` and `foo.com` separately. Tab out, attempt submission and replace with the baseline plus-tagged address. | Malformed input blocks submission. The format error clears after correction and the decoded email retains the plus tag. |
| TC-05 | Validate and preserve phone numbers | Validation / international | P1 | Paste `abcd`, `202abc5550142` and `123+4567890` separately. Test `+442079460123` separately. For BUG-04, enter `12025550123` without a plus, select Phone, Afternoon and Monday-Friday, then intercept Submit. Compare decoded Phone with input. | Letters and an embedded plus cannot be submitted. A leading plus is allowed. Preserve digits and country code. Confirm the added US plus against the contract before classifying BUG-04. |
| TC-06 | Enforce email/privacy consent independently | Compliance | P0 | Submit the baseline with both boxes clear. Repeat with only SMS checked. Then check email/privacy consent and clear SMS. | Both negative runs identify the required consent and block submission. The final run succeeds without SMS enrollment. |
| TC-07 | Validate US and international postal codes | Boundary / validation | P1 | Select Text. Try `!`, `-` and `1` separately. Compare blur, first Submit and retry for each. Correct with `02108`, `SW1A 1AA` and `K1A 0B1` using corresponding US, UK and Canadian phone numbers. | Show an inline error on blur. For `-` and `1`, an error appearing only on Submit reproduces BUG-02. Valid codes clear the error and preserve spaces and leading zeros. |
| TC-08 | Submit with optional scheduling blank | Functional / keyboard | P0 | With valid ZIP, select Phone. Submit with both menus blank, time only, days only and both filled. Repeat with an invalid ZIP and compare blur, Submit and retry. Separately arrow from Phone to Text to Email. | All four valid variants succeed. Invalid ZIP identifies Postal Code, even with blank menus. Only one radio is selected at a time. Scheduling appears only for Phone. Blank optional values never block submission (BUG-01). |
| TC-09 | Check scheduling options and retention | UX | P2 | Inspect both Phone menus. Choose Morning and Saturday-Sunday. Switch to Email and back to Phone. | Times are Morning, Afternoon, Evening and I’m Flexible. Days are Monday-Friday, Saturday-Sunday and I’m Flexible. Record whether both choices return. Retention is a proposed expectation pending product confirmation (UX-01). |
| TC-10 | Check name length and Unicode recovery | Boundary | P1 | Enter 50, 51 and 300 letters in First Name, tabbing out each time. Clear it, then enter `Zoë` and `O’Neill` as first and last names. | The observed 50-character limit permits 50 and flags longer input. Clearing removes the length warning. Both Unicode names remain intact. |
| TC-11 | Complete the form using keyboard and VoiceOver | Accessibility | P1 | Use macOS VoiceOver in Chrome, then Safari. Before Submit, let each announcement finish and compare required fields with email consent. Tab from each name through Email, Postal Code, Phone, contact choices, consent and Submit. Use arrows and Space. Omit ZIP, submit, correct it and retry with Enter. | Focus is visible and logical. Each control has a distinct label. Required status is announced on focus. The ZIP error is associated with its field and announced. Keyboard correction and submission succeed (UX-02). |
| TC-12 | Reach fields and errors at 375 px | Responsive | P1 | At 375 × 812, leave the cookie banner visible. Choose Phone, open both menus, submit with a missing field and scroll to correct it. | No horizontal scrolling or clipped controls. Errors, menu options, consent and Submit can be brought fully into view and used. |
| TC-13 | Prevent duplicate inquiries | Concurrency | P1 | Hold the first intercepted response for three seconds. Double-click Submit on a valid form. Count attempts before and after releasing the response. | Exactly one inquiry attempt occurs while pending. One confirmation appears and no second request follows. |
| TC-14 | Render name input safely | Security / XSS prevention | P0 | In an isolated fixture using the actual display component, render the inert name `<b>QA</b>`. Inspect the resulting text and element tree wherever the name is displayed. | The input is rejected or displayed literally. No injected bold element or executable content is created. Mark blocked if the component is unavailable. |
| TC-15 | Recover from offline and server errors | Resilience | P1 | Set DevTools Network to Offline after filling the baseline, then submit. Repeat with HTTP 503. Restore connectivity or simulated success and retry once per run. | No false confirmation or misleading field error. Offline feedback identifies the connection problem and explains how to retry. Values and consent persist. Each retry sends one new request and confirms once (BUG-03). |

## Execution and exit criteria

Run TC-01 and TC-02 first to verify page access and interception, then the remaining P0 cases before P1 and P2. Record pass, fail or blocked per browser and variant. Include viewport, reproducible steps and redacted evidence for failures. A blocked case remains open. Recommend release only when all P0 cases pass and remaining risks have an owner and a documented decision.

The [Playwright suite](../tests/inquiry.spec.js) implements portions of TC-01 through TC-12. TC-10b covers clearing a long name. The [issue tests](../tests/issues.spec.js) cover the six findings, including simulated offline failure and retry in TC-15. TC-13, TC-14, the HTTP 503 variant and VoiceOver speech remain manual or planned. See the [verification record](verification.md) for execution evidence. Local mock results cannot establish live API behavior or CRM delivery.
