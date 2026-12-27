const { test, expect, lead } = require('../fixtures/inquiry');

async function prepare(f, method, values = lead) {
  await f.fillLead(values, method);
  await f.consent.press('Space');
  await expect(f.consent).toBeChecked();
  await expect(f.sms).not.toBeChecked();
}

async function submit(f, guard, count = 1) {
  await f.submit.press('Enter');
  await expect.poll(() => guard.posts.length).toBe(count);
  const { data } = guard.posts[count - 1];
  expect(data).toMatchObject({ FirstName: lead.FirstName, Email: lead.Email });
  return data;
}

test.describe('Final inquiry findings @regression', () => {
  for (const [time, days] of [
    [null, null], ['Morning', null], [null, 'Monday-Friday'],
    ['Morning', 'Monday-Friday'],
  ]) {
    test(`TC-08 BUG-01 @contract Phone scheduling: ${time || 'blank'} / ${days || 'blank'}`, async ({ inquiry: f, guard }) => {
      await prepare(f, 'Phone');
      for (const [combo, label] of [[f.time, time], [f.days, days]]) {
        if (label) await f.selectPreference(combo, label);
        else await expect(combo).toHaveText('Select');
      }
      await expect(f.zip).toHaveValue(lead.ZIP);
      await f.submit.press('Enter');
      await expect.poll(async () => {
        if (guard.posts.length) return guard.posts.length;
        const banner = f.page.getByText(/please review the fields below/i);
        return await banner.isVisible() ? 'Generic review banner without a request' : 0;
      }, { message: 'Optional scheduling must allow one inquiry' }).toBe(1);
      const { data } = guard.posts[0];
      expect(data).toMatchObject({ preferredContactType: 'Phone', ZIP: lead.ZIP });
      await expect(f.confirmation.first()).toBeVisible();
      expect(guard.posts).toHaveLength(1);
    });
  }

  for (const ZIP of ['-', '1']) {
    test(`TC-07 BUG-02 @negative Postal Code "${ZIP}" validates on blur`, async ({ inquiry: f, guard }) => {
      const error = f.errors.filter({ hasText: /zip|postal/i });
      await f.blur(f.zip, ZIP);
      // Continue through Submit to distinguish delayed feedback from no validation.
      await expect.soft(error, 'Inline error before Submit').toBeVisible({ timeout: 2000 });
      await f.first.fill(lead.FirstName);
      await f.last.fill(lead.LastName);
      await f.email.fill(lead.Email);
      await f.blur(f.phone, lead.Phone);
      await f.choose('Text');
      await f.consent.press('Space');
      await expect(f.zip).toHaveValue(ZIP);
      await expect.soft(error, 'Postal error still visible immediately before Submit').toBeVisible({ timeout: 500 });
      await f.submit.press('Enter');
      await expect(error).toBeVisible();
      expect(guard.posts).toHaveLength(0);
      await f.blur(f.zip, lead.ZIP);
      await expect(error).toHaveCount(0);
      const data = await submit(f, guard);
      expect(data).toMatchObject({ ZIP: lead.ZIP, preferredContactType: 'Text' });
      await expect(f.confirmation.first()).toBeVisible();
      expect(guard.posts).toHaveLength(1);
    });
  }

  test('TC-15 BUG-03 @negative offline feedback and retry', async ({
    inquiry: f, guard, context,
  }) => {
    await prepare(f, 'Email');
    // A route can still fulfill a request while the browser is offline.
    guard.setOffline(true);
    try {
      await context.setOffline(true);
      await expect.poll(() => f.page.evaluate(() => navigator.onLine)).toBe(false);
      await f.submit.press('Enter');
      const connection = f.page.getByText(
        /offline|no internet|internet connection|network (error|connection)|check your connection/i,
      );
      const review = f.page.getByText(/please review the fields below/i);
      await expect(connection.or(review).first()).toBeVisible();
      await expect.soft(review, 'Offline failure must not blame form fields').toBeHidden({ timeout: 1000 });
      await expect.soft(connection.first(), 'Explain the connection problem').toBeVisible({ timeout: 1000 });
      await expect(f.confirmation.first()).toBeHidden();
      await expect(f.email).toHaveValue(lead.Email);
      await expect(f.consent).toBeChecked();
      await expect(f.radio('Email')).toBeChecked();
      await expect(f.sms).not.toBeChecked();
    } finally {
      await context.setOffline(false);
      guard.setOffline(false);
    }
    await expect.poll(() => f.page.evaluate(() => navigator.onLine)).toBe(true);
    // A client that detects offline status may avoid sending any initial POST.
    const attempts = guard.posts.length;
    expect(attempts).toBeLessThanOrEqual(1);
    await submit(f, guard, attempts + 1);
    await expect(f.confirmation.first()).toBeVisible();
    expect(guard.posts).toHaveLength(attempts + 1);
  });

  test('TC-05 BUG-04 @contract preserve US digits during normalization', async ({ inquiry: f, guard }, info) => {
    const Phone = '12025550123';
    await prepare(f, 'Phone', { ...lead, Phone });
    await f.selectPreference(f.time, 'Afternoon');
    await f.selectPreference(f.days, 'Monday-Friday');
    await expect(f.phone).toHaveValue(Phone);
    const data = await submit(f, guard);
    expect([Phone, '+' + Phone]).toContain(data.Phone);
    info.annotations.push({ type: 'provisional', description: data.Phone === Phone
      ? 'Digits unchanged' : 'Leading + added. Verify API contract and CRM record.' });
  });

  test('TC-09 UX-01 observe call preferences after Phone → Email → Phone', async ({ inquiry: f }, info) => {
    await f.choose('Phone');
    await f.selectPreference(f.time, 'Morning');
    await f.selectPreference(f.days, 'Saturday-Sunday');
    await f.choose('Email');
    await expect(f.time).toBeHidden();
    await expect(f.days).toBeHidden();
    await f.choose('Phone');
    for (const [combo, label] of [[f.time, 'Morning'], [f.days, 'Saturday-Sunday']]) {
      await expect(combo).toBeVisible();
      const value = (await combo.innerText()).trim();
      expect([label, 'Select']).toContain(value);
      info.annotations.push({ type: 'retention', description: label + (value === label ? ' retained' : ' cleared') });
    }
  });

  test('TC-11 UX-02 expose required semantics before Submit', async ({ inquiry: f }) => {
    // VoiceOver speech still requires manual verification on macOS.
    const controls = {
      'First Name': f.first, 'Last Name': f.last, Email: f.email,
      'Postal Code': f.zip, Phone: f.phone, 'Email consent': f.consent,
    };
    const missing = [];
    for (const [name, field] of Object.entries(controls)) {
      await field.focus();
      await expect(field).toBeFocused();
      const required = await field.evaluate(
        el => el.required || el.getAttribute('aria-required') === 'true',
      );
      if (!required) missing.push(name);
    }
    expect(missing, 'Controls missing required semantics on focus').toEqual([]);
  });
});
