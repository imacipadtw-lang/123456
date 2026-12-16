/* Offline cache for event day. 115.11.21: network first (the newest version shows at once when online); only when the
   network fails or takes over 4 s is the cached copy used.
   2026-12-13 (the teacher: 「這畫面上面做一個離線版的按鈕」): the 📥 離線版 button on the home page saves the WHOLE game into
   the cache — every page and file, and every clip of all six voices (the lists: js/offline.js). On a computer that did, a
   new version of the site downloads the whole new copy before it takes over; if that fails, the install fails and the old
   copy stays (the browser tries again at a later visit) — a complete copy is never swapped for a broken one.
   Every other visitor gets, as before, the pages and Ollie's own voice set. Only this site's own old caches are deleted. */
importScripts("js/offline.js?v=aa842a595d1b"); // OFFLINE-VERSION: the address changes with every version (tools/offline_version.py), so a browser never takes an old list from its own cache
const O = self.TC_OFFLINE, CACHE = O.cache;
const getJSON = (u) => fetch(O.net(u), { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
/** did this computer save the whole copy of an earlier version? */
async function savedBefore() {
  for (const k of await caches.keys()) if (k !== CACHE && k.startsWith(O.prefix) && (await (await caches.open(k)).match(O.mark))) return true;
  return false;
}
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    if (await c.match(O.mark)) return; // the button has already saved this very version
    if (await savedBefore()) { // the whole new copy, or nothing
      const list = await O.files(getJSON), failed = await O.save(c, list);
      if (failed.length) throw new Error("offline copy: " + failed.length + " files could not be downloaded");
      if ((await O.fingerprint(c, list)) !== O.version) throw new Error("offline copy: the files are not all of version " + O.version + " yet");
      await c.put(O.mark, new Response(JSON.stringify({ at: Date.now(), version: O.version, files: list.length, by: "update" }), { headers: { "Content-Type": "application/json" } }));
      return;
    }
    await c.addAll(O.core.map((u) => new Request(u, { cache: "no-cache" }))).catch(() => {});
    // the pronunciation clips of Ollie's own voice set, and the words the toys say
    for (const v of ["assets/audio/el-words.json", "assets/audio/ai-sentences.json", "assets/audio/toy-words.json"]) {
      try { const m = await getJSON(v); await c.addAll(Object.values(m).map((a) => "assets/audio/" + a.file)); } catch (err) {}
    }
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // only our own caches (this address is shared with the other pages of the same GitHub account)
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith(O.prefix)) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // never touch Google Sheet sync or other sites
  if (u.searchParams.has("offline-save")) return; // the 離線版 button's own downloads go straight to the network
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    // a fresh answer is kept for later — but never mixed into a saved whole copy (that one is replaced only whole, at install)
    const keep = (r) => c.match(O.mark).then((m) => { if (!m) return c.put(e.request, r); }).catch(() => {});
    const net = fetch(e.request, { cache: "no-cache" }).then((r) => { if (r && r.status === 200 && r.type === "basic") keep(r.clone()); return r; }).catch(() => null);
    const slow = new Promise((res) => setTimeout(() => res("slow"), 4000));
    const first = await Promise.race([net, slow]);
    if (first && first !== "slow") return first;
    const hit = (await c.match(e.request, { ignoreSearch: true })) || (await caches.match(e.request, { ignoreSearch: true })); // (a copy saved by a page that already had the next version)
    return hit || (await net) || new Response("offline", { status: 503 });
  })());
});
