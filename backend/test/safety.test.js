const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

test('fort selection through report, moderation and advisory propagation', async () => {
  process.env.ADMIN_PASSWORD = 'test-only-password';
  const file = path.join(__dirname, '../data/safety-reports.json');
  const existing = fs.existsSync(file) ? fs.readFileSync(file) : null;
  const app = require('../server');
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (url, options = {}) => {
    const response = await fetch(base + url, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
    return { status: response.status, body: await response.json() };
  };
  try {
    const forts = await call('/forts');
    assert.equal(forts.status, 200);
    assert.ok(forts.body.some(f => f._id === 'sinhagad'));
    const catalogueIds = new Set(forts.body.map(f => f._id));
    for (const id of require('../data/catalogue-report-ids.json')) {
      assert.ok(catalogueIds.has(id === 'janjira' ? 'murud_janjira' : id), 'Missing public catalogue entry: ' + id);
    }
    const rajgad = await call('/forts/rajgad');
    assert.equal(rajgad.status, 200);
    assert.ok(rajgad.body.trek.routes.some(route => route.name.includes('Gunjavane')));
    assert.equal((await call('/forts/murud-janjira')).body._id, 'murud_janjira');
    const health = await call('/health');
    assert.equal(health.status, 200);
    assert.equal(typeof health.body.mongoConnected, 'boolean');
    const fort = await call('/forts/sinhagad');
    assert.equal(fort.body._id, 'sinhagad');
    assert.equal((await call('/safety/reports', { method: 'POST', body: JSON.stringify({ fortId: '../users', kind: 'Weather', description: 'Test description longer than fifteen chars' }) })).status, 400);
    const submitted = await call('/safety/reports', { method: 'POST', body: JSON.stringify({ fortId: 'sinhagad', kind: 'Trail obstruction', description: 'Test report: fallen branch at the approach path.' }) });
    assert.equal(submitted.status, 201);
    assert.equal(submitted.body.status, 'pending');
    assert.deepEqual((await call('/safety/advisories/sinhagad')).body, []);
    assert.equal((await call('/safety/admin/reports')).status, 401);
    assert.equal((await call('/safety/admin/login', { method: 'POST', body: JSON.stringify({ password: 'wrong' }) })).status, 401);
    const login = await call('/safety/admin/login', { method: 'POST', body: JSON.stringify({ password: 'test-only-password' }) });
    assert.equal(login.status, 200);
    const auth = { Authorization: `Bearer ${login.body.token}` };
    assert.ok((await call('/safety/admin/reports', { headers: auth })).body.some(r => r.id === submitted.body.id));
    assert.equal((await call(`/safety/admin/reports/${submitted.body.id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ status: 'approved', level: 'Avoid route' }) })).status, 200);
    const advisories = await call('/safety/advisories/sinhagad');
    assert.equal(advisories.body.find(a => a.id === submitted.body.id).level, 'Avoid route');
    assert.equal((await call('/safety/advisories')).body.sinhagad.find(a => a.id === submitted.body.id).level, 'Avoid route');
    assert.equal((await call(`/safety/admin/reports/${submitted.body.id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ status: 'resolved' }) })).status, 200);
    assert.deepEqual((await call('/safety/advisories/sinhagad')).body, []);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (existing) fs.writeFileSync(file, existing); else if (fs.existsSync(file)) fs.unlinkSync(file);
  }
});
