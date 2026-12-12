/* Surg Reels service worker.
   Everything is network-first with a cache fallback (shell falls back after 3 s).
   After any successful index.json fetch, every topic it lists is cached, so the whole
   deck works offline after one online visit. Bump VERSION when shell files change. */
const VERSION = 'v3';
const CACHE = `surg-reels-${VERSION}`;
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    await cacheTopics(c);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function cacheTopics(c, res) {
  try {
    const r = res || await fetch('index.json', { cache: 'no-cache' });
    if (!r.ok) return;
    if (!res) await c.put('index.json', r.clone());
    const idx = await r.json();
    await Promise.all(idx.topics.map(async t => {
      const url = `topics/${t.id}.json`;
      if (!(await c.match(url))) {
        const tr = await fetch(url);
        if (tr.ok) await c.put(url, tr);
      }
    }));
  } catch { /* offline: try again next time */ }
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  if (url.pathname.endsWith('.json')) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(e.request, { cache: 'no-cache' });
        if (r.ok) {
          await c.put(e.request, r.clone());
          if (url.pathname.endsWith('/index.json')) e.waitUntil(cacheTopics(c, r.clone()));
        }
        return r;
      } catch {
        return (await c.match(e.request, { ignoreSearch: true })) || new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } });
      }
    })());
    return;
  }

  // Shell: network-first (fresh when online), cache when offline or the network takes >3 s.
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    const timeout = new Promise(res => setTimeout(() => res(null), 3000));
    try {
      const r = await Promise.race([net, timeout]);
      if (r) return r;
    } catch { /* offline */ }
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await net; } catch { return (await c.match('index.html')) || Response.error(); }
  })());
});
