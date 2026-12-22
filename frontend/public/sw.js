/* MahaFort app shell only. Map tiles, weather and API responses are never cached here. */
const CACHE = 'mahafort-shell-v7';
const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope).pathname;

async function warmShell() {
  const cache = await caches.open(CACHE);
  const page = await fetch(shell, { cache: 'no-store' });
  if (!page.ok) throw new Error('App shell unavailable');

  const manifest = await fetch(new URL('asset-manifest.json', scope), { cache: 'no-store' });
  if (!manifest.ok) throw new Error('Asset list unavailable');
  const files = Object.values((await manifest.json()).files || {})
    .filter(value => typeof value === 'string' && /\.(js|css)$/.test(value));
  const dossierFonts = ['PlayfairDisplay-Bold.ttf', 'NotoSans-Regular.ttf', 'NotoSans-Bold.ttf', 'NotoSansDevanagari-Regular.ttf']
    .map(name => new URL('fonts/' + name, scope).pathname);
  await Promise.all([...files, ...dossierFonts].map(url => cache.add(url)));
  await cache.put(shell, page);
  await Promise.allSettled(['manifest.json', 'logo192.png', 'logo512.png'].map(name => cache.add(new URL(name, scope).pathname)));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    await warmShell();
    await self.skipWaiting();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'WARM_SHELL') event.waitUntil(warmShell().catch(() => {}));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('mahafort-shell-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.open(CACHE)).match(shell)));
    return;
  }
  if (!/\.(js|css|png|ico|ttf)$/.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  })());
});
