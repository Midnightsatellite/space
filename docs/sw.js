// Space Explorer service worker: lets the installed app work without internet.
// - Pages and live data (.html, .json): fetched fresh from the internet first, the saved copy is used only when offline.
// - Code (.js): the saved copy is used at once and quietly refreshed in the background, so updates arrive on the next visit.
// - Pictures, 3D models, voices: the saved copy is used first, so the app starts fast and works offline.
// - "Save for offline" in Settings asks this worker to download the whole core pack (offline-list.json) in one go.
const CACHE = 'ms-space-v2';   // renamed 21 Dec 2026 so every browser drops the old saved copies at once
const MAX_ITEMS = 900;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('ms-space')) await caches.delete(k);
  await self.clients.claim();
})()));

const fresh = u => u.pathname.endsWith('/') || /\.(html|json|webmanifest)$/.test(u.pathname);

async function put(req, res) {
  if (!res || !res.ok || res.status !== 200 || res.type !== 'basic') return;
  const c = await caches.open(CACHE);
  await c.put(req, res);
  const keys = await c.keys();
  if (keys.length > MAX_ITEMS) for (const k of keys.slice(0, keys.length - MAX_ITEMS)) await c.delete(k);
}

async function networkFirst(req) {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const res = await fetch(req, { signal: ctl.signal }); clearTimeout(t);
    put(req, res.clone()); return res;
  } catch (e) {
    const c = await caches.open(CACHE);
    return (await c.match(req)) || (req.mode === 'navigate' ? (await c.match('./')) || (await c.match('index.html')) : null) || Response.error();
  }
}

// code files (.js, .css): answer from the saved copy at once, and refresh it in the background,
// so a file changed without a new ?v= number still updates on the next visit
async function staleWhileRevalidate(req, e) {
  const hit = await caches.match(req);
  const net = fetch(req).then(res => { put(req, res.clone()); return res; }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || Response.error();
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  put(req, res.clone());
  return res;
}

// Safari asks for sound files in pieces ("Range"); answer those from the saved copy too.
async function ranged(req) {
  const hit = await caches.match(req.url);
  if (!hit) return fetch(req);
  const buf = await hit.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let start = m && m[1] ? +m[1] : 0, end = m && m[2] ? +m[2] : size - 1;
  if (!m || !m[1]) start = m && m[2] ? Math.max(0, size - +m[2]) : 0;
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': hit.headers.get('Content-Type') || 'audio/mp4', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;            // live data from other sites, YouTube, log-in: always online
  if (r.headers.has('range')) return e.respondWith(ranged(r));
  if (r.mode === 'navigate' || fresh(u)) return e.respondWith(networkFirst(r));
  if (/\.(js|mjs|css|wasm)$/.test(u.pathname)) return e.respondWith(staleWhileRevalidate(r, e));
  e.respondWith(cacheFirst(r));
});

// "Save for offline": download the whole list, reporting progress back to the page.
self.addEventListener('message', e => {
  if (e.data?.type !== 'precache') return;
  const files = e.data.files || [], who = e.source;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE); let done = 0, failed = 0;
    const next = async () => {
      while (files.length) {
        const f = files.shift();
        try { if (!(await c.match(f))) { const res = await fetch(f, { cache: 'no-cache' }); if (res.ok) await c.put(f, res); else failed++; } }
        catch { failed++; }
        done++; who?.postMessage({ type: 'precache-progress', done, failed });
      }
    };
    await Promise.all([next(), next(), next(), next()]);
    who?.postMessage({ type: 'precache-done', done, failed });
  })());
});
