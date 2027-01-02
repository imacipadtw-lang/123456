/* 沒有網路時也能打開：第一次打開就把網頁和常用句語音存進手機。有網路時一律先拿最新的網頁。 */
const V = 'talk-2';
self.window = self; importScripts('phrases.js');
const CLIPS = PHRASES.flatMap(g => g.list.map(p => 'audio/' + p[0] + '.mp3'));
const PAGE = ['./', 'index.html', 'talk.js', 'phrases.js', 'app.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V); await c.addAll(PAGE);
  await Promise.all(CLIPS.map(f => c.add(f).catch(() => {})));
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('talk-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.mp3$/.test(u.pathname)) return e.respondWith(clip(e.request, u));
  e.respondWith((async () => { const c = await caches.open(V);
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok && !u.search) c.put(e.request, r.clone()); return r; }
    catch (x) { return await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()); } })());
});
/* iPhone 播聲音會用「分段」的方式要檔案，要照它要的範圍回覆才播得出來 */
async function clip(req, u) {
  const c = await caches.open(V); let r = await c.match(u.pathname);
  if (!r) { try { const n = await fetch(u.pathname); if (!n.ok) return n; await c.put(u.pathname, n.clone()); r = n; } catch (x) { return Response.error(); } }
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || ''); if (!m) return r;
  const b = await r.arrayBuffer(), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  if (a > z) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${b.byteLength}` } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': String(z - a + 1) } });
}
