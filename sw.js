// The page itself comes from the network when it answers quickly, so updates show at once; otherwise from cache.
const CACHE = 'clatter-v1';
const CORE = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const isFont = url => /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);

async function saveFonts(cache) {
  const page = await (await cache.match('./')).text();
  const href = page.match(/https:\/\/fonts\.googleapis\.com[^"]+/)[0].replace(/&amp;/g, '&');
  const res = await fetch(href);
  await cache.put(href, res.clone());
  const files = [...new Set((await res.text()).match(/https:\/\/fonts\.gstatic\.com[^)]+/g) || [])];
  await Promise.allSettled(files.map(f => cache.add(f)));
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  await saveFonts(cache).catch(() => {}); // the game still works with fallback fonts
  await self.skipWaiting();
})()));

// Other apps on the same github.io address share this storage, so only clear our own caches
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('clatter-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !isFont(url)) || url.pathname.endsWith('/version.json')) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const fresh = caches.open(CACHE).then(async cache => {
    const res = await fetch(e.request, isFont(url) ? undefined : { cache: 'no-cache' });
    if (res.ok) await cache.put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  const saved = caches.open(CACHE).then(c => c.match(key));
  const quick = Promise.race([fresh, new Promise((_, no) => setTimeout(no, 2500))]);
  e.respondWith(e.request.mode === 'navigate'
    ? quick.then(r => (r.ok ? r : Promise.reject())).catch(async () => (await saved) || fresh)
    : saved.then(hit => hit || fresh));
});
