const { test: base, expect } = require('@playwright/test');
const { InquiryPage } = require('../pages/InquiryPage');
const { createGuard } = require('./network');

const lead = {
  FirstName: 'QA',
  LastName: 'Candidate',
  Email: 'qa.candidate+inquiry@gmail.com',
  ZIP: '02108',
  Phone: '2025550142',
};

const test = base.extend({
  guard: async ({ context }, use) => {
    const guard = createGuard();
    await context.route('**/*', guard.route);
    await context.routeWebSocket('**/*', (ws) => ws.close());
    await use(guard);
  },
  inquiry: async ({ page, guard }, use) => {
    const form = new InquiryPage(page);
    await form.open();
    guard.lock();
    await use(form);
  },
});
module.exports = { test, expect, lead };
