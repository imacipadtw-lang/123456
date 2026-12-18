/* ② 放到桌面 (the teacher, 2026-12-13: 「它也會自動放在桌面…讓他們老師能夠在離線的時候點桌面就能夠進去離線版」): the home
   page is an installable app (app.webmanifest), and the 📥 panel's ② asks the browser to install it once ① has saved the copy.
   No page can put a shortcut on the desktop or into the favourites by itself: Chrome on Windows makes the desktop shortcut
   when the person presses 「安裝」 in the browser's own window, Edge lists the app in edge://apps. A test browser can neither
   press that button nor show a desktop — this test checks everything up to it.
   usage: node tools/tests/install.js [port]     (about two minutes; its own web server on english-quest/, its own profiles)
     1. Chromium's own verdict (DevTools Page.getAppManifest / Page.getInstallabilityErrors, the full Chromium): the manifest
        has no error and the page is installable; its icons are the emblem as PNG of 192 and 512 px;
     2. the real offer: before ① the ② button is off ("先做完 ①"); after ① it turns on once the browser offers the install
        (beforeinstallprompt; the engagement wait switched off) and pressing it opens the browser's install window
        (prompt() stays pending: nobody presses 「安裝」 here);
     3. every message of ②, the browser's events played by the test: no offer yet → how to install by hand (Chrome / Edge);
        dismissed → "沒有安裝…F5"; prompt() failing → "沒有打開安裝視窗"; accepted + appinstalled → "✓ 安裝好了", remembered
        after a reload; Edge → the edge://apps way; inside the installed app (display-mode: standalone) → "✓ 這個視窗就是…",
        ② off; a browser that cannot install → "請用 Edge 或 Chrome";
     4. without a network (the server stops): the address the desktop icon opens (the manifest's start_url) shows the home page
        from the copy — six gates, the button green — and the manifest and both icons answer from the copy, unchanged. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "../../english-quest"), PORT = +process.argv[2] || 8783, base = `http://127.0.0.1:${PORT}`;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css", ".mp3": "audio/mpeg",
  ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, "app.webmanifest"), "utf8"));
let fails = 0; const line = (ok, what, more) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? "  " + more : ""}`); };

let srv = null;
function serve() {
  return new Promise((ok) => {
    srv = http.createServer((req, res) => {
      let rel = decodeURIComponent(req.url.split("?")[0].split("#")[0]).replace(/^\//, "");
      if (rel === "" || rel.endsWith("/")) rel += "index.html";
      const f = path.join(ROOT, rel);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("not found"); }
      const body = fs.readFileSync(f);
      res.writeHead(200, { "Content-Type": TYPES[path.extname(rel)] || "application/octet-stream", "Cache-Control": "no-cache", "Content-Length": body.length });
      res.end(body);
    }).listen(PORT, "127.0.0.1", ok);
  });
}
function stop() { return new Promise((ok) => { srv.close(() => ok()); srv.closeAllConnections(); srv = null; }); }

const desk = (p) => p.evaluate(() => { const b = document.getElementById("offlDesk"), m = document.getElementById("offlDeskMsg");
  return { on: !!b && !b.disabled && !b.hidden, hidden: !!b && b.hidden, msg: m ? m.textContent : "", k: m ? m.dataset.k || "" : "" }; });
async function saveCopy(p) { // ① in the panel, as the teacher does it; resolves to the message
  await p.click("#offlBtn"); await p.waitForTimeout(300); await p.click("#offlGo");
  await p.waitForFunction(() => /已存好|沒有存到|還沒有啟動|連不上|還是舊的/.test(document.getElementById("offlMsg").textContent), null, { timeout: 180000 }).catch(() => {});
  return p.evaluate(() => document.getElementById("offlMsg").textContent);
}
/** the browser's offer, played by the test: outcome "accepted" / "dismissed", or "throw" (prompt() fails) */
const offer = (p, outcome) => p.evaluate((outcome) => {
  const e = new Event("beforeinstallprompt", { cancelable: true });
  window.__prompted = 0;
  e.prompt = () => { window.__prompted++; return outcome === "throw" ? Promise.reject(new Error("no")) : Promise.resolve(); };
  e.userChoice = Promise.resolve({ outcome: outcome === "throw" ? "dismissed" : outcome, platform: "web" });
  window.dispatchEvent(e);
}, outcome);

(async () => {
  line(MAN.start_url === "./" && MAN.scope === "./" && MAN.display === "standalone" && MAN.name === "土城國小英語闖關" && MAN.short_name === MAN.name &&
    MAN.icons.map((i) => i.sizes).join() === "192x192,512x512", "app.webmanifest: start_url ./, standalone, the name 土城國小英語闖關, icons 192 and 512");
  await serve();

  /* ---------- 1, 2, 4: the full Chromium (its install machinery), the engagement wait switched off ---------- */
  let prof = fs.mkdtempSync(path.join(os.tmpdir(), "tc-install-"));
  let ctx = await chromium.launchPersistentContext(prof, { channel: "chromium", viewport: { width: 1366, height: 768 }, args: ["--bypass-app-banner-engagement-checks"] });
  await ctx.addInitScript(() => { // the real prompt(): only count the calls
    window.__prompted = 0;
    const P = window.BeforeInstallPromptEvent && BeforeInstallPromptEvent.prototype;
    if (P) { const f = P.prompt; P.prompt = function () { window.__prompted++; return f.apply(this, arguments); }; }
  });
  let p = await ctx.newPage(), bad = [];
  p.on("pageerror", (e) => bad.push(e.message.slice(0, 120)));
  await p.goto(base + "/"); await p.waitForTimeout(2500);
  const cdp = await ctx.newCDPSession(p);
  const man = await cdp.send("Page.getAppManifest").catch((e) => ({ errors: [{ message: e.message }] }));
  const inst = await cdp.send("Page.getInstallabilityErrors").catch((e) => ({ installabilityErrors: [{ errorId: e.message }] }));
  line(/app\.webmanifest$/.test(man.url || "") && !(man.errors || []).length, "Chromium reads app.webmanifest with no error", JSON.stringify(man.errors || []));
  line(!(inst.installabilityErrors || []).length, "Chromium: the home page is installable (no installability error)", JSON.stringify(inst.installabilityErrors || []));
  const icons = await p.evaluate(async (list) => Promise.all(list.map((i) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(`${im.naturalWidth}x${im.naturalHeight}`); im.onerror = () => ok("error"); im.src = i.src; }))), MAN.icons);
  const png = MAN.icons.every((i) => fs.readFileSync(path.join(ROOT, i.src)).slice(1, 4).toString() === "PNG");
  line(png && icons.join() === MAN.icons.map((i) => i.sizes).join(), "the icons are PNG of their sizes", icons.join(", "));
  await p.click("#offlBtn"); await p.waitForTimeout(400);
  let d = await desk(p);
  line(!d.on && /先做完 ①/.test(d.msg), "before ①: ② is off and says why", d.msg);
  await p.click("#offlX");
  const m1 = await saveCopy(p);
  line(/已存好/.test(m1), "① saved the copy", m1);
  let on = false; for (let i = 0; i < 60 && !on; i++) { d = await desk(p); on = d.on; if (!on) await p.waitForTimeout(500); }
  line(on && /按 ②/.test(d.msg), "after ① the browser offers the install and ② turns on", d.msg);
  if (on) {
    await p.click("#offlDesk"); await p.waitForTimeout(1500);
    const st = await p.evaluate(() => window.__prompted); d = await desk(p);
    line(st === 1 && !d.on && !/沒有打開/.test(d.msg), "② opens the browser's own install window (prompt() called once; 「安裝」 is the person's)", `prompt calls ${st}; ${d.msg}`);
  }
  line(!bad.length, "no script error on the home page", bad.slice(0, 3).join(" | "));
  await p.close();
  // 4. no network: the address of the desktop icon
  await stop();
  p = await ctx.newPage(); bad = [];
  p.on("pageerror", (e) => bad.push(e.message.slice(0, 120)));
  p.on("requestfailed", (r) => bad.push("failed: " + r.url().replace(base, "")));
  await p.goto(new URL(MAN.start_url, base + "/app.webmanifest").href).catch((e) => bad.push("load: " + e.message.slice(0, 80)));
  await p.waitForTimeout(2500);
  const home = await p.evaluate(() => ({ tiles: document.querySelectorAll("a.gate").length, s: document.getElementById("offlBtn").dataset.s || "" }));
  const same = await p.evaluate(async (list) => { const out = []; for (const u of list) { try { const r = await fetch(u); out.push(r.ok ? Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer())).slice(0, 6)).join(".") : "status " + r.status); } catch (e) { out.push("failed"); } } return out; },
    ["app.webmanifest"].concat(MAN.icons.map((i) => i.src)));
  const want = ["app.webmanifest"].concat(MAN.icons.map((i) => i.src)).map((u) => Array.from(require("crypto").createHash("sha256").update(fs.readFileSync(path.join(ROOT, u))).digest().slice(0, 6)).join("."));
  line(home.tiles === 6 && home.s === "ok" && !bad.length, "no network: the desktop icon's address (start_url) opens the home page from the copy", JSON.stringify(home) + (bad.length ? " | " + bad.slice(0, 3).join(" | ") : ""));
  line(same.join() === want.join(), "no network: the manifest and both icons answer from the copy, unchanged", same.join(", "));
  await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });

  /* ---------- 3. every message of ②: the browser's events played by the test (headless shell: no real offer) ---------- */
  await serve();
  prof = fs.mkdtempSync(path.join(os.tmpdir(), "tc-install-"));
  ctx = await chromium.launchPersistentContext(prof, { viewport: { width: 1366, height: 768 } });
  p = await ctx.newPage(); bad = [];
  p.on("pageerror", (e) => bad.push(e.message.slice(0, 120)));
  await p.goto(base + "/"); await p.waitForTimeout(2000);
  line(/已存好/.test(await saveCopy(p)), "(① saved in the second browser)");
  d = await desk(p);
  line(!d.on && /請稍等/.test(d.msg) && /網址列右邊的「安裝」圖示/.test(d.msg), "Chrome, no offer yet: ② waits and says how to install by hand", d.msg);
  await offer(p, "dismissed"); d = await desk(p);
  line(d.on && /按 ②/.test(d.msg), "the offer turns ② on", d.msg);
  await p.click("#offlDesk"); await p.waitForTimeout(500); d = await desk(p);
  line(!d.on && /沒有安裝/.test(d.msg) && /F5/.test(d.msg) && (await p.evaluate(() => window.__prompted)) === 1, "dismissed: ② says to press F5 and ② again", d.msg);
  await offer(p, "throw"); await p.click("#offlDesk"); await p.waitForTimeout(500); d = await desk(p);
  line(/沒有打開安裝視窗/.test(d.msg) && d.k === "bad", "prompt() failing: ② says so", d.msg);
  await offer(p, "accepted"); await p.click("#offlDesk"); await p.waitForTimeout(500);
  await p.evaluate(() => window.dispatchEvent(new Event("appinstalled"))); await p.waitForTimeout(200); d = await desk(p);
  const flag = await p.evaluate(() => localStorage.getItem("tc_app_desk"));
  line(/✓ 安裝好了/.test(d.msg) && /桌面上有校徽圖示「土城國小英語闖關」/.test(d.msg) && d.k === "ok" && !!flag, "accepted + installed: ✓ and the desktop icon's name; remembered", d.msg);
  await p.reload(); await p.waitForTimeout(1500); await p.click("#offlBtn"); await p.waitForTimeout(600); d = await desk(p);
  line(!d.on && /✓ 這台電腦已經安裝好了/.test(d.msg), "after a reload: ✓ already installed", d.msg);
  line(!bad.length, "no script error while playing ②", bad.slice(0, 3).join(" | "));
  await p.close();
  // Edge
  p = await ctx.newPage(); bad = [];
  p.on("pageerror", (e) => bad.push(e.message.slice(0, 120)));
  await p.addInitScript(() => { localStorage.removeItem("tc_app_desk"); Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0" }); });
  await p.goto(base + "/"); await p.waitForTimeout(1500); await p.click("#offlBtn"); await p.waitForTimeout(600); d = await desk(p);
  line(/請稍等/.test(d.msg) && /「⋯」→「應用程式」/.test(d.msg) && /將本網站安裝為應用程式/.test(d.msg), "Edge, no offer yet: Edge's own way by hand", d.msg);
  await offer(p, "accepted"); await p.click("#offlDesk"); await p.waitForTimeout(400);
  await p.evaluate(() => window.dispatchEvent(new Event("appinstalled"))); await p.waitForTimeout(200); d = await desk(p);
  line(/✓ 安裝好了/.test(d.msg) && /edge:\/\/apps/.test(d.msg) && /建立桌面捷徑/.test(d.msg), "Edge, installed: where to make the desktop shortcut", d.msg);
  line(!bad.length, "no script error (Edge)", bad.slice(0, 3).join(" | "));
  await p.close();
  // inside the installed app's own window
  p = await ctx.newPage(); bad = [];
  p.on("pageerror", (e) => bad.push(e.message.slice(0, 120)));
  await p.addInitScript(() => { const mm = window.matchMedia.bind(window), no = () => {};
    window.matchMedia = (q) => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, onchange: null, addEventListener: no, removeEventListener: no, addListener: no, removeListener: no, dispatchEvent: () => false } : mm(q); });
  await p.goto(base + "/"); await p.waitForTimeout(1500); await p.click("#offlBtn"); await p.waitForTimeout(600);
  await offer(p, "accepted"); d = await desk(p);
  line(!d.on && /✓ 這個視窗就是「土城國小英語闖關」應用程式/.test(d.msg), "inside the installed app: ✓ and ② off (even with an offer)", d.msg);
  line(!bad.length, "no script error (installed app)", bad.slice(0, 3).join(" | "));
  await p.close();
  // a browser that cannot install
  p = await ctx.newPage(); bad = [];
  p.on("pageerror", (e) => bad.push(e.message.slice(0, 120)));
  await p.addInitScript(() => { localStorage.removeItem("tc_app_desk"); for (const o of [window, Window.prototype, EventTarget.prototype]) { try { delete o.onbeforeinstallprompt; } catch (e) {} } });
  await p.goto(base + "/"); await p.waitForTimeout(1500); await p.click("#offlBtn"); await p.waitForTimeout(600); d = await desk(p);
  const gone = await p.evaluate(() => !("onbeforeinstallprompt" in window));
  line(gone && /這個瀏覽器不能放到桌面/.test(d.msg) && /Edge 或 Chrome/.test(d.msg), "a browser that cannot install: use Edge or Chrome", gone ? d.msg : "(the test could not hide the install event)");
  await p.close();
  await ctx.close(); fs.rmSync(prof, { recursive: true, force: true }); await stop();

  console.log(fails ? `FAIL  ${fails} check(s) failed` : "OK  ② 放到桌面: installable, offered after ①, every message right, and the desktop icon's address works without a network");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("FAIL", e.stack || e.message); process.exit(1); });
