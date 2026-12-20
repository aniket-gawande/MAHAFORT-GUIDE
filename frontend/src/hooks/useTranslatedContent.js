import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { normalizeLang } from '../i18n';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const STORAGE_PREFIX = 'mahafort_tr_v1:';
const MAX_LOCAL_ENTRIES = 40;

const memoryCache = new Map();

function fastHash(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(36)}_${h2.toString(36)}`;
}

function readLocalCache(key) {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && typeof parsed.data === 'object') {
      memoryCache.set(key, parsed.data);
      return parsed.data;
    }
  } catch {
    // Ignore storage errors (private mode / corrupted item)
  }
  return null;
}

function writeLocalCache(key, data) {
  memoryCache.set(key, data);
  try {
    const fullKey = STORAGE_PREFIX + key;
    const existingKeys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) existingKeys.push(k);
    }
    if (existingKeys.length >= MAX_LOCAL_ENTRIES) {
      const entries = existingKeys
        .map((k) => {
          try {
            const p = JSON.parse(window.localStorage.getItem(k) || '{}');
            return { k, ts: Number(p.ts) || 0 };
          } catch {
            return { k, ts: 0 };
          }
        })
        .sort((a, b) => a.ts - b.ts);
      const dropCount = entries.length - MAX_LOCAL_ENTRIES + 1;
      for (let i = 0; i < dropCount; i += 1) {
        window.localStorage.removeItem(entries[i].k);
      }
    }
    window.localStorage.setItem(fullKey, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore quota errors; in-memory cache still holds result
  }
}

export function useTranslatedContent(scope, content, rawLang) {
  const lang = normalizeLang(rawLang);
  const serialized = useMemo(
    () => (content && typeof content === 'object' ? JSON.stringify(content) : ''),
    [content]
  );
  const contentHash = useMemo(
    () => (serialized ? fastHash(serialized) : ''),
    [serialized]
  );
  const cacheKey = scope && contentHash ? `${lang}:${scope}:${contentHash}` : '';

  const [state, setState] = useState({
    key: '',
    data: null,
    loading: false,
    fallback: false,
    reason: null,
  });
  const [showOriginal, setShowOriginal] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const contentRef = useRef(content);
  contentRef.current = content;

  useEffect(() => {
    setShowOriginal(false);
  }, [lang, scope]);

  useEffect(() => {
    if (!contentRef.current || !cacheKey || lang === 'en') {
      setState({ key: cacheKey, data: null, loading: false, fallback: false, reason: null });
      return undefined;
    }

    if (retryCount === 0) {
      const hit = readLocalCache(cacheKey);
      if (hit) {
        setState({ key: cacheKey, data: hit, loading: false, fallback: false, reason: null });
        return undefined;
      }
    }

    const controller = new AbortController();
    setState({ key: cacheKey, data: null, loading: true, fallback: false, reason: null });

    fetch(`${API_BASE}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lang,
        scope,
        content: contentRef.current,
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((payload) => {
        if (controller.signal.aborted) return;
        if (payload?.translated && payload.content && typeof payload.content === 'object') {
          writeLocalCache(cacheKey, payload.content);
          setState({
            key: cacheKey,
            data: payload.content,
            loading: false,
            fallback: false,
            reason: null,
          });
        } else {
          setState({
            key: cacheKey,
            data: null,
            loading: false,
            fallback: true,
            reason: payload?.reason || 'upstream_error',
          });
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({
          key: cacheKey,
          data: null,
          loading: false,
          fallback: true,
          reason: 'network_error',
        });
      });

    return () => controller.abort();
  }, [lang, scope, cacheKey, retryCount]);

  const retry = useCallback(() => {
    setRetryCount((c) => c + 1);
  }, []);

  const isCurrent = state.key === cacheKey;
  const translatedData = lang !== 'en' && isCurrent && state.data ? state.data : null;
  const isTranslated = Boolean(translatedData);
  const effectiveData =
    isTranslated && !showOriginal ? translatedData : content;

  return {
    data: effectiveData,
    translatedData,
    loading: lang !== 'en' && isCurrent && state.loading,
    fallback: lang !== 'en' && isCurrent && state.fallback,
    isTranslated,
    showOriginal,
    setShowOriginal,
    retry,
    lang,
  };
}

export default useTranslatedContent;
