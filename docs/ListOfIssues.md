# Exclusive Resorts membership inquiry | Exploratory QA

System Under Test: [Production form](https://exclusiveresorts.com/inquire/)

The [staging host](https://public-site.stage.exclusiveresorts.com/inquire/) returned `net::ERR_NAME_NOT_RESOLVED` in the in-app browser. All findings concern the production **Apply for Membership** form.


## The list of issues

| ID | Title | Severity | Steps | Expected | Actual |
| --- | --- | --- | --- | --- | --- |
| BUG-01 | User cannot identify which field prevents submission when Phone radio-button is selected and both scheduling dropdowns are blank | Medium | 1. Go to the [inquiry form](https://exclusiveresorts.com/inquire/) <br> 2. Enter valid values to all required fields like Name, Email, Phone and Postal code. <br> 3. Choose "Phone" radio-button and leave Preferred Time of Day and Preferred Days dropdowns unselected. <br> 4. Check the required "Privacy/Email Consent " checkbox. <br> 5. Click Submit button. | "Preferred Time of Day" and "Preferred Days" are optional, when Phone radio-button is selected. Leaving either or both blank must not block an otherwise valid submission. | The banner reads “There was a problem with your submission. Please review the fields below.” Neither dropdown nor any other field is highlighted.| 
| BUG-02 | Postal Code error for a hyphen/ a single number appears only on a late submission | Medium | 1. Go to the [inquiry form](https://exclusiveresorts.com/inquire/)  <br> 2. Enter `-` or single number in Postal Code and move focus away.<br> 3. Complete the other required fields and select Text radio-button.<br> 4. Check the required "Privacy/Email Consent " checkbox. <br> 5. Click Submit button. | User should see inline validation error for Postal Code field right away after entering invalid value | No inline error appears for Postal Code field after User entered `-` or a single number. Only after clicking "Submit" button, Postal Code turns red and shows “Please enter a valid US zip code (e.g. 12345).” |
| BUG-03 | User cannot identify which field prevents submission when it's offline  | Medium | 1. Go to the [inquiry form](https://exclusiveresorts.com/inquire/) and Chrome DevTools → Network → Fetch/XHR <br> 2. Enter valid values to all required fields like Name, Email, Phone and Postal code. <br> 3. Select any required Preferred Contact Method radio-button  <br> 4. Check the required "Privacy/Email Consent " checkbox. <br> 5. In Network select "Offline" for DevTools throttling <br> 6. Click Submit button.| User should see generic error like e.g. there's no Internet connection, please try again | User is seeing "There was a problem with your submission. Please review the fields below." and no inline validation errors |
| BUG-04 | Submit request adds a leading `+` to a digits-only phone number (needs verification) | Low (provisional) | 1. Go to the [inquiry form](https://exclusiveresorts.com/inquire/) and Chrome DevTools → Network → Fetch/XHR.<br>2. Enter an 11-digit US test number starting with `1` without a `+`, e.g. `12025550123`.<br>3. Complete the required fields, select Phone, Afternoon and Monday-Friday, and intercept Submit in a test environment.<br>4. Inspect `submit-form/` API request → Payload → `values`. Decode once and compare `Phone` with the input. | Preserve the phone digits. Add a leading `+` only if the API requires international formatting. | The form displayed 11 digits starting with `1`. The request contained `Phone=%2B1…`, which decodes to `+1…` with the same digits. The page showed a confirmation. |
| UX-01 | Switching "Preferred contact methods" discards call preferences | Low | 1. Go to https://exclusiveresorts.com/inquire/<br> 2. Enter valid values to all required fields like Name, Email, Phone and Postal code. <br> 3. Select "Phone" radio-button, Morning and Saturday-Sunday in drop-downs.<br> 4. Select a different than "Phone" radio-button e.g. "Email".<br> 5. Select "Phone" radio-button again <br> 6. Observe the issue | Restore both selections when the visitor returns to Phone within the same unsent form. | Both drop-down menus selection are cleared. User must re-enter both choices for Preferred Time of Day and Preferred Days dropdowns. |
| UX-02 | macOS VoiceOver does not announce required text fields when they receive focus | Medium | 1. Open [Apply for Membership](https://exclusiveresorts.com/inquire/) in Chrome on macOS.<br>2. Turn on VoiceOver with Command + F5.<br>3. Before submitting, press Tab through First Name, Last Name, Email, Postal Code and Phone. Let each announcement finish.<br>4. Compare what VoiceOver says with the announcement for the email consent checkbox. | VoiceOver should say “required” when each mandatory field receives focus so users can identify required fields before submitting. | VoiceOver reads field names and editing hints without saying “required.” For example, it says “First Name, edit text.” It does announce “required” for email consent. Users who cannot see the asterisks may discover a missing value only after submitting. |

## Evidences and follow-up
- **[BUG-04 recording](defectsAttachments/BUG-04%20form%20sybmit%20API%20payload.mov)** — Compare the Phone field at 00:00 with the expanded `SHORT_FORM` payload at 00:43. The percent escapes are standard encoding (`%40` → `@`, `%2B` → `+`, `%3A` → `:`, `%2F` → `/`). Only the added phone prefix needs investigation. Confirm the API contract and compare the decoded number with the stored test record. If the prefix is intentional and the number is preserved, close as expected behavior.
- **[UX-01](defectsAttachments/UX-01%20-%20Switching%20contact%20methods%20discards%20call%20preferences.png)** needs product confirmation of preference retention. The assessment explicitly defines both dropdowns as optional.
- **[UX-02 · macOS VoiceOver recording](defectsAttachments/UX-02%20macOS%20VoiceOver%20inquire%20form.mov)** — Listen to First Name and Last Name (00:02–00:08), Phone, Postal Code and Email (00:35–00:51), then email consent (01:30–01:33). After Submit, VoiceOver reads “Please enter your zip/postal code” (01:37–01:41). Some announcements are interrupted by navigation. The earlier accessibility inspection found that all five text inputs lacked both `required` and `aria-required`, while email consent exposed `aria-required="true"`.

## Other checks

| Area | Observed result before submission |
| --- | --- |
| Name | Production splits Name into First and Last. Zoë and O’Neill showed no error. Whitespace-only Last Name triggered a required prompt. First Name allowed 50 letters and flagged 51. |
| Email | foo@ triggered an alert. The same plus-tagged local part showed an error at example.com and cleared at gmail.com. Confirm domain policy before classifying this as a bug. |
| Postal code | 02108, SW1A 1AA and K1A 0B1 showed no error. A single ! triggered a postal-code alert. |
| Phone | Pasted abcd, mixed 202abc5550142 and ++12025550142 triggered alerts. +442079460123 and +1 202 555 0142 showed no error. The spaced format matches the placeholder, although the helper asks for numbers only. |
| Keyboard | Tab moved through First Name, Last Name, Email, Postal Code, Phone and the contact group. Space and arrows selected one contact method at a time. |
| Scheduling | Only Phone exposed the menus. Time offered Morning, Afternoon, Evening and I'm Flexible. Days offered Monday-Friday, Saturday-Sunday and I'm Flexible. |
| Mobile | At 375 × 812 the page width was 375 pixels, with stacked name fields and no horizontal overflow. The cookie banner covered the bottom of the viewport. Scrolling exposed the remaining controls. |
| Console | No error entries returned during this pass. |

## Remaining coverage

The BUG-04 recording shows a confirmation page and a `submit-form/` request with `form: "SHORT_FORM"` and URL-encoded fields inside `values`. The resulting CRM record still need verification.

- **Validation (BUG-01, BUG-02)** — Use a valid ZIP and test each optional scheduling dropdown blank, then both blank. Repeat with an invalid postal code and compare errors on blur, first Submit and retry.
- **Recovery (BUG-03)** — Restore connectivity after an offline submission. Check that the form retains the entries and that retrying or double-clicking during a slow response creates only one lead.
- **API and CRM (BUG-04)** — Once staging is available, capture a redacted request and response. Verify that the server rejects missing email consent, accepts SMS opt-out and stores the intended phone number and preferences in an isolated test record.
- **Usability and accessibility (UX-01, UX-02)** — Confirm whether call preferences should persist when switching contact methods. Repeat the VoiceOver check in Safari and let each announcement finish before moving focus.
