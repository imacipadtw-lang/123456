/* The home page must show the six gates — and nothing else to tap but the three level buttons — on ONE screen with
   nothing cut off or shortened, at every screen shape. The copyright line (the school's name and telephone) must be there in
   full, under the gates, inside the screen, and it is plain text: no telephone link.   usage: node tools/tests/home-fit.js [url of index.html] [screenshot prefix] */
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
      const cp = document.querySelector(".copy"), cq = cp && cp.getBoundingClientRect(), gq = document.querySelector("#gates").getBoundingClientRect();
      const copy = !cp ? "missing" : cp.textContent.replace(/\s+/g, "") !== "©南投縣草屯鎮土城國民小學著作權所有電話：(049)255-2024" ? "wrong text"
        : cq.left < -0.5 || cq.right > vw + 0.5 || cq.bottom > vh + 0.5 ? "outside the screen" : cq.top < gq.bottom - 0.5 ? "over the gates"
        : [...cp.querySelectorAll("span")].some((s) => { const q = s.getBoundingClientRect(); return q.left < cq.left - 0.5 || q.right > cq.right + 0.5 || q.width < 1; }) ? "text sticks out" : "";
      const copyFont = cp ? Math.round(parseFloat(getComputedStyle(cp).fontSize) * 10) / 10 : 0, tel = document.querySelectorAll('a[href^="tel:"]').length;
      return { tiles: tiles.length, links: document.querySelectorAll("a[href]:not(.flag-link)").length, flags: document.querySelectorAll("a.flag-link").length, cut, clipped, minFont: Math.round(minFont), scroll: document.documentElement.scrollHeight > vh + 1 || document.documentElement.scrollWidth > vw + 1, lvCut: lv, heroCut: hero.right > vw + 0.5, textCut, copy, copyFont, tel };
    });
    const ok = r.tiles === 6 && r.links === 6 && !r.cut && !r.clipped && !r.scroll && !r.lvCut && !r.heroCut && !r.textCut && !r.copy && !r.tel && !errs.length;
    if (!ok) bad++;
    console.log((ok ? "ok   " : "FAIL ") + w + "x" + h + " " + JSON.stringify(r) + (errs.length ? " " + errs[0] : ""));
    if (process.argv[3] && (w === 1920 || w === 390 || w === 1366)) await p.screenshot({ path: process.argv[3] + "-" + w + ".png" });
    await p.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
