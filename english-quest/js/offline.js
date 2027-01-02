/* 離線版 — the offline copy of the game (the teacher, 2026-12-13: 「這畫面上面做一個離線版的按鈕」).
   The 📥 離線版 button on the home page (index.html) saves every file of the six gates, the Final Gate, the opening show and
   the teachers' pages — and every clip of all six voices — into this browser (Cache Storage). The service worker (sw.js)
   answers from that copy whenever the network is down or slower than 4 s: a classroom computer that saved it once plays the
   whole day without internet, in the same browser, at the same address. When the site changes, a computer that saved the
   copy downloads the whole new version the next time it opens a page online, and keeps its old copy until that has worked
   (sw.js). The classroom edition (one file per classroom, tools/build_classroom.py) is another thing: it never goes online
   (the teacher, 2026-11-21).
   VERSION / BYTES / COUNT are written by `python3 tools/offline_version.py` (a fingerprint of every file of the copy; a new
   version is what makes the browsers fetch the new copy) — `python3 tools/offline_version.py --check` must say OK before
   pushing; it also fails when a page of the copy names a file that is not in these lists.
   Shared by sw.js (importScripts) and the home page: plain code, no page objects. */
(function (S) {
  "use strict";
  const VERSION = "a3a712d23f55", BYTES = 11200388, COUNT = 766; // OFFLINE-VERSION — written by tools/offline_version.py
  const PAGES = ["./", "index.html", "station.html", "control.html", "opening.html", "guide.html", "links.html", "credits.html", "teacher-cards.html", "quest-card.html", "practice.html"];
  const FILES = ["css/core.css", "ihc-mark.js", "js/content.js", "js/core.js", "js/art.js", "js/emblem.js", "js/art-body.js", "js/toys.js", "js/fx.js", "js/ollie3d.js", "js/campus3d.js", "js/puzzles.js", "js/scratch.js", "js/station.js", "js/control.js", "js/links.js", "js/practice.js", "js/offline.js", "js/games/g1-rescue.js", "js/games/g2-talk.js", "js/games/g3-tpr.js", "js/games/g4-monster.js", "js/games/g5-chant.js", "js/games/g6-story.js", "assets/audio/el-words.js", "assets/audio/ai-sentences.js", "assets/audio/voice-m.js", "assets/audio/voice-x.js", "assets/audio/toy-voice.js", "assets/audio/m-words.js", "assets/audio/m-sentences.js", "assets/audio/v-f2.js", "assets/audio/v-m2.js", "assets/audio/v-f3.js", "assets/audio/v-m3.js", "assets/audio/toy-words.js", "app.webmanifest", "assets/img/tucheng-emblem.svg", "assets/img/tucheng-emblem-192.png", "assets/img/tucheng-emblem-512.png", "assets/img/ollie-wave.png", "assets/img/ollie-cheer.png", "fonts/fredoka-latin-400-normal.woff2", "fonts/fredoka-latin-600-normal.woff2", "fonts/fredoka-latin-700-normal.woff2", "fonts/Fredoka-OFL.txt"];
  const VOICES = ["el-words", "ai-sentences", "m-words", "m-sentences", "v-f2", "v-m2", "v-f3", "v-m3", "toy-words"];
  const O = {
    version: VERSION, bytes: BYTES, count: COUNT,
    prefix: "tces-english-day-",            // every cache of this site starts so (sw.js deletes only its own old ones)
    cache: "tces-english-day-" + VERSION,
    mark: "offline-saved",                  // an entry of the cache: "this computer saved the whole copy" (when, how many files)
    core: PAGES.concat(FILES),
    voices: VOICES.map((v) => "assets/audio/" + v + ".json"),
    /** the address the copy downloads a file from: the same file, past the service worker and the browser's own cache */
    net(u) { return u + (u.indexOf("?") < 0 ? "?" : "&") + "offline-save=" + VERSION; },
    /** every file of the copy: the pages and their files, the voice lists, and every clip the lists name */
    async files(getJSON) {
      const out = this.core.concat(this.voices), seen = new Set(out);
      for (const v of this.voices) {
        const m = await getJSON(v);
        for (const k of Object.keys(m)) { const f = m[k] && m[k].file, u = f && "assets/audio/" + f; if (u && !seen.has(u)) { seen.add(u); out.push(u); } }
      }
      return out;
    },
    /** download `list` into `cache` (six at a time, three tries each); resolves to the files that could not be saved */
    async save(cache, list, onProgress) {
      const failed = [], N = list.length; let next = 0, done = 0;
      const one = async (u) => {
        for (let t = 0; t < 3; t++) {
          try {
            let r = await fetch(this.net(u), { cache: "no-cache" });
            if (r.ok) {
              // a response that came through a redirect may not answer a page load: keep only its contents
              if (r.redirected) r = new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
              await cache.put(u, r);
              return true;
            }
          } catch (e) { /* the network or the disk: try again */ }
          await new Promise((res) => setTimeout(res, 800 * (t + 1)));
        }
        return false;
      };
      const worker = async () => { while (next < N) { const u = list[next++]; if (!(await one(u))) failed.push(u); done++; if (onProgress) onProgress(done, N); } };
      await Promise.all([0, 1, 2, 3, 4, 5].map(worker));
      return failed;
    },
    /** the fingerprint of the copy in `cache` — made exactly as tools/offline_version.py makes VERSION from the files, so
        a copy is kept only when every one of its files is the one of this version (not, say, an old file that a server
        still gave out for some minutes after an update) */
    async fingerprint(cache, list) {
      const enc = new TextEncoder(), zero = new Uint8Array([0]), parts = [];
      for (const u of list.filter((x) => x !== "js/offline.js").sort()) {
        const r = await cache.match(u);
        if (!r) return "";
        parts.push(enc.encode(u), zero, new Uint8Array(await r.arrayBuffer()), zero);
      }
      const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      let o = 0;
      for (const p of parts) { all.set(p, o); o += p.length; }
      const h = new Uint8Array(await crypto.subtle.digest("SHA-256", all));
      return Array.from(h.slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
    }
  };
  S.TC_OFFLINE = O;
})(self);
