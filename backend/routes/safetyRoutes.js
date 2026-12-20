const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const router = express.Router();
const file = require('../runtimeData')('safety-reports.json');
const fortsDir = path.join(__dirname, '../data/forts');
const attempts = new Map();
const catalogueIds = new Set(require('../data/catalogue-report-ids.json'));
const { parseReport, processPhoto, publishable, publicReport, advisoryDto } = require('./report-submission');
const levels = ['Caution', 'Avoid route'];
const secret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

const read = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
const write = rows => {
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(rows, null, 2));
  fs.renameSync(temp, file);
};
const validFort = id => typeof id === 'string' && /^[a-z0-9_-]{1,80}$/.test(id) && (catalogueIds.has(id) || fs.existsSync(path.join(fortsDir, `${id}.json`)));
const admin = (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (jwt.verify(token, secret).scope !== 'safety-admin') throw Error('Invalid scope');
    next();
  } catch { res.status(401).json({ message: 'Administrator sign-in required' }); }
};

router.post('/admin/login', (req, res) => {
  const configured = process.env.ADMIN_PASSWORD;
  const supplied = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!configured) return res.status(503).json({ message: 'Set ADMIN_PASSWORD on the server to enable moderation' });
  const a = Buffer.from(supplied), b = Buffer.from(configured);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ message: 'Invalid credentials' });
  res.json({ token: jwt.sign({ scope: 'safety-admin' }, secret, { expiresIn: '2h' }) });
});

router.post('/reports', async (req, res) => {
  const now = Date.now();
  let payload;
  try { payload = parseReport(req.body, validFort, now); }
  catch (error) { return res.status(400).json({ message: error.message }); }

  const { photo, ...fields } = payload;
  const duplicate = rows => fields.clientReportId && rows.find(row => row.clientReportId === fields.clientReportId);
  const acknowledge = (report, status) => report.fortId === fields.fortId
    ? res.status(status).json({ id: report.id, status: 'pending', createdAt: report.createdAt, message: 'Report received for moderation.' })
    : res.status(409).json({ message: 'This submission reference is already in use.' });

  let rows = read();
  let existing = duplicate(rows);
  if (existing) return acknowledge(existing, 200);
  for (const [key, at] of attempts) if (now - at >= 30000) attempts.delete(key);
  if (attempts.has(req.ip)) return res.set('Retry-After', '30').status(429).json({ message: 'Please wait 30 seconds before another report.' });

  let image;
  if (photo !== undefined) {
    try { image = await processPhoto(photo); }
    catch (error) { return res.status(400).json({ message: error.message }); }
    rows = read();
    existing = duplicate(rows);
    if (existing) return acknowledge(existing, 200);
    if (Date.now() - (attempts.get(req.ip) || 0) < 30000) {
      return res.set('Retry-After', '30').status(429).json({ message: 'Please wait 30 seconds before another report.' });
    }
  }
  const report = { ...fields, photo: image, id: crypto.randomUUID(), createdAt: new Date(now).toISOString(), status: 'pending' };
  rows.push(report);
  write(rows);
  attempts.set(req.ip, Date.now());
  return acknowledge(report, 201);
});

router.get('/advisories', (req, res) => {
  const grouped = {};
  for (const report of read().filter(publicReport)) {
    (grouped[report.fortId] ||= []).push(advisoryDto(report));
  }
  res.json(grouped);
});

router.get('/advisories/:fortId', (req, res) => {
  if (!validFort(req.params.fortId)) return res.status(404).json({ message: 'Fort not found' });
  res.json(read().filter(r => r.fortId === req.params.fortId && publicReport(r))
    .map(advisoryDto));
});

router.get('/admin/reports', admin, (req, res) => res.json(read().reverse().map(({ photo, clientReportId, ...report }) => ({
  ...report, hasPhoto: !!photo,
}))));
router.get('/admin/reports/:id/photo', admin, (req, res) => {
  const report = read().find(row => row.id === req.params.id);
  if (!report?.photo) return res.status(404).json({ message: 'No report photo.' });
  res.set('Cache-Control', 'no-store').type('image/jpeg').send(Buffer.from(report.photo, 'base64'));
});
router.patch('/admin/reports/:id', admin, (req, res) => {
  const { status, level } = req.body || {};
  if (!['approved', 'rejected', 'resolved'].includes(status) || (status === 'approved' && level !== undefined && !levels.includes(level))) {
    return res.status(400).json({ message: 'Invalid moderation decision' });
  }
  const rows = read();
  const report = rows.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ message: 'Report not found' });
  if (status === 'approved' && publishable(report) && !levels.includes(level)) {
    return res.status(400).json({ message: 'Choose a public advisory level.' });
  }
  report.status = status;
  report.level = publicReport(report) ? level : undefined;
  report.reviewedAt = new Date().toISOString();
  write(rows);
  const { photo, clientReportId, ...reviewed } = report;
  res.json(reviewed);
});

module.exports = router;
module.exports.requireSafetyAdmin = admin;

module.exports.publishedForPlanning=()=>{const byFort={};for(const r of read())if(publicReport(r))(byFort[r.fortId] ||= []).push({level:r.level});return byFort;};
