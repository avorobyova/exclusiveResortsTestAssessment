const { expect } = require('@playwright/test');

class InquiryPage {
  constructor(page) {
    this.page = page;
    // The footer newsletter shares both Email and Submit.
    this.form = page
      .locator('form')
      .filter({ has: page.getByRole('textbox', { name: 'First Name' }) });
    const named = (role, name) =>
      this.form.getByRole(role, { name, exact: true });
    this.first = named('textbox', 'First Name');
    this.last = named('textbox', 'Last Name');
    this.email = named('textbox', 'Email');
    this.zip = named('textbox', 'Postal Code');
    this.phone = named('textbox', 'Phone');
    this.radio = (name) => named('radio', name);
    this.time = named('combobox', 'Preferred Time of Day');
    this.days = named('combobox', 'Preferred Days');
    this.consent = this.form.getByRole('checkbox', {
      name: /^I expressly consent/,
    });
    this.sms = this.form.getByRole('checkbox', { name: /^Yes, send me text/ });
    this.submit = named('button', 'Submit');
    this.errors = this.form.getByRole('alert');
    this.confirmation = page.getByText(
      /thank you|inquiry (was )?(received|submitted)/i,
    );
  }

  async open() {
    const response = await this.page.goto('/inquire/', { waitUntil: 'load' });
    expect(
      response?.ok(),
      `Production page must load successfully (HTTP ${response?.status()})`,
    ).toBeTruthy();
    await expect(this.form).toBeVisible();
    await this.first.scrollIntoViewIfNeeded();
    await expect(this.first).toBeEditable();
  }

  async blur(field, value) {
    await field.fill(value);
    await field.press('Tab');
  }

  async choose(name) {
    await this.radio(name).press('Space');
    await expect(this.radio(name)).toBeChecked();
  }

  async options(combo, labels) {
    await combo.press('Space');
    await expect(this.page.getByRole('option')).toHaveText(labels);
    await this.page.keyboard.press('Escape');
  }

  async selectPreference(combo, label) {
    await combo.press('Space');
    await this.page.getByRole('option', { name: label, exact: true }).click();
    await expect(combo).toHaveText(label);
  }

  async fillLead(lead, method = 'Email') {
    await this.first.fill(lead.FirstName);
    await this.last.fill(lead.LastName);
    await this.email.fill(lead.Email);
    await this.zip.fill(lead.ZIP);
    await this.blur(this.phone, lead.Phone);
    await this.choose(method);
  }

  async checkLayout() {
    for (const control of [
      this.first,
      this.last,
      this.email,
      this.zip,
      this.phone,
      this.consent,
      this.sms,
      this.submit,
    ]) {
      await expect(control).toBeVisible();
      const bounds = await control.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(375);
    }
    expect(
      await this.page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
}
module.exports = { InquiryPage };
