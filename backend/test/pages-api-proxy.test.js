const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const test = require('node:test');
const path = require('node:path');

test('the Pages proxy streams API responses, isolates credentials and leaves static assets alone', async t => {
  const source = await fs.readFile(path.join(__dirname, '../../frontend/public/_worker.js'), 'utf8');
  const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const env = { ASSETS: { fetch: () => new Response('static asset') } };
  const upstream = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url.href, 'https://mahafort-guide-production.up.railway.app/api/bahirji/ask?lang=en');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.get('authorization'), 'Bearer test-token');
    assert.equal(options.headers.has('cookie'), false);
    assert.equal(options.redirect, 'manual');
    assert.equal(await new Response(options.body).text(), '{"question":"Fort history"}');
    return new Response('{"type":"done"}\n', { headers: { 'Content-Type': 'application/x-ndjson' } });
  });
  const base = 'https://mahafort-guide.pages.dev';
  const response = await worker.fetch(new Request(base + '/api/bahirji/ask?lang=en', {
    method: 'POST',
    headers: { Authorization: 'Bearer test-token', Cookie: 'unrelated=value', 'Content-Type': 'application/json' },
    body: '{"question":"Fort history"}',
  }), env);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('Content-Type'), 'application/x-ndjson');
  assert.equal(await response.text(), '{"type":"done"}\n');
  assert.equal(await (await worker.fetch(new Request(base + '/forts/rajgad'), env)).text(), 'static asset');
  assert.equal(upstream.mock.callCount(), 1);
});
