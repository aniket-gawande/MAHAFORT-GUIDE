import { useState, useEffect } from "react";
const cache = new Map();
function request(url, ttl) {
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
    .finally(() => clearTimeout(timer));
  cache.set(url, { at, promise });
  return promise;
}
export function useSource(url, ttl) {
  const [row, setRow] = useState(null);
  useEffect(() => {
    let active = true;
    function refresh() {
      if (!url || !navigator.onLine) {
        setRow(null);
        return;
      }
      request(url, ttl)
        .then((result) => {
          if (active) setRow({ url, ...result });
        })
        .catch(() => {
          if (active) setRow(null);
        });
    }
    function reconnect() {
      cache.delete(url);
      refresh();
    }
    refresh();
    const timer = setInterval(refresh, ttl);
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", refresh);
    };
  }, [url, ttl]);
  return row?.url === url ? row : null;
}
