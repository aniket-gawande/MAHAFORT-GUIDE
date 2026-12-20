const express = require('express');
const {
  SUPPORTED_TARGET_LANGS,
  VALID_SCOPE,
  validatePayload,
  buildCacheHash,
  readCache,
  matchesShape,
  translateContent,
} = require('../services/translationService');

const router = express.Router();
const ipLimits = new Map();
const MAX_UNCACHED_PER_MIN = 30;

function checkRateLimit(req) {
  const now = Date.now();
  for (const [k, v] of ipLimits) {
    if (v.until < now) ipLimits.delete(k);
  }
  const key = req.ip || 'unknown';
  const entry = ipLimits.get(key) || { until: now + 60000, count: 0 };
  ipLimits.set(key, entry);
  if (entry.count >= MAX_UNCACHED_PER_MIN) {
    return false;
  }
  entry.count += 1;
  return true;
}

router.post('/', async (req, res) => {
  const { lang, scope, content } = req.body || {};

  if (lang === 'en') {
    const err = validatePayload(content);
    if (err) return res.status(400).json({ error: err });
    return res.json({
      translated: false,
      cached: false,
      fallback: false,
      lang: 'en',
      content,
    });
  }

  if (typeof lang !== 'string' || !SUPPORTED_TARGET_LANGS.has(lang)) {
    return res.status(400).json({ error: 'lang must be one of: en, mr, hi.' });
  }

  if (typeof scope !== 'string' || !VALID_SCOPE.test(scope)) {
    return res.status(400).json({ error: 'scope must be 1-80 alphanumeric/colon/underscore/dash characters.' });
  }

  const payloadError = validatePayload(content);
  if (payloadError) {
    return res.status(400).json({ error: payloadError });
  }

  // Serve cached translations without burning per-IP rate limit quota
  const hash = buildCacheHash(lang, scope, content);
  const cached = readCache(lang, hash);
  if (cached && matchesShape(content, cached)) {
    res.set('Cache-Control', 'public, max-age=86400');
    return res.json({
      translated: true,
      cached: true,
      fallback: false,
      lang,
      content: cached,
    });
  }

  if (!checkRateLimit(req)) {
    return res.status(429).json({
      error: 'Too many translation requests. Please wait a minute and try again.',
    });
  }

  const result = await translateContent({ lang, scope, content });
  res.set(
    'Cache-Control',
    result.translated ? 'public, max-age=86400' : 'no-store'
  );
  return res.json(result);
});

module.exports = router;
