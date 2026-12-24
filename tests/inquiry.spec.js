const { test, expect, lead } = require('../fixtures/inquiry');

test.describe('Membership inquiry @regression', () => {
  test('TC-01 @smoke form is complete with no preselected consent', async ({
    inquiry: f,
  }) => {
    for (const field of [
      f.first,
      f.last,
      f.email,
      f.zip,
      f.phone,
      f.submit,
      f.consent,
      f.sms,
    ]) {
      await expect(field).toBeVisible();
    }
    for (const method of ['Phone', 'Text', 'Email'])
      await expect(f.radio(method)).not.toBeChecked();
    await expect(f.consent).not.toBeChecked();
    await expect(f.sms).not.toBeChecked();
    await expect(f.time).toBeHidden();
    await expect(f.days).toBeHidden();
  });

  test('TC-02 @smoke @contract one mocked lead with consent and no SMS', async ({
    inquiry: f,
    guard,
  }, info) => {
    await f.fillLead(lead);
    await f.consent.press('Space');
    await expect(f.consent).toBeChecked();
    await expect(f.sms).not.toBeChecked();
    await f.submit.press('Enter');
    await expect
      .poll(() => guard.posts.length, {
        message:
          'Expected one intercepted lead. Check validation, CAPTCHA and payload format.',
      })
      .toBe(1);
    const { path, data } = guard.posts[0];
    expect(data, 'Unrecognized submission payload').toBeTruthy();
    await info.attach('Intercepted request shape', {
      body: JSON.stringify({ path, keys: Object.keys(data) }),
      contentType: 'application/json',
    });
    expect(data).toMatchObject({
      ...lead,
      Phone: '+1' + lead.Phone,
      preferredContactType: 'Email',
    });
    expect([true, 'true', 'on', '1', 1]).toContain(data.termsAgreement);
    expect([false, 'false', '0', 0, undefined]).toContain(data.smsOptIn);
    await expect(f.confirmation.first()).toBeVisible();
    expect(guard.posts).toHaveLength(1);
  });

  test('TC-03 @negative blank submission displays validation', async ({
    inquiry: f,
    guard,
  }) => {
    await f.submit.press('Enter');
    await expect(f.errors.first()).toBeVisible();
    await expect(f.first).toHaveAttribute('aria-invalid', 'true');
    expect(guard.posts).toHaveLength(0);
  });

  test('TC-04 @negative email format and recovery', async ({ inquiry: f }) => {
    for (const bad of ['foo@', 'foo.com']) {
      await f.blur(f.email, bad);
      await expect(f.errors).toHaveText('Please enter a valid email address.');
      await f.blur(f.email, lead.Email);
      await expect(f.errors).toHaveCount(0);
    }
  });

  test('TC-05 @negative reject letters and recover with an international number', async ({
    inquiry: f,
  }) => {
    await f.blur(f.phone, '202abc5550142');
    await expect(f.errors).toHaveText('Please enter a valid phone number.');
    await f.blur(f.phone, '+442079460123');
    await expect(f.errors).toHaveCount(0);
    await expect(f.phone).toHaveValue('+442079460123');
  });

  test('TC-06 @negative @smoke consent required independently of SMS', async ({
    inquiry: f,
    guard,
  }) => {
    await f.fillLead(lead);
    await f.submit.press('Enter');
    await expect(f.consent).not.toBeChecked();
    await expect(
      f.errors.filter({ hasText: /consent|agree|privacy|terms/i }),
    ).toBeVisible();
    expect(guard.posts).toHaveLength(0);
  });

  test('TC-07 @negative postal code rejects punctuation and retains international input', async ({
    inquiry: f,
  }) => {
    for (const code of ['02108', 'SW1A 1AA', 'K1A 0B1']) {
      await f.blur(f.zip, '!');
      await expect(f.errors).toHaveText(
        'Please enter a valid zip/postal code.',
      );
      await f.blur(f.zip, code);
      await expect(f.errors).toHaveCount(0);
      await expect(f.zip).toHaveValue(code);
    }
  });

  test('TC-08 @smoke keyboard contact methods are exclusive', async ({
    inquiry: f,
  }) => {
    await f.choose('Phone');
    await expect(f.time).toBeVisible();
    await f.radio('Phone').press('ArrowRight');
    await expect(f.radio('Text')).toBeChecked();
    await expect(f.radio('Phone')).not.toBeChecked();
    await expect(f.time).toBeHidden();
    await f.radio('Text').press('ArrowRight');
    await expect(f.radio('Email')).toBeChecked();
    await expect(f.radio('Text')).not.toBeChecked();
    await expect(f.days).toBeHidden();
  });

  test('TC-09 call preference menus match the brief', async ({
    inquiry: f,
  }) => {
    await f.choose('Phone');
    await f.options(f.time, [
      'Morning',
      'Afternoon',
      'Evening',
      "I'm Flexible",
    ]);
    await f.options(f.days, [
      'Monday-Friday',
      'Saturday-Sunday',
      "I'm Flexible",
    ]);
  });

  test('TC-10 @negative name length limit and recovery', async ({
    inquiry: f,
  }) => {
    await f.blur(f.first, 'A'.repeat(51));
    await expect(f.errors).toHaveText(
      'First name must be 50 characters or fewer.',
    );
    await f.blur(f.first, 'A'.repeat(50));
    await expect(f.errors).toHaveCount(0);
    await f.blur(f.last, 'O’Neill');
    await expect(f.last).toHaveValue('O’Neill');
  });

  test('TC-10b @negative @known BUG-01 clearing the name removes obsolete warning', async ({
    inquiry: f,
  }) => {
    await f.blur(f.first, 'A'.repeat(51));
    const warning = f.errors.filter({ hasText: /50 characters/ });
    await expect(warning).toBeVisible();
    await f.blur(f.first, '');
    await expect(f.first).toHaveValue('');
    test.fail(true, 'BUG-01: empty First Name retains the length error');
    await expect(warning).toHaveCount(0, { timeout: 2000 });
  });

  test('TC-11 tab sequence follows visible order', async ({ inquiry: f }) => {
    const fields = [f.first, f.last, f.email, f.zip, f.phone, f.radio('Phone')];
    for (let i = 1; i < fields.length; i++) {
      await fields[i - 1].press('Tab');
      await expect(fields[i]).toBeFocused();
    }
  });

  test.describe('mobile', () => {
    test.use({ viewport: { width: 375, height: 812 } });
    test('TC-12 no horizontal clipping at 375px', async ({ inquiry: f }) =>
      f.checkLayout());
  });
});
