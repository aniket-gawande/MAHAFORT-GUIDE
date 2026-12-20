const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const sharp = require('sharp');

test('guest feedback with photo is idempotent, privately reviewed, and never an advisory', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mahafort-report-test-'));
  process.env.RAILWAY_VOLUME_MOUNT_PATH = directory;
  process.env.ADMIN_PASSWORD = 'test-only-password';
  const app = require('express')();
  app.use('/safety', require('express').json({ limit: '220kb' }), require('../routes/safetyRoutes'));
  const server = app.listen(0);
  const base = 'http://127.0.0.1:' + server.address().port + '/safety';
  const call = (url, method, body, token) => fetch(base + url, {
    method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
  });
  try {
    const jpeg = await sharp({ create: { width: 48, height: 32, channels: 3, background: '#cb7a30' } }).jpeg().toBuffer();
    const report = {
      fortId: 'rajgad', clientReportId: randomUUID(), submissionType: 'feedback', kind: 'Incorrect fort info',
      description: 'The history section has a duplicated sentence.', affectedSection: 'History',
      photo: 'data:image/jpeg;base64,' + jpeg.toString('base64'),
    };
    assert.equal((await call('/reports', 'POST', { ...report, photo: 'data:image/jpeg;base64,AAAA' })).status, 400);
    const results = await Promise.all([call('/reports', 'POST', report), call('/reports', 'POST', report)]);
    assert.deepEqual(results.map(result => result.status).sort(), [200, 201]);
    const [first, second] = await Promise.all(results.map(result => result.json()));
    assert.equal(first.id, second.id);
    const photoPath = '/admin/reports/' + first.id + '/photo';
    assert.equal((await call(photoPath)).status, 401);

    const login = await call('/admin/login', 'POST', { password: 'test-only-password' });
    assert.equal(login.status, 200);
    const { token } = await login.json();
    const records = await (await call('/admin/reports', 'GET', null, token)).json();
    assert.equal(records.length, 1);
    assert.equal(records[0].affectedSection, 'History');
    assert.equal(records[0].hasPhoto, true);
    assert.equal(records[0].photo, undefined);
    assert.equal(records[0].clientReportId, undefined);
    const attachment = await call(photoPath, 'GET', null, token);
    assert.match(attachment.headers.get('content-type'), /^image\/jpeg/);
    assert.equal(attachment.headers.get('cache-control'), 'no-store');
    assert.equal((await sharp(Buffer.from(await attachment.arrayBuffer())).metadata()).width, 48);
    assert.equal((await call('/admin/reports/' + first.id, 'PATCH', { status: 'approved' }, token)).status, 200);
    assert.deepEqual(await (await call('/advisories/rajgad')).json(), []);
    assert.deepEqual(await (await call('/advisories')).json(), {});
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (fs.existsSync(path.join(directory, 'safety-reports.json'))) fs.unlinkSync(path.join(directory, 'safety-reports.json'));
    fs.rmdirSync(directory);
  }
});
