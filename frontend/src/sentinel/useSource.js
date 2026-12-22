import { useState, useEffect } from "react";
const cache = new Map();
export function requestSource(url, ttl) {
  for(const [key,row] of cache)if(Date.now()-row.at>=Math.max(row.ttl,9000))cache.delete(key);
  const previous = cache.get(url);
  if (previous && Date.now() - previous.at < ttl) return previous.promise;
  const at = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  const promise = fetch(url, { signal: controller.signal, cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) throw Error("Source unavailable");
      return { at, data: await response.json() };
    })
    .catch(error => {
      if (cache.get(url)?.promise === promise) cache.delete(url);
      throw error;
    })
    .finally(() => clearTimeout(timer));
  cache.set(url, { at, promise, ttl });
  return promise;
}
export function useSource(url, ttl, showError = false) {
  const [row, setRow] = useState(null);
  useEffect(() => {
    let active = true;
    let revision = 0;
    function refresh() {
      const current = ++revision;
      if (!url || !navigator.onLine) {
        setRow(null);
        return;
      }
      requestSource(url, ttl)
        .then((result) => {
          if (active && current === revision) setRow({ url, ...result });
        })
        .catch(() => {
          if (active && current === revision) setRow({ url, error: true });
        });
    }
    function reconnect() {
      cache.delete(url);
      refresh();
    }
    const retry = () => { if (url && !cache.has(url)) refresh(); };
    refresh();
    const timer = setInterval(refresh, ttl);
    const retryTimer = setInterval(retry, Math.min(30000, ttl));
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(retryTimer);
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", refresh);
    };
  }, [url, ttl]);
  if (row?.url !== url || (row.error && !showError)) return null;
  return row;
}
