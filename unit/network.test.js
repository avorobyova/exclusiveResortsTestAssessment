const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createGuard } = require('../fixtures/network');

async function dispatch(guard, method, body = '', type = 'application/json', path = '/submit-form/') {
  const request = {
    method: () => method,
    postData: () => body,
    headers: () => ({ 'content-type': type }),
    url: () => 'https://example.invalid' + path + '?private=omitted',
  };
  return guard.route({
    request: () => request,
    abort: () => 'blocked',
    continue: () => 'network',
    fulfill: (r) => r.status,
  });
}

test('initial GET only, then no network reads or writes', async () => {
  const g = createGuard();
  assert.equal(await dispatch(g, 'GET'), 'network');
  assert.equal(await dispatch(g, 'POST'), 'blocked');
  g.lock();
  for (const method of [
    'GET',
    'PUT',
    'DELETE',
    'PATCH',
    'POST',
    'OPTIONS',
    'HEAD',
  ]) {
    assert.equal(await dispatch(g, method, '{}', 'application/json', '/unrelated'), 'blocked');
  }
  assert.deepEqual(g.posts, []);
});

const data = { FirstName: 'QA', Email: 'qa@example.com' };
for (const [type, body] of [
  ['application/json', JSON.stringify(data)],
  ['application/x-www-form-urlencoded', new URLSearchParams(data).toString()],
  [
    'multipart/form-data; boundary=abc',
    Object.entries(data)
      .map(
        ([k, v]) =>
          '--abc\r\nContent-Disposition: form-data; name="' +
          k +
          '"\r\n\r\n' +
          v +
          '\r\n',
      )
      .join('') + '--abc--\r\n',
  ],
]) {
  test('fulfills locally and records ' + type, async () => {
    const g = createGuard();
    g.lock();
    assert.equal(await dispatch(g, 'POST', body, type), 200);
    assert.deepEqual(g.posts, [{ path: '/submit-form/', data }]);
  });
}

test('decodes SHORT_FORM once and preserves plus signs and leading zeros', async () => {
  const g = createGuard();
  g.lock();
  const values = 'FirstName=QA&Email=qa%2Btag%40example.com&Phone=%2B12025550142&ZIP=02108&LastName=A%2520B&termsAgreement=true&smsOptIn=false';
  const body = JSON.stringify({ form: 'SHORT_FORM', values });
  assert.equal(await dispatch(g, 'POST', body), 200);
  assert.deepEqual(g.posts[0].data, {
    FirstName: 'QA', Email: 'qa+tag@example.com', Phone: '+12025550142',
    ZIP: '02108', LastName: 'A%20B', termsAgreement: 'true', smsOptIn: 'false',
  });
});

test('unrelated requests cannot count as inquiries or leave the browser', async () => {
  const g = createGuard();
  g.lock();
  for (const path of ['/validate-email/', '/collect', '/other/submit-form/']) {
    assert.equal(await dispatch(g, 'POST', JSON.stringify(data), 'application/json', path), 'blocked');
  }
  assert.deepEqual(g.posts, []);
});

test('malformed or unexpected submissions count as attempts without mock success', async () => {
  const g = createGuard();
  g.lock();
  for (const body of [
    { form: 'NEWSLETTER', values: 'Email=x&FirstName=y' },
    { form: 'SHORT_FORM', values: null },
    { form: 'SHORT_FORM', values: 'FirstName=QA' },
  ]) {
    assert.equal(await dispatch(g, 'POST', JSON.stringify(body)), 'blocked');
  }
  assert.equal(g.posts.length, 3);
});

test('offline attempts abort and retries stay local', async () => {
  const g = createGuard();
  g.lock();
  g.setOffline(true);
  const body = JSON.stringify(data);
  assert.equal(await dispatch(g, 'POST', body), 'blocked');
  g.setOffline(false);
  assert.equal(await dispatch(g, 'POST', body), 200);
  assert.equal(g.posts.length, 2);
  assert.equal(await dispatch(g, 'GET'), 'blocked');
});
