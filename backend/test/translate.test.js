const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  validatePayload,
  matchesShape,
  collectUniqueStrings,
  applyTranslationMap,
  translateContent,
} = require('../services/translationService');

function withTempCache(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mahafort-tr-test-'));
  const prevDir = process.env.TRANSLATION_CACHE_DIR;
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.TRANSLATION_CACHE_DIR = dir;
  return Promise.resolve()
    .then(() => fn(dir))
    .finally(() => {
      if (prevDir === undefined) delete process.env.TRANSLATION_CACHE_DIR;
      else process.env.TRANSLATION_CACHE_DIR = prevDir;
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
      fs.rmSync(dir, { recursive: true, force: true });
    });
}

test('validatePayload accepts valid structured fort content and rejects invalid inputs', () => {
  assert.equal(
    validatePayload({
      title: 'Raigad Fort',
      timeline: [{ year: '1674', title: 'Coronation', desc: 'Crowned Chhatrapati.' }],
      available: true,
    }),
    null
  );
  assert.ok(validatePayload(null));
  assert.ok(validatePayload(['not-an-object']));
  assert.ok(validatePayload({ onlyBool: true }));
  assert.ok(validatePayload({ a: { b: { c: { d: { e: { f: 'too deep' } } } } } }));
  assert.ok(validatePayload({ text: 'x'.repeat(4001) }));
});

test('matchesShape enforces exact keys, array lengths, and primitive invariants', () => {
  const orig = {
    title: 'Raigad',
    items: [{ label: 'Built', flag: true, count: 2 }],
    empty: null,
  };
  assert.equal(
    matchesShape(orig, {
      title: 'रायगड',
      items: [{ label: 'बांधले', flag: true, count: 2 }],
      empty: null,
    }),
    true
  );
  assert.equal(
    matchesShape(orig, { title: 'रायगड', items: [], empty: null }),
    false
  );
  assert.equal(
    matchesShape(orig, {
      title: 'रायगड',
      items: [{ label: 'बांधले', flag: false, count: 2 }],
      empty: null,
    }),
    false
  );
});

test('translateContent passes through English untouched', async () => {
  await withTempCache(async () => {
    const content = { title: 'Sinhagad Fort' };
    const result = await translateContent({ lang: 'en', scope: 'fort:sinhagad', content });
    assert.equal(result.translated, false);
    assert.equal(result.fallback, false);
    assert.deepEqual(result.content, content);
  });
});

test('translateContent returns graceful fallback when GEMINI_API_KEY is missing', async () => {
  await withTempCache(async () => {
    delete process.env.GEMINI_API_KEY;
    const content = { title: 'Raigad Fort', desc: 'Capital of Swarajya.' };
    const result = await translateContent({ lang: 'mr', scope: 'fort:raigad', content });
    assert.equal(result.translated, false);
    assert.equal(result.fallback, true);
    assert.equal(result.reason, 'unconfigured');
    assert.deepEqual(result.content, content);
  });
});

test('translateContent caches valid translation atomically and deduplicates in-flight calls', async () => {
  await withTempCache(async (dir) => {
    let calls = 0;
    const content = {
      title: 'Raigad Fort',
      desc: 'Capital of Chhatrapati Shivaji Maharaj.',
      mustSee: true,
    };
    const fakeGenerator = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 25));
      return JSON.stringify({
        title: 'रायगड किल्ला',
        desc: 'छत्रपती शिवाजी महाराजांची राजधानी.',
        mustSee: true,
      });
    };

    const [first, second] = await Promise.all([
      translateContent({ lang: 'mr', scope: 'fort:raigad', content, generator: fakeGenerator }),
      translateContent({ lang: 'mr', scope: 'fort:raigad', content, generator: fakeGenerator }),
    ]);

    assert.equal(calls, 1);
    assert.equal(first.translated, true);
    assert.equal(first.cached, false);
    assert.equal(second.content.title, 'रायगड किल्ला');
    assert.ok(fs.readdirSync(dir).some((f) => f.startsWith('mr_') && f.endsWith('.json')));

    const third = await translateContent({
      lang: 'mr',
      scope: 'fort:raigad',
      content,
      generator: fakeGenerator,
    });
    assert.equal(calls, 1);
    assert.equal(third.translated, true);
    assert.equal(third.cached, true);
    assert.equal(third.content.desc, 'छत्रपती शिवाजी महाराजांची राजधानी.');
  });
});

test('collectUniqueStrings and applyTranslationMap deduplicate and preserve structure', () => {
  const input = {
    a: 'Veg',
    b: '1674',
    c: 'Veg',
    list: [{ title: 'Raigad', mustSee: true }, { title: 'Rajgad', mustSee: false }],
  };
  const unique = collectUniqueStrings(input);
  assert.deepEqual(unique, ['Veg', 'Raigad', 'Rajgad']);
  const out = applyTranslationMap(
    input,
    new Map([
      ['Veg', 'शाकाहारी'],
      ['Raigad', 'रायगड'],
      ['Rajgad', 'राजगड'],
    ])
  );
  assert.deepEqual(out, {
    a: 'शाकाहारी',
    b: '1674',
    c: 'शाकाहारी',
    list: [{ title: 'रायगड', mustSee: true }, { title: 'राजगड', mustSee: false }],
  });
});

test('translateContent rejects shape mismatch and does not cache corrupted output', async () => {
  await withTempCache(async (dir) => {
    const content = { title: 'Pratapgad Fort', desc: 'Historic battle site.' };
    const badGenerator = async () => '```json\n{"title": "प्रतापगड किल्ला"}\n```';

    const result = await translateContent({
      lang: 'mr',
      scope: 'fort:pratapgad',
      content,
      generator: badGenerator,
    });

    assert.equal(result.translated, false);
    assert.equal(result.fallback, true);
    assert.equal(result.reason, 'shape_mismatch');
    assert.deepEqual(result.content, content);
    assert.equal(fs.readdirSync(dir).length, 0);
  });
});
