/* The home page must show the six gates — and nothing else to tap but the three level buttons and the 📥 離線版 button
   (the teacher, 2026-12-13) — on ONE screen with nothing cut off or shortened, at every screen shape. The 離線版 button lies
   on nothing else, and its panel fits the screen without scrolling, its ✕ 關閉 in sight.
   usage: node tools/tests/home-fit.js [url of index.html] [screenshot prefix] */
const { chromium } = require("playwright");
(async () => {
  const url = process.argv[2] || "http://localhost:8767/index.html";
  const sizes = [[1920, 1080], [1366, 768], [1280, 720], [3840, 2160], [1024, 768], [2560, 1080], [390, 844], [412, 915], [360, 640], [768, 1024], [820, 1180], [600, 960], [844, 390], [1180, 820]];
  const b = await chromium.launch();
  let bad = 0;
  for (const [w, h] of sizes) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url);
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const tiles = Array.from(document.querySelectorAll("a.gate"));
      const vw = innerWidth, vh = innerHeight;
      let cut = 0, clipped = 0, minFont = 99;
      for (const t of tiles) {
        const q = t.getBoundingClientRect();
        if (q.width < vw * 0.12 || q.height < vh * 0.07) cut++; // a tile that is hidden or tiny is as bad as one that is cut off
        if (q.left < -0.5 || q.top < -0.5 || q.right > vw + 0.5 || q.bottom > vh + 0.5) cut++;
        // nothing inside a tile may stick out of it
        for (const c of t.querySelectorAll("h2,.zh,.go,.top,.bdg")) { const cq = c.getBoundingClientRect(); if (cq.bottom > q.bottom + 1 || cq.right > q.right + 1 || cq.top < q.top - 1) clipped++; }
        const fs = parseFloat(getComputedStyle(t.querySelector("h2")).fontSize); if (fs < minFont) minFont = fs;
      }
      const lv = Array.from(document.querySelectorAll("#lvHome button")).some((x) => { const q = x.getBoundingClientRect(); return q.right > vw + 0.5 || q.bottom > vh + 0.5; });
      // every piece of text must be fully inside the screen and not shortened with "…"
      let textCut = 0;
      for (const el of document.querySelectorAll(".hero h1, .hero h1 span, .hero .sch, #lvHome b, #lvHome i, a.gate .th, a.gate h2, a.gate .zh")) { const q = el.getBoundingClientRect(); if (q.right > vw + 0.5 || q.bottom > vh + 0.5 || el.scrollWidth > el.clientWidth + 1) textCut++; }
      const hero = document.querySelector(".hero").getBoundingClientRect();
      // the caption under the campus must not lie on the model (the teacher, 2026-12-04: 「字體擋住了」)
      const cv = document.querySelector("#campus canvas"), cap = document.querySelector("#campus .cap");
      const capOver = !!(cv && cap) && cap.getBoundingClientRect().top < cv.getBoundingClientRect().bottom - 0.5;
      // the 離線版 button: on the screen, its words whole, lying on nothing else that shows or can be tapped
      const ob = document.getElementById("offlBtn"), oq = ob ? ob.getBoundingClientRect() : null;
      const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      let offl = !ob ? "missing" : oq.width < 20 || oq.height < 16 || oq.left < -0.5 || oq.top < -0.5 || oq.right > vw + 0.5 || oq.bottom > vh + 0.5 ? "off the screen" : "";
      if (ob && !offl) for (const el of ob.querySelectorAll("b,i")) if (el.offsetWidth && el.scrollWidth > el.clientWidth + 1) offl = "its words are cut";
      if (ob && !offl) for (const el of document.querySelectorAll(".hero .sch, .hero h1, #lvHome button, a.gate, .coin3d, #o canvas, #campus canvas")) if (el.offsetWidth && meet(oq, el.getBoundingClientRect())) offl = "it lies on " + (el.id || el.className || el.tagName);
      return { tiles: tiles.length, links: document.querySelectorAll("a[href]:not(.flag-link)").length, flags: document.querySelectorAll("a.flag-link").length, cut, clipped, minFont: Math.round(minFont), scroll: document.documentElement.scrollHeight > vh + 1 || document.documentElement.scrollWidth > vw + 1, lvCut: lv, heroCut: hero.right > vw + 0.5, textCut, capOver, offl };
    });
    // the panel of the 離線版 button: it opens, fits the screen without scrolling, and closes with its ✕ 關閉
    await p.click("#offlBtn").catch(() => {}); await p.waitForTimeout(300);
    r.panel = await p.evaluate(() => {
      const ov = document.getElementById("offlOv"), c = document.querySelector(".offl-card"), x = document.getElementById("offlX");
      if (!ov || ov.hidden || !c) return "did not open";
      const q = c.getBoundingClientRect(), xq = x.getBoundingClientRect();
      if (q.top < -0.5 || q.left < -0.5 || q.bottom > innerHeight + 0.5 || q.right > innerWidth + 0.5) return "off the screen";
      if (c.scrollHeight > c.clientHeight + 1) return "it scrolls";
      if (xq.top < q.top || xq.bottom > q.bottom || xq.right > q.right + 0.5) return "✕ out of sight";
      return "";
    });
    if (process.argv[3] && (w === 1920 || w === 390 || w === 1366)) await p.screenshot({ path: process.argv[3] + "-panel-" + w + ".png" });
    await p.click("#offlX").catch(() => {}); await p.waitForTimeout(200);
    if (!r.panel && !(await p.evaluate(() => document.getElementById("offlOv").hidden))) r.panel = "✕ 關閉 did not close it";
    const ok = r.tiles === 6 && r.links === 6 && !r.cut && !r.clipped && !r.scroll && !r.lvCut && !r.heroCut && !r.textCut && !r.capOver && !r.offl && !r.panel && !errs.length;
    if (!ok) bad++;
    console.log((ok ? "ok   " : "FAIL ") + w + "x" + h + " " + JSON.stringify(r) + (errs.length ? " " + errs[0] : ""));
    if (process.argv[3] && (w === 1920 || w === 390 || w === 1366)) await p.screenshot({ path: process.argv[3] + "-" + w + ".png" });
    await p.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
