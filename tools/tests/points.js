/* The scratch cards and the prize rule (the teacher, 2026-12-11: 「每一關的刮刮卡改成寫 1-6關過關： 零食+飲料  如果80點以上加一份零食」
   「10 點 20點 30點 出現的機率平均一點」):
     rounds   TC.pointsFor deals each gate's cards in rounds of three — one 10, one 20, one 30 — never the same card twice in a
              row; 6000 cards per gate are checked, and a page that is reloaded in the middle of a round goes on with it
              (localStorage "tc_points" — ONE round for all gates of a computer since 2026-12-16); cards drawn by the six
              gates in turn, on one computer, come in rounds of three as well;
     odds     every place of a round shows 10, 20 and 30 about a third of the time each, and all six orders of a round come up;
     words    the scratch card of every gate shows the teacher's two lines (TC.PRIZE_RULE) and nothing of the old rule;
     final    the Final Gate's start screen shows the same two lines; on its certificate 60 and 70 leave the second box
              「如果 80 點以上，加一份零食」 dark, 80 and 180 light it.
   usage: node tools/tests/points.js <baseUrl of english-quest> [dir with the classroom files]
          With a dir the six gates and the Final Gate are the classroom files (opened from the disk, network off). */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const base = process.argv[2] || "http://localhost:8767", dir = process.argv[3] ? path.resolve(process.argv[3]) : "";
const RULE = ["1–6 關過關：零食＋飲料", "如果 80 點以上，加一份零食"];
const CARD_LINE = `🍪＋🥤 ${RULE[0]}　·　＋🍪 ${RULE[1]}`;
const OLD = /點心|小點心|超過 ?100|100 ?點/;

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let fail = 0;
  const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };
  const fileOf = (re) => { const f = fs.readdirSync(dir).find((x) => re.test(x)); if (!f) throw new Error("no file like " + re + " in " + dir); return "file://" + encodeURI(path.join(dir, f)); };
  async function open(url) {
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, offline: !!dir }); const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => { window.SpeechSynthesisUtterance = function (t) { this.text = t; }; try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [], cancel() {}, speak() {} } }); } catch (e) {} });
    await p.goto(url); await p.waitForFunction(() => window.TC && TC.pointsFor && TC.PRIZE_RULE, null, { timeout: 15000 });
    return { p, ctx, errs };
  }

  for (let g = 1; g <= 6; g++) {
    const url = dir ? fileOf(new RegExp("(^gate" + g + "-|第" + g + "關).*\\.html$")) : `${base}/station.html?gate=${g}&lv=2&t=0`;
    const { p, ctx, errs } = await open(url);
    // a clean start: no round kept from before
    await p.evaluate(() => localStorage.removeItem("tc_points")); await p.reload(); await p.waitForFunction(() => window.TC && TC.pointsFor);
    // 1) cards with reloads in the middle of rounds, then 2) 3000 cards in one go
    const seq = [], cuts = [1, 2, 1, 1, 3, 2, 2, 1];
    for (const n of cuts) { seq.push(...(await p.evaluate(([g, n]) => Array.from({ length: n }, () => TC.pointsFor(0, g)), [g, n]))); await p.reload(); await p.waitForFunction(() => window.TC && TC.pointsFor); }
    const reloaded = seq.length;
    seq.push(...(await p.evaluate((g) => Array.from({ length: 6000 - 13 }, () => TC.pointsFor(0, g)), g)));
    const bad = [];
    for (let i = 0; i + 2 < seq.length; i += 3) { const r = seq.slice(i, i + 3); if (new Set(r).size !== 3 || r.some((v) => ![10, 20, 30].includes(v))) { bad.push(`round ${i / 3 + 1} is ${r.join(",")}${i < reloaded ? " (reloads)" : ""}`); if (bad.length > 3) break; } }
    for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) { bad.push(`cards ${i} and ${i + 1} are both ${seq[i]}`); break; }
    const cnt = { 10: 0, 20: 0, 30: 0 }; seq.forEach((v) => cnt[v]++);
    // the odds: each place of a round, and each order
    const place = [0, 1, 2].map((k) => { const c = { 10: 0, 20: 0, 30: 0 }; for (let i = k; i < seq.length; i += 3) c[seq[i]]++; return c; });
    const orders = {}; for (let i = 0; i + 2 < seq.length; i += 3) { const o = seq.slice(i, i + 3).join("-"); orders[o] = (orders[o] || 0) + 1; }
    const rounds = seq.length / 3, odd = [];
    place.forEach((c, k) => Object.entries(c).forEach(([v, n]) => { const f = n / rounds; if (Math.abs(f - 1 / 3) > 0.05) odd.push(`place ${k + 1}: ${v} ${(f * 100).toFixed(1)}%`); }));
    if (Object.keys(orders).length !== 6) odd.push(`only ${Object.keys(orders).length} orders of a round came up`);
    Object.entries(orders).forEach(([o, n]) => { if (Math.abs(n / rounds - 1 / 6) > 0.045) odd.push(`order ${o} ${((n / rounds) * 100).toFixed(1)}%`); });
    line(!bad.length && !odd.length && cnt[10] === 2000 && cnt[20] === 2000 && cnt[30] === 2000 && !errs.length, `gate ${g} rounds`,
      `${seq.length} cards (the first ${reloaded} with ${cuts.length} reloads): 10×${cnt[10]} 20×${cnt[20]} 30×${cnt[30]}; places ${place.map((c) => [10, 20, 30].map((v) => ((c[v] / rounds) * 100).toFixed(0)).join("/")).join(" · ")} %; ${Object.keys(orders).length} orders` +
      (bad.length || odd.length ? " | " + bad.concat(odd).join(" | ") : "") + (errs.length ? " | page error: " + errs[0] : ""));
    if (g === 1) { // one computer, the six gates in turn (a teacher trying them all): still one 10, one 20, one 30 in every three cards
      const mix = await p.evaluate(() => { localStorage.removeItem("tc_points"); return Array.from({ length: 600 }, (_, i) => TC.pointsFor(0, (i % 6) + 1)); });
      const badMix = []; for (let i = 0; i + 2 < mix.length; i += 3) if (new Set(mix.slice(i, i + 3)).size !== 3) { badMix.push(`round ${i / 3 + 1} is ${mix.slice(i, i + 3).join(",")}`); break; }
      for (let i = 1; i < mix.length; i++) if (mix[i] === mix[i - 1]) { badMix.push(`cards ${i} and ${i + 1} are both ${mix[i]}`); break; }
      line(!badMix.length, "gates 1–6 in turn on one computer share one round", `${mix.length} cards, first twelve ${mix.slice(0, 12).join(" ")}` + (badMix.length ? " | " + badMix.join(" | ") : ""));
    }
    // the words on the card
    const w = await p.evaluate(() => { TC.scratchCard({ gate: 1, city: "x", points: 20, auto: 1e9, stay: 1e9 }); const r = document.querySelector(".sc-rule"), c = document.querySelector(".sc-card").getBoundingClientRect(); const t = r ? r.textContent : ""; TC._scratchClose && TC._scratchClose(); return { t, fits: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth }; });
    line(w.t === CARD_LINE && !OLD.test(w.t) && w.fits, `gate ${g} card words`, `“${w.t}”${w.fits ? "" : " | the card is not inside the screen"}`);
    await ctx.close();
  }

  // the Final Gate
  {
    const { p, ctx, errs } = await open(dir ? fileOf(/^(final-gate|終點).*\.html$/) : base + "/control.html");
    const start = await p.evaluate(() => [...document.querySelectorAll(".prize-rule span")].map((s) => s.textContent.trim()));
    const startOk = start.length === 2 && start[0] === "🍪＋🥤 " + RULE[0] && start[1] === "＋🍪 " + RULE[1];
    await p.click("#startBtn", { force: true }); const t0 = Date.now(); let cert = false;
    while (Date.now() - t0 < 40000 && !cert) {
      if (await p.evaluate(() => !!document.querySelector("#talk.show"))) { await p.waitForTimeout(600); await p.click("#okBtn", { force: true }).catch(() => {}); }
      await p.waitForTimeout(700); cert = await p.evaluate(() => !!document.querySelector(".cert .pts-line"));
    }
    const lit = {};
    if (cert) for (const n of [70, 80, 60, 180]) { await p.click(`.pts-pick button[data-n="${n}"]`, { force: true }); await p.waitForTimeout(150); lit[n] = await p.evaluate(() => { const bx = document.querySelectorAll(".cert-prize .pz-box"); return [...bx].map((x) => (x.classList.contains("on") ? "on" : x.classList.contains("off") ? "off" : "-") + ":" + x.textContent.trim()); }); }
    const want = { 60: "off", 70: "off", 80: "on", 180: "on" };
    const lights = Object.entries(want).every(([n, s]) => lit[n] && lit[n].length === 2 && lit[n][0] === "on:🍪＋🥤" + RULE[0] && lit[n][1] === `${s}:＋🍪${RULE[1]}`);
    line(startOk && cert && lights && !errs.length, `Final Gate${dir ? " (classroom file)" : ""}`,
      `start screen ${JSON.stringify(start)}; ${cert ? "certificate " + Object.entries(lit).map(([n, v]) => `${n}→${v[1].split(":")[0]}`).join(" ") : "NO certificate reached"}` +
      (lights || !cert ? "" : " | " + JSON.stringify(lit)) + (errs.length ? " | page error: " + errs[0] : ""));
    await ctx.close();
  }
  await b.close();
  console.log(fail ? `FAIL  ${fail} check(s)` : "OK  the cards come in rounds of 10 / 20 / 30, and every screen shows the new prize rule (80 points)");
  process.exit(fail ? 1 : 0);
})();
