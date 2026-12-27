// Only initial page reads may leave the context. Freeze all HTTP traffic before typing.
function decode(request) {
  const body = request.postData() || '';
  const type = request.headers()['content-type'] || '';
  if (type.includes('multipart/form-data')) {
    return Object.fromEntries(
      [...body.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map(
        ([, key, value]) => [key, value],
      ),
    );
  }
  try {
    return JSON.parse(body);
  } catch {
    return Object.fromEntries(new URLSearchParams(body));
  }
}

function createGuard() {
  let locked = false;
  const posts = [];
  let offline = false;
  async function route(handler) {
    const request = handler.request();
    if (!locked && request.method() === 'GET') return handler.continue();
    const path = new URL(request.url()).pathname;
    if (locked && request.method() === 'POST' && /^\/submit-form\/?$/.test(path)) {
      // Count every submission attempt, even if the body no longer matches.
      const body = decode(request);
      const wrapped = body && typeof body === 'object' &&
        ('form' in body || 'values' in body);
      let data = body;
      if (wrapped) {
        data = body.form === 'SHORT_FORM' && typeof body.values === 'string'
          ? Object.fromEntries(new URLSearchParams(body.values))
          : null;
      }
      posts.push({ path, data });
      if (offline) return handler.abort('internetdisconnected');
      if (data && typeof data === 'object' && data.Email && data.FirstName) {
        return handler.fulfill({
          status: 200,
          json: { success: true, message: 'Thank you for your inquiry.' },
        });
      }
    }
    return handler.abort('blockedbyclient');
  }
  return {
    route,
    posts,
    setOffline(value) { offline = value; },
    lock() {
      locked = true;
    },
  };
}
module.exports = { createGuard, decode };
