import en from './locales/en.json';
import mr from './locales/mr.json';
import hi from './locales/hi.json';

const flattenKeys = (obj, prefix = '') =>
  Object.entries(obj).reduce((acc, [key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(acc, flattenKeys(value, fullKey));
    } else {
      acc[fullKey] = value;
    }
    return acc;
  }, {});

const extractPlaceholders = (text) =>
  [...String(text).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

describe('i18n locale dictionaries', () => {
  const enMap = flattenKeys(en);
  const enKeys = Object.keys(enMap).sort();

  test.each([
    ['Marathi (mr)', mr],
    ['Hindi (hi)', hi],
  ])('%s has 100% key parity, non-empty values, and matching placeholders', (_name, dict) => {
    const targetMap = flattenKeys(dict);
    const targetKeys = Object.keys(targetMap).sort();

    expect(targetKeys).toEqual(enKeys);

    enKeys.forEach((key) => {
      const value = targetMap[key];
      expect(typeof value).toBe('string');
      expect(value.trim().length).toBeGreaterThan(0);
      expect(extractPlaceholders(value)).toEqual(extractPlaceholders(enMap[key]));
    });
  });
});

