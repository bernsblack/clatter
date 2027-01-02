// Each version has its own cache, filled completely before it takes over, so files from two versions never mix.
// The page itself comes from the network when it answers quickly, so updates show at once; otherwise from cache.
const V = 15;
const CACHE = 'clatter-v' + V, FONTS = 'clatter-fonts';
const CODE = ["kits/dice/dice.css", "kits/dominoes/dominoes.css", "kits/cards/cards.css", "games/five-dice/five-dice.css", "games/greedy-goat/greedy-goat.css", "shared/shell.css", "shared/hand.css", "games/trains/trains.css", "games/eights/eights.css", "games/hearts/hearts.css", "shared/version.js", "shared/core.js", "shared/hand.js", "shared/bots.js", "shared/rounds.js", "kits/dice/dice.js", "kits/dominoes/dominoes.js", "kits/cards/cards.js", "games/five-dice/five-dice.js", "games/greedy-goat/greedy-goat.js", "games/trains/trains.js", "games/eights/eights.js", "games/hearts/hearts.js", "shared/boot.js"];
const CORE = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', ...CODE.map(f => `./${f}?v=${V}`)];
const isFont = url => /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);

async function saveFonts(page) {
  const cache = await caches.open(FONTS);
  const href = page.match(/https:\/\/fonts\.googleapis\.com[^"]+/)[0].replace(/&amp;/g, '&');
  if (await cache.match(href)) return;
  const res = await fetch(href);
  const files = [...new Set((await res.clone().text()).match(/https:\/\/fonts\.gstatic\.com[^)]+/g) || [])];
  await Promise.allSettled(files.map(f => cache.add(f)));
  await cache.put(href, res);
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  await saveFonts(await (await cache.match('./')).text()).catch(() => {}); // the games still work with fallback fonts
  await self.skipWaiting();
})()));

// Other apps on the same github.io address share this storage, so only clear our own caches
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('clatter-') && k !== CACHE && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), font = isFont(url);
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !font) || url.pathname.endsWith('/version.json')) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request, from = () => caches.open(font ? FONTS : CACHE);
  const fresh = async () => {
    const res = await fetch(e.request, font ? undefined : { cache: 'no-cache' });
    if (res.ok && !page) { const copy = res.clone(); e.waitUntil(from().then(c => c.put(key, copy))); }
    return res;
  };
  const saved = async () => (await from()).match(key);
  if (!page) return e.respondWith(saved().then(hit => hit || fresh()));
  const net = fresh();
  const quick = Promise.race([net, new Promise((_, no) => setTimeout(no, 2500))]);
  e.respondWith(quick.then(r => (r.ok ? r : Promise.reject())).catch(async () => (await saved()) || net));
});
