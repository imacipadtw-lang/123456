/* Three questions per visit (the principal, 2026-12-18: 「把時間限制去除，但是每個人要闖三題，然後三題要從十幾題隨機挑出來」
   「每三題一張刮刮卡…4-6題題目要不一樣 7-9題也不一樣」 — TC.deal in js/core.js).
   usage: node tools/tests/deck.js <base> [classroom dir]   GATES=1,2 LEVELS=2 VISITS=3 JOBS=3 in front to choose
   Opens every gate × level as a new computer (its settings as the migration leaves them: no clock, three per visit) and plays
   VISITS visits in a row — the teacher presses ✓ (Enter) for every answer; the scratch card must stay shut through Enter and ⏭
   (only a finger opens it — the robot then scratches it with the mouse); Enter on the stamp, then START again.  Checks:
   the clock says 「每人 3 題」, every visit is dealt three cards and reaches the scratch card and the stamp, no review game,
   no page error, the cards of three visits in a row are all different (低年級 gates 5–6 have only seven cards: no card
   that the visit before had), and 中年級: every dealt sentence was really in the question bar. */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const base = process.argv[2] || "http://127.0.0.1:8770", room = process.argv[3];
const GATES = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), LEVELS = (process.env.LEVELS || "1,2,3").split(",").map(Number);
const VISITS = +process.env.VISITS || 3, JOBS = +process.env.JOBS || 3;
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
function roomFile(g) { const f = fs.readdirSync(room).find((x) => new RegExp(`第${g}關|^gate${g}-`).test(x) && /\.html$/.test(x)); return "file://" + path.resolve(room, f); }

async function play(b, g, L) {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/favicon|ERR_|Failed to load resource/.test(m.text()) && errs.push("console: " + m.text().slice(0, 120)));
  await p.addInitScript(() => {
    window.__deals = []; window.__xr = 0;
    const hook = () => {
      if (!window.TC || !TC.deal || TC.__hooked) return; TC.__hooked = 1;
      const d = TC.deal; TC.deal = function () { const r = d.apply(this, arguments); window.__deals.push(r); return r; };
      const x = TC.extraRound; if (x) TC.extraRound = function () { window.__xr++; return x.apply(this, arguments); };
    };
    document.addEventListener("DOMContentLoaded", hook); window.addEventListener("load", hook);
  });
  const url = room ? roomFile(g) + `?lv=${L}` : `${base}/station.html?gate=${g}&lv=${L}`;
  await p.goto(url); await p.waitForTimeout(900);
  await p.evaluate(() => { if (!TC.__hooked) { const d = TC.deal; TC.__hooked = 1; TC.deal = function () { const r = d.apply(this, arguments); window.__deals.push(r); return r; }; const x = TC.extraRound; if (x) TC.extraRound = function () { window.__xr++; return x.apply(this, arguments); }; } });
  const clock = await p.evaluate(() => (document.querySelector("#clock") || {}).textContent || "");
  const visits = [], bad = [];
  if (!/每人 3 題/.test(clock)) bad.push(`clock says "${clock}"`);
  for (let v = 0; v < VISITS; v++) {
    await p.waitForSelector("#startBtn", { state: "visible", timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(1500);
    await p.click("#startBtn", { force: true }).catch(() => bad.push(`visit ${v + 1}: no START`));
    await p.waitForTimeout(700);
    const t0 = Date.now(), bar = new Set(); let scratch = false, stamp = false;
    while (Date.now() - t0 < 240000) {
      const st = await p.evaluate(() => ({ stamp: !!document.querySelector(".overlay .stamp"), sc: !!document.querySelector(".sc-ov"),
        k: (document.querySelector("#talk.show #kLine") || {}).innerText || "", ans: [...document.querySelectorAll(".pz .ans, .pz [data-say]")].map((e) => e.getAttribute("data-say") || e.innerText).join(" | ") }));
      if (st.k) bar.add(st.k.replace(/\s+/g, " ")); if (st.ans) bar.add(st.ans);
      if (st.sc && !scratch) { // only a finger opens the card (2026-12-18): Enter and ⏭ only wiggle it; then the robot scratches it with the mouse
        scratch = true; await p.waitForTimeout(600);
        for (let i = 0; i < 3; i++) { await p.keyboard.press("Enter"); await p.waitForTimeout(400); }
        await p.evaluate(() => { const b = document.querySelector("#tdock .skip, #tdock [data-skip], #dockSkip"); if (b) b.click(); });
        await p.waitForTimeout(3000);
        if (await p.evaluate(() => !!document.querySelector(".sc-win.done") || !document.querySelector(".sc-ov"))) bad.push(`visit ${v + 1}: the scratch card opened without a finger`);
        const r = await p.evaluate(() => { const c = document.querySelector(".sc-win canvas").getBoundingClientRect(); return { x: c.x, y: c.y, w: c.width, h: c.height }; });
        for (let row = 0; row < 6 && !(await p.evaluate(() => !!document.querySelector(".sc-win.done"))); row++) {
          const y = r.y + r.h * (0.1 + row * 0.16); await p.mouse.move(r.x + 10, y); await p.mouse.down();
          for (let k = 1; k <= 12; k++) await p.mouse.move(r.x + 10 + (r.w - 20) * k / 12, y);
          await p.mouse.up();
        }
        if (!(await p.evaluate(() => !!document.querySelector(".sc-win.done")))) bad.push(`visit ${v + 1}: the finger could not open the scratch card`);
      }
      if (st.stamp) { stamp = true; break; }
      await p.keyboard.press("Enter"); await p.waitForTimeout(350);
    }
    const secs = Math.round((Date.now() - t0) / 1000);
    const deal = await p.evaluate((v) => window.__deals[v] || null, v);
    visits.push({ deal, bar: [...bar], secs, scratch, stamp });
    if (!deal) bad.push(`visit ${v + 1}: nothing dealt`);
    else if (deal.keys.length !== 3) bad.push(`visit ${v + 1}: ${deal.keys.length} cards`);
    if (!scratch) bad.push(`visit ${v + 1}: no scratch card`);
    if (!stamp) bad.push(`visit ${v + 1}: no stamp after ${secs}s`);
    // 中年級: each dealt sentence was in the bar (the bar shows the whole sentence; gates 3–4 ask with pictures and words)
    if (deal && L === 2) {
      const C = await p.evaluate(() => ({ g: TC_CONTENT.gates[+new URLSearchParams(location.search).get("gate") || TC.gate || 0] || null, pz: TC_CONTENT.sentences, bx: TC_CONTENT.boxes }));
      const seen = visits[v].bar.map(norm).join(" / ");
      for (const k of deal.keys) {
        let want = null;
        if (k.slice(0, 4) === "box:") want = k.slice(4); else if (k === "PUZ") want = (C.pz[g] || [])[0] && C.pz[g][0].s;
        else if (g === 1 || g === 5 || g === 6) want = k; else if (g === 2) { const r = C.g && (C.g.qa.concat(C.g.finale || []).find((x) => x.t === k)); want = r && r.say; }
        if (want && k !== "PUZ" && seen.indexOf(norm(want)) < 0) bad.push(`visit ${v + 1}: "${want}" dealt but not in the bar`);
      }
    }
    // the stamp: Enter = DONE
    for (let i = 0; i < 12 && (await p.$(".overlay .stamp")); i++) { await p.keyboard.press("Enter"); await p.waitForTimeout(700); }
  }
  const xr = await p.evaluate(() => window.__xr);
  if (xr) bad.push(`${xr} review game(s)`);
  if (errs.length) bad.push(errs.slice(0, 3).join(" | "));
  // different cards: no card of the two visits before (低年級 gates 5–6, seven cards: of the visit before)
  const keys = visits.map((x) => (x.deal ? x.deal.keys : []));
  const win = L === 1 && (g === 5 || g === 6) ? 1 : 2;
  for (let v = 1; v < keys.length; v++) { const prev = keys.slice(Math.max(0, v - win), v).flat(), same = keys[v].filter((k) => prev.indexOf(k) >= 0); if (same.length) bad.push(`visit ${v + 1} repeats ${same.join(", ")}`); }
  await p.close();
  return { g, L, ok: !bad.length, bad, visits };
}

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--allow-file-access-from-files"] });
  const jobs = []; for (const g of GATES) for (const L of LEVELS) jobs.push([g, L]);
  let fail = 0; const out = [];
  async function worker() { while (jobs.length) { const [g, L] = jobs.shift(); const r = await play(b, g, L); out.push(r);
    if (!r.ok) fail++;
    console.log(`${r.ok ? "PASS" : "FAIL"} gate ${g} level ${L}: ` + r.visits.map((x, i) => `visit ${i + 1} ${x.secs}s [${x.deal ? x.deal.keys.map((k) => k.replace(/^box:/, "🎁").replace(/^PUZ$/, "🧩")).join(" · ") : "-"}]`).join("  ") + (r.bad.length ? "\n     " + r.bad.join("\n     ") : "")); } }
  await Promise.all(Array.from({ length: JOBS }, worker));
  await b.close();
  console.log(fail ? `FAIL  ${fail} play(s)` : "OK  three questions per visit, a scratch card after each three, and the next visits get other questions");
  process.exit(fail ? 1 : 0);
})();
