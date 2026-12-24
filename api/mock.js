const http = require('node:http');

function validate(data) {
  const errors = {};
  for (const key of ['FirstName', 'LastName', 'Email', 'ZIP', 'Phone']) {
    if (typeof data[key] !== 'string' || !data[key].trim())
      errors[key] = 'Required';
  }
  for (const key of ['FirstName', 'LastName']) {
    if (data[key]?.length > 50) errors[key] = 'Maximum 50 characters';
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.Email))
    errors.Email = 'Invalid email';
  if (!/^\+?[0-9]{7,15}$/.test(data.Phone)) errors.Phone = 'Invalid phone';
  if (!['phone', 'text', 'email'].includes(data.preferredContactType))
    errors.preferredContactType = 'Choose one';
  if (data.termsAgreement !== true) errors.termsAgreement = 'Consent required';
  return errors;
}

// Local contract example. Both environment paths terminate here. No proxy or storage.
function createMock() {
  return http.createServer(async (req, res) => {
    const reply = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (!/^\/(production|staging)\/inquiry$/.test(req.url))
      return reply(404, { success: false });
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return reply(405, {
        success: false,
        errors: { method: 'POST required' },
      });
    }
    let raw = '';
    for await (const part of req) {
      raw += part;
      if (raw.length > 16384) return reply(413, { success: false });
    }
    try {
      const errors = validate(JSON.parse(raw));
      if (Object.keys(errors).length)
        return reply(422, { success: false, errors });
      return reply(200, {
        success: true,
        message: 'Thank you for your inquiry.',
      });
    } catch {
      return reply(400, { success: false, errors: { body: 'Invalid JSON' } });
    }
  });
}

module.exports = { createMock };
if (require.main === module)
  createMock().listen(43127, '127.0.0.1', () =>
    console.log('Mock listening on 127.0.0.1:43127'),
  );
