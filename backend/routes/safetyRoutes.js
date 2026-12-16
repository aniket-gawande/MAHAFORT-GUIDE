const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const router = express.Router();
const file = path.join(__dirname, '../data/safety-reports.json');
const fortsDir = path.join(__dirname, '../data/forts');
const attempts = new Map();
const kinds = ['Trail obstruction', 'Slippery terrain', 'Weather', 'Wildlife', 'Other'];
const levels = ['Caution', 'Avoid route'];
const secret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

const read = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
const write = rows => {
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(rows, null, 2));
  fs.renameSync(temp, file);
};
const validFort = id => /^[a-z0-9_-]+$/.test(id) && fs.existsSync(path.join(fortsDir, `${id}.json`));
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

router.post('/reports', (req, res) => {
  const { fortId, kind, description } = req.body || {};
  if (!validFort(fortId) || !kinds.includes(kind) || typeof description !== 'string' || description.trim().length < 15 || description.length > 1000) {
    return res.status(400).json({ message: 'Choose a fort and hazard type; describe the observation in 15–1000 characters.' });
  }
  const ip = req.ip;
  const now = Date.now();
  if (now - (attempts.get(ip) || 0) < 30000) return res.status(429).json({ message: 'Please wait 30 seconds before another report.' });
  attempts.set(ip, now);
  const rows = read();
  const report = { id: crypto.randomUUID(), fortId, kind, description: description.trim(), createdAt: new Date().toISOString(), status: 'pending' };
  rows.push(report);
  write(rows);
  res.status(201).json({ id: report.id, status: report.status, message: 'Report submitted for review. It is not a public advisory yet.' });
});

router.get('/advisories', (req, res) => {
  const grouped = {};
  for (const report of read().filter(row => row.status === 'approved')) {
    (grouped[report.fortId] ||= []).push({ id: report.id, kind: report.kind, description: report.description, level: report.level, reviewedAt: report.reviewedAt });
  }
  res.json(grouped);
});

router.get('/advisories/:fortId', (req, res) => {
  if (!validFort(req.params.fortId)) return res.status(404).json({ message: 'Fort not found' });
  res.json(read().filter(r => r.fortId === req.params.fortId && r.status === 'approved')
    .map(({ id, kind, description, level, reviewedAt }) => ({ id, kind, description, level, reviewedAt })));
});

router.get('/admin/reports', admin, (req, res) => res.json(read().slice().reverse()));
router.patch('/admin/reports/:id', admin, (req, res) => {
  const { status, level } = req.body || {};
  if (!['approved', 'rejected', 'resolved'].includes(status) || (status === 'approved' && !levels.includes(level))) {
    return res.status(400).json({ message: 'Invalid moderation decision' });
  }
  const rows = read();
  const report = rows.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ message: 'Report not found' });
  report.status = status;
  report.level = status === 'approved' ? level : undefined;
  report.reviewedAt = new Date().toISOString();
  write(rows);
  res.json(report);
});

module.exports = router;
module.exports.requireSafetyAdmin = admin;

module.exports.publishedForPlanning=()=>{const byFort={};for(const r of read())if(r.status==='approved')(byFort[r.fortId] ||= []).push({level:r.level});return byFort;};
