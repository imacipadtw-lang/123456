/* 📥 離線版 (the teacher, 2026-12-13: 「這畫面上面做一個離線版的按鈕」): the home page's button saves the whole game into the
   browser; with the network gone the game still plays from that copy, and an update replaces the copy only whole.
   usage: node tools/tests/offline.js [port]        (about ten minutes; runs its OWN web server on english-quest/, so that it
   can take the network away by stopping it, and a browser profile of its own)
     1. online, nothing saved: the button says so; the panel → 存到這台電腦 → 100 %; the button turns green; every file of
        the copy is in the cache and its fingerprint is this version's;
     2. the server stops (no network): the home page, every gate (each played to the stamp at one level, two gates at
        each level, 高年級 with 🔊 so the model voices play), the Final Gate, the opening show and the teachers' pages load and play with no
        request that fails, no clip that fails, no computer voice; every file of the copy answers;
     3. an update (the server gives one changed file and the version that goes with it): the browser takes the new copy
        whole and drops the old one; offline again, the new file answers;
     4. an update that is not complete yet (a server that still gives the OLD file under the new version): the install
        fails, the copy of step 3 stays and answers offline; the button is yellow and its own save refuses the mixed copy;
     5. an update with a clip missing (404): the install fails, the copy of step 3 stays and answers offline. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "../../english-quest"), PORT = +process.argv[2] || 8781, base = `http://127.0.0.1:${PORT}`;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css", ".mp3": "audio/mpeg",
  ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };
global.self = {}; require(path.join(ROOT, "js/offline.js")); const O = self.TC_OFFLINE;
const disk = (u) => fs.readFileSync(path.join(ROOT, u === "./" ? "index.html" : u));
let fails = 0; const line = (ok, what, more) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? "  " + more : ""}`); };

const ext = new Set(); // other sites a page asked for while there was no network
/* ---- a web server whose files the test can change, break, or switch off ---- */
let srv = null, over = {}, missing = new Set();
function serve() {
  return new Promise((ok) => {
    srv = http.createServer((req, res) => {
      let rel = decodeURIComponent(req.url.split("?")[0].split("#")[0]).replace(/^\//, "");
      if (rel === "" || rel.endsWith("/")) rel += "index.html";
      const f = path.join(ROOT, rel);
      if (missing.has(rel) || (!over[rel] && (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()))) { res.writeHead(404); return res.end("not found"); }
      const body = over[rel] || fs.readFileSync(f);
      res.writeHead(200, { "Content-Type": TYPES[path.extname(rel)] || "application/octet-stream", "Cache-Control": "no-cache", "Content-Length": body.length });
      res.end(body);
    }).listen(PORT, "127.0.0.1", ok);
  });
}
function stop() { return new Promise((ok) => { srv.close(() => ok()); srv.closeAllConnections(); srv = null; }); }

/* ---- the copy's list and fingerprint, made here the way tools/offline_version.py makes them ---- */
let LIST = null;
async function list() { return LIST || (LIST = await O.files(async (v) => JSON.parse(disk(v)))); }
async function fingerprint(files) {
  const h = crypto.createHash("sha256");
  for (const u of (await list()).filter((x) => x !== "js/offline.js").sort()) { h.update(u); h.update(Buffer.from([0])); h.update(files[u === "./" ? "index.html" : u] || disk(u)); h.update(Buffer.from([0])); }
  return h.digest("hex").slice(0, 12);
}
/** the server gives `files` (changed files) and `version` as the site's version */
function release(files, version) {
  over = Object.assign({}, files);
  over["js/offline.js"] = Buffer.from(disk("js/offline.js").toString().replace(/const VERSION = "[0-9a-f]+"/, `const VERSION = "${version}"`));
  over["sw.js"] = Buffer.from(disk("sw.js").toString().replace(/offline\.js\?v=[0-9a-f]+/, `offline.js?v=${version}`));
}

(async () => {
  if (O.version === "0") { console.log("FAIL js/offline.js has no version: run python3 tools/offline_version.py"); process.exit(1); }
  const real = await fingerprint({});
  line(real === O.version, "the fingerprint of the files is the version in js/offline.js", `${real} / ${O.version}`);
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "tc-offline-"));
  await serve();
  const ctx = await chromium.launchPersistentContext(prof, { viewport: { width: 1366, height: 768 }, args: ["--autoplay-policy=no-user-gesture-required"] });
  await ctx.addInitScript(() => {
    // every clip that plays or fails, and every line a computer voice would read (there must be none)
    window.__au = { ok: 0, err: [] };
    const P = HTMLMediaElement.prototype, play = P.play;
    P.play = function () { if (!this.__w) { this.__w = 1; this.addEventListener("ended", () => window.__au.ok++); this.addEventListener("error", () => window.__au.err.push(this.currentSrc || this.src)); } return play.apply(this, arguments); };
    window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [{ name: "Fake US English", lang: "en-US" }], cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 300); } } }); } catch (e) {}
  });
  /** open a page and keep what goes wrong on it */
  async function open(url) {
    const p = await ctx.newPage(), bad = [];
    p.on("pageerror", (e) => bad.push("error: " + e.message.slice(0, 120)));
    // (another site — the practice book's Google font — is not part of the copy: offline the page uses a font of the computer)
    p.on("requestfailed", (r) => { if (r.url().startsWith(base)) bad.push("failed: " + r.url().replace(base, "") + " " + ((r.failure() || {}).errorText || "")); else ext.add(new URL(r.url()).host); });
    p.on("response", (r) => { if (r.status() >= 400) bad.push(r.status() + ": " + r.url().replace(base, "")); });
    await p.goto(url).catch((e) => bad.push("load: " + e.message.slice(0, 80)));
    return { p, bad };
  }
  const caches = (p) => p.evaluate(async (O) => { const out = {}; for (const k of await caches.keys()) if (k.startsWith(O.prefix)) out[k] = !!(await (await caches.open(k)).match(O.mark)); return out; }, { prefix: O.prefix, mark: O.mark });
  const button = (p) => p.evaluate(() => ({ s: document.getElementById("offlBtn").dataset.s || "", sub: document.getElementById("offlSub").textContent, msg: document.getElementById("offlMsg").textContent }));
  /** every file of the copy answers (through the service worker) with its own contents */
  async function everyFile(p, files) {
    const L = await list();
    const got = await p.evaluate(async (L) => { const out = {}; for (const u of L) { try { const r = await fetch(u); out[u] = r.ok ? Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer())).slice(0, 8)).join(",") : "status " + r.status; } catch (e) { out[u] = "failed"; } } return out; }, L);
    const want = (u) => Array.from(crypto.createHash("sha256").update((files || {})[u === "./" ? "index.html" : u] || disk(u)).digest().slice(0, 8)).join(",");
    return L.filter((u) => u !== "js/offline.js" && got[u] !== want(u));
  }

  /* ---------- 1. online: save ---------- */
  let { p, bad } = await open(base + "/index.html");
  await p.waitForTimeout(2500);
  let b0 = await button(p);
  line(!b0.s && /沒網路也能玩/.test(b0.sub), "before saving the button is not green", JSON.stringify(b0));
  await p.click("#offlBtn"); await p.waitForTimeout(400);
  const panel = await p.evaluate(() => { const q = document.querySelector(".offl-card").getBoundingClientRect(); return !document.getElementById("offlOv").hidden && q.top >= 0 && q.bottom <= innerHeight; });
  line(panel, "the panel opens and fits the screen");
  const t0 = Date.now(); await p.click("#offlGo");
  await p.waitForFunction(() => /已存好|沒有存到|還沒有啟動|連不上|還是舊的/.test(document.getElementById("offlMsg").textContent), null, { timeout: 180000 }).catch(() => {});
  b0 = await button(p);
  line(b0.s === "ok" && /已存好/.test(b0.msg) && /這台已存好/.test(b0.sub), `the button saved the copy (${((Date.now() - t0) / 1000).toFixed(1)} s) and turned green`, b0.msg);
  let cs = await caches(p);
  line(cs[O.cache] === true && Object.keys(cs).length === 1, "one cache, of this version, with the mark", JSON.stringify(cs));
  line(!bad.length, "no failed request on the home page while saving", bad.slice(0, 3).join(" | "));
  await p.close();

  /* ---------- 2. no network: play from the copy ---------- */
  await stop();
  ({ p, bad } = await open(base + "/index.html")); await p.waitForTimeout(2500);
  const home = await p.evaluate(() => ({ tiles: document.querySelectorAll("a.gate").length, canvas: !!document.querySelector("#campus canvas"), s: document.getElementById("offlBtn").dataset.s || "" }));
  line(home.tiles === 6 && home.s === "ok" && !bad.length, "offline: the home page (six gates, the button green)", JSON.stringify(home) + (bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""));
  let wrong = await everyFile(p);
  line(!wrong.length, `offline: every file of the copy answers with its own contents (${(await list()).length} files)`, wrong.slice(0, 4).join(", "));
  await p.close();
  for (const [g, L] of [[1, 3], [2, 1], [3, 2], [4, 3], [5, 1], [6, 2]]) {
    ({ p, bad } = await open(`${base}/station.html?gate=${g}&lv=${L}&t=0`)); await p.waitForTimeout(1200);
    await p.click("#startBtn", { force: true }).catch(() => bad.push("no START")); await p.waitForTimeout(700);
    const t1 = Date.now(); let done = false, last = "", hear = 0;
    while (Date.now() - t1 < 300000) {
      const st = await p.evaluate(() => ({ stamp: !!document.querySelector(".overlay .stamp"), k: (document.querySelector("#talk.show #kLine") || {}).innerText || "" }));
      if (st.stamp) { done = true; break; }
      if (st.k && st.k !== last) { last = st.k;
        if (L === 3) { const ok = await p.$('.pick-btn[data-ok="1"]'); if (ok) await ok.click().catch(() => {}); await p.waitForTimeout(500); await p.keyboard.press("h"); hear++; await p.waitForTimeout(2600); } }
      await p.keyboard.press("Enter"); await p.waitForTimeout(350);
    }
    const au = await p.evaluate(() => ({ ok: window.__au.ok, err: window.__au.err, tts: [...new Set(window.__tts)] }));
    line(done && !bad.length && !au.err.length && au.ok > 0 && !au.tts.length, `offline: gate ${g} level ${L} played to the stamp from the copy`,
      `${Math.round((Date.now() - t1) / 1000)} s, ${au.ok} clips played${hear ? ", 🔊 " + hear + "×" : ""}${au.err.length ? " | clips failed: " + au.err.slice(0, 3).join(", ") : ""}${au.tts.length ? " | computer voice: " + au.tts.join(" / ") : ""}${bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""}`);
    await p.close();
  }
  ({ p, bad } = await open(base + "/control.html")); await p.waitForTimeout(1200);
  await p.click("#startBtn", { force: true }).catch(() => bad.push("no START"));
  let asked = false; for (let i = 0; i < 60 && !asked; i++) { asked = await p.evaluate(() => !!document.querySelector("#talk.show")); if (!asked) await p.waitForTimeout(400); }
  if (asked) { await p.waitForTimeout(1500); await p.keyboard.press("Enter"); await p.waitForTimeout(4000); }
  let au = await p.evaluate(() => ({ ok: window.__au.ok, err: window.__au.err }));
  line(asked && !bad.length && !au.err.length, "offline: the Final Gate (START, the last line, ✓)", `${au.ok} clips played${bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""}`);
  await p.close();
  ({ p, bad } = await open(base + "/opening.html")); await p.waitForTimeout(1200);
  for (let i = 0; i < 5; i++) { await p.click("#next", { force: true }).catch(() => {}); await p.waitForTimeout(3000); }
  au = await p.evaluate(() => ({ ok: window.__au.ok, err: window.__au.err }));
  line(!bad.length && !au.err.length, "offline: the opening show (five slides)", `${au.ok} clips played${bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""}`);
  await p.close();
  for (const pg of ["guide.html", "links.html", "credits.html", "teacher-cards.html", "quest-card.html", "practice.html"]) {
    ({ p, bad } = await open(base + "/" + pg)); await p.waitForTimeout(1500);
    line(!bad.length, "offline: " + pg, bad.slice(0, 3).join(" | ")); await p.close();
  }

  /* ---------- 3. an update: the new copy whole, the old one dropped ---------- */
  const v2files = { "credits.html": Buffer.concat([disk("credits.html"), Buffer.from("\n<!-- offline test: version 2 -->\n")]) };
  const v2 = await fingerprint(v2files); release(v2files, v2); await serve();
  ({ p, bad } = await open(base + "/index.html")); await p.waitForTimeout(1500);
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}));
  let ok3 = false; for (let i = 0; i < 120 && !ok3; i++) { cs = await caches(p); ok3 = Object.keys(cs).length === 1 && cs[O.prefix + v2] === true; if (!ok3) await p.waitForTimeout(1000); }
  line(ok3, "an update: the browser took the whole new copy and dropped the old one", JSON.stringify(cs));
  await p.reload(); await p.waitForTimeout(2000); b0 = await button(p);
  line(b0.s === "ok", "after the update the button is green again", JSON.stringify(b0));
  await p.close(); await stop();
  ({ p, bad } = await open(base + "/index.html")); await p.waitForTimeout(2000);
  wrong = await everyFile(p, v2files);
  line(!wrong.length && !bad.length, "offline after the update: every file is the new one", wrong.slice(0, 4).join(", ") + (bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""));
  await p.close();

  /* ---------- 4. an update that is not complete yet (the old file under the new version): nothing changes ---------- */
  const v3files = { "credits.html": Buffer.concat([disk("credits.html"), Buffer.from("\n<!-- offline test: version 3 -->\n")]) };
  const v3 = await fingerprint(v3files); release(v2files, v3); await serve(); // version 3 announced, version 2's file still given out
  ({ p, bad } = await open(base + "/index.html")); await p.waitForTimeout(1500);
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}));
  let settled = false; for (let i = 0; i < 90 && !settled; i++) { await p.waitForTimeout(1000); settled = await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r && !r.installing && !r.waiting)); }
  await p.waitForTimeout(2000); cs = await caches(p);
  line(settled && cs[O.prefix + v2] === true && !cs[O.prefix + v3], "a mixed update: the install failed and the copy of version 2 stays", JSON.stringify(cs));
  await p.reload(); await p.waitForTimeout(2000); b0 = await button(p);
  line(b0.s === "old" && /有新版/.test(b0.sub), "the button is yellow: a newer version exists", JSON.stringify(b0));
  await p.click("#offlBtn"); await p.waitForTimeout(300); await p.click("#offlGo");
  await p.waitForFunction(() => /已存好|沒有存到|還沒有啟動|連不上|還是舊的/.test(document.getElementById("offlMsg").textContent), null, { timeout: 180000 }).catch(() => {});
  b0 = await button(p); cs = await caches(p);
  line(/還是舊的/.test(b0.msg) && !cs[O.prefix + v3], "the button's own save refuses the mixed copy", b0.msg);
  await p.close(); await stop();
  ({ p, bad } = await open(base + "/index.html")); await p.waitForTimeout(2000);
  wrong = await everyFile(p, v2files);
  line(!wrong.length && !bad.length, "offline after the mixed update: version 2 answers, whole", wrong.slice(0, 4).join(", ") + (bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""));
  await p.close();

  /* ---------- 5. an update with a clip missing: nothing changes ---------- */
  const v4 = await fingerprint(v3files); release(v3files, v4); missing = new Set([(await list()).find((u) => /^assets\/audio\/v\//.test(u))]); await serve();
  ({ p, bad } = await open(base + "/index.html")); await p.waitForTimeout(1500);
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}));
  settled = false; for (let i = 0; i < 90 && !settled; i++) { await p.waitForTimeout(1000); settled = await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r && !r.installing && !r.waiting)); }
  await p.waitForTimeout(2000); cs = await caches(p);
  line(settled && cs[O.prefix + v2] === true && !cs[O.prefix + v4], "an update with a clip missing: the install failed and version 2 stays", JSON.stringify(cs) + " (missing: " + [...missing][0] + ")");
  await p.close(); await stop();
  ({ p, bad } = await open(`${base}/station.html?gate=5&lv=2&t=0`)); await p.waitForTimeout(1500);
  wrong = await everyFile(p, v2files);
  line(!wrong.length && !bad.length, "offline after the broken update: version 2 answers, whole", wrong.slice(0, 4).join(", ") + (bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""));
  await p.close();

  if (ext.size) console.log("note: offline, pages also asked other sites (not part of the copy): " + [...ext].join(", "));
  await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });
  console.log(fails ? `FAIL  ${fails} check(s) failed` : "OK  the offline copy saves, plays without a network, and is replaced only whole");
  process.exit(fails ? 1 : 0);
})().catch(async (e) => { console.log("FAIL", e.stack || e.message); process.exit(1); });
