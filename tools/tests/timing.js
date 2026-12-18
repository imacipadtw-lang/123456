/* A simulated GROUP with a stopwatch — where the six minutes of a gate go (TC.pace in js/core.js, the ending in js/station.js).
   A "polite" touch player: it only does what a child / the teacher would do (never Enter during an animation). It waits QD ms
   before every answer (中年級: QD, then ✓; 高年級: 0.5 × QD before it taps the right word, then QD before ✓; 低年級: 0.6 × QD before
   it taps the right letter, then up to 6 s on the "do the action" screen), TD ms per tile of the word puzzle, 2.5 s before a gift box
   or a card of gate 4, and prints, per gate × level, when the stamp came up and what was asked (TC.ask), opened (the puzzle, the
   boxes, the scratch card), shown (TC.actionBuddy) and said (TC.teacherLine: gate 3's 低年級 commands go through it only).
   Since 2026-12-13 the review games fill the rest of the six minutes (js/puzzles.js "Extra games"): the robot taps the right
   card of a listening game after 0.6 × QD (Ollie has said the line), puts the word tiles in order (TD per tile), taps 做好了
   on the action screen and the letter like a 低年級 question; the line shows how many review games of which kind came.
   NOT real children: the guide calls these figures "simulated". Runs of 2026-12-08 / 2026-12-10 / 2026-12-13 are in guide.html, section 4.
   usage: GATES=1,2 LEVELS=2,3 QD=14000 TD=3000 T=360 JOBS=3 [OK=0] node tools/tests/timing.js [base]
     QD = the child's time per question in ms (0 = the machine's own time alone), T = the gate's clock in s (?t=), JOBS = pages at a time,
     OK=0: on the open scratch card the robot does NOT tap OK ▶ — it looks at its points until the card closes by itself (a
     30-second visit: TC.PACE.SSTAY = 5 s; the longer clocks: 9 s, 5–7 s when the card came late); by default it taps OK ▶ after 0.3 s.
     T=30 is the default visit since 2026-12-16 (the card at 0:00 of the clock, whatever is on the screen: tools/tests/pace.js E).
     "SCRATCHED" in the list of events = the card is open (Ollie says the points); "COUNTDOWN" = the big countdown of a 30-second
     visit whose gate was done before 0:00.
   A busy machine moves the figures by some twenty seconds (gate 3, 低年級: 3:38 alone, 4:01 beside another suite).
   "DONE" is the robot's own lag: its touch events wait for a frame, and gate 5 draws 7–9 frames a second in this headless browser
   (no GPU; the other gates 20–29) — three gate-5 pages at once: its finger on the scratch card took ~55 s (the card scratched itself)
   and DONE came 20–53 s after the stamp. Nothing covers DONE (2026-12-13: the button is on top from the moment the stamp is up). */
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8767";
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), levels = (process.env.LEVELS || "2").split(",").map(Number);
const QD = +(process.env.QD || 0), TD = +(process.env.TD || 300) /* per tile */, T = process.env.T == null ? "0" : process.env.T, JOBS = +(process.env.JOBS || 3), OK = process.env.OK !== "0";
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const jobs = []; for (const g of gates) for (const L of levels) jobs.push([g, L]);
  async function one(g, L) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true }), p = await ctx.newPage(); const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${base}/station.html?gate=${g}&lv=${L}&t=${T}`); await p.waitForTimeout(1200);
    await p.evaluate(() => {
      window.__T = []; const mark = (k, x) => window.__T.push([Math.round(performance.now()), k, x || ""]); window.__mark = mark;
      const ask0 = TC.ask; TC.ask = function (spec) { mark("ask", spec.say); const pr = ask0.call(TC, spec); pr.then((r) => mark("ans", (r && r.ok ? "ok " : r && r.skipped ? "skip " : "no ") + spec.say)); return pr; };
      { const tl = TC.teacherLine; if (tl) TC.teacherLine = function (s) { mark("line", typeof s === "string" ? s : String(JSON.stringify(s))); return tl.apply(TC, arguments); }; } // what Ollie says (gate 3, 低年級: one per command)
      { const sp = TC.sayPoints; if (sp) TC.sayPoints = function () { if (!window.__scSeen) { window.__scSeen = 1; mark("SCRATCHED"); } return sp.apply(TC, arguments); }; } // the card is open
      new MutationObserver(() => {
        if (!window.__fcSeen && document.querySelector(".final-count")) { window.__fcSeen = 1; mark("COUNTDOWN"); } // a 30-second visit whose gate is done before 0:00
        if (!window.__stampSeen && document.querySelector(".overlay .stamp")) { window.__stampSeen = 1; mark("STAMP"); } }).observe(document.body, { childList: true, subtree: true });
      ["sentencePuzzle", "mysteryBox", "scratchCard", "clapBanner", "actionBuddy", "extraRound"].forEach((n) => { const f = TC[n]; if (!f) return; TC[n] = function () { mark(n + ":start"); const pr = f.apply(TC, arguments); Promise.resolve(pr).then(() => mark(n + ":end")); return pr; }; });
    });
    const tap = async (el) => { if (!el) return; const q = await el.boundingBox().catch(() => null); if (q && q.width) await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); };
    await p.evaluate(() => window.__mark("START")); await tap(await p.$("#startBtn")); await p.waitForTimeout(500);
    const t0 = Date.now(); let done = false, human = 0, lastQ = "", window0 = 0;
    while (Date.now() - t0 < 900000) {
      const st = await p.evaluate(() => {
        const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!(r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none" && +c.opacity > 0.2)) return false;
          const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (e === top || e.contains(top)); };
        const o = { stamp: !!document.querySelector(".overlay .stamp"), go: vis(document.querySelector(".overlay .res-actions .go")), sc: !!document.querySelector(".sc-ov"), scNext: vis(document.querySelector(".sc-next")), talk: !!document.querySelector("#talk.show.in"), tile: -1, box: false, card: -1, quiet: TC.isQuiet() };
        const bank = document.querySelector(".pz .bank");
        if (bank && !document.querySelector(".pz.ok")) { const placed = [...document.querySelectorAll(".pz .slots .tile")].map((t) => t.textContent), left = [...bank.querySelectorAll(".tile")].map((t) => t.textContent), all = placed.concat(left).sort().join(" ");
          const X = ((TC.pace || {}).extras || []).filter((x) => x.form === "build").map((x) => x.say); // a review game's word order
          const S = ((TC_CONTENT.sentences || {})[TC.gate] || []).map((x) => x.s).concat(X).find((s) => s.split(/\s+/).sort().join(" ") === all); if (S) o.tile = left.indexOf(S.split(/\s+/)[placed.length]); }
        o.xr = vis(document.querySelector('.xr .xr-card[data-ok="1"]:not(.ok)')) && !TC.isQuiet(); // a listening game: Ollie has said the line
        o.ab = vis(document.querySelector(".ab .done"));
        o.box = !!document.querySelector(".pz .mb-row .mb-box:not(.open):not(.away):not(.used)") && !document.querySelector(".mb-box.open");
        const letter = ((document.querySelector(".bubble .b2") || {}).textContent || "").replace(/[^a-z]/gi, "").toLowerCase(), cards = [...document.querySelectorAll(".cards .slot")];
        if (letter && cards.length && !o.talk) o.card = cards.findIndex((s) => vis(s) && ((s.querySelector("img") || {}).alt || "").toLowerCase().startsWith(letter));
        const k = document.querySelector("#kLine");
        o.pick = o.talk && !!document.querySelector('#kLine .pick-btn[data-ok="1"]:not(.ok)');
        o.abc = -1; o.abcDone = !!document.querySelector("#kLine .abc-btn.ok");
        if (o.talk && k && k.dataset.want && document.querySelector("#kLine .abc-btn") && !o.abcDone) o.abc = [...k.querySelectorAll(".abc-btn")].findIndex((x) => x.dataset.c.toUpperCase() === k.dataset.want.toUpperCase());
        o.q = o.talk ? (document.querySelector("#tLine").innerText + "→" + k.innerText).replace(/\s+/g, " ") : "";
        return o; });
      if (st.stamp) { if (!done) { done = true; } if (st.go) { await p.waitForTimeout(300); await tap(await p.$(".overlay .res-actions .go")); await p.evaluate(() => window.__mark("DONE")); break; } await p.waitForTimeout(200); continue; }
      if (st.ab) { const w = QD ? Math.min(QD, 6000) : 300; await p.waitForTimeout(w); human += w; await tap(await p.$(".ab .done")); await p.waitForTimeout(400); continue; }
      if (st.sc && !st.scNext && !window0) { window0 = 1; await p.waitForTimeout(900); }
      if (st.sc) { if (st.scNext) { if (!OK) { await p.waitForTimeout(250); continue; } await p.waitForTimeout(300); await tap(await p.$(".sc-next")); await p.waitForTimeout(500); continue; }
        const cv = await p.$(".sc-win canvas"), q = cv && (await cv.boundingBox());
        if (q) { const cdp = await ctx.newCDPSession(p); const pts = []; for (let r = 0; r < 6; r++) for (let i = 0; i <= 10; i++) pts.push([q.x + q.width * (0.08 + 0.84 * ((r % 2 ? 10 - i : i) / 10)), q.y + q.height * (0.12 + 0.152 * r)]);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1] }] }); for (const q2 of pts.slice(1)) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: q2[0], y: q2[1] }] }); await p.waitForTimeout(10); } await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
        await p.waitForTimeout(700); continue; }
      if (st.xr) { const w = QD ? QD * 0.6 : 200; await p.waitForTimeout(w); human += w; await tap(await p.$('.xr .xr-card[data-ok="1"]')); await p.waitForTimeout(900); continue; }
      if (st.tile >= 0) { await p.waitForTimeout(TD); human += TD; await tap((await p.$$(".pz .bank .tile"))[st.tile]); await p.waitForTimeout(250); continue; }
      if (st.box) { const w = QD ? 2500 : 300; await p.waitForTimeout(w); human += w; const bx = await p.$$(".pz .mb-row .mb-box:not(.open):not(.away):not(.used)"); await tap(bx[bx.length > 1 ? 1 : 0]); await p.waitForTimeout(700); continue; }
      if (st.card >= 0) { const w = QD ? 2500 : 300; await p.waitForTimeout(w); human += w; await tap((await p.$$(".cards .slot"))[st.card]); await p.waitForTimeout(900); continue; }
      if (st.talk) {
        if (st.quiet) { await p.waitForTimeout(150); continue; }           // the child waits until Ollie has asked
        if (st.pick) { const w = QD ? QD * 0.5 : 200; await p.waitForTimeout(w); human += w; await tap(await p.$('#kLine .pick-btn[data-ok="1"]:not(.ok)')); await p.waitForTimeout(400); continue; }
        if (st.abc >= 0) { const w = QD ? QD * 0.6 : 200; await p.waitForTimeout(w); human += w; await tap((await p.$$("#kLine .abc-btn"))[st.abc]); await p.waitForTimeout(700); continue; }
        if (st.abcDone) { await p.waitForTimeout(300); continue; }
        const w = QD ? (st.q === lastQ ? 300 : QD) : 200; lastQ = st.q; await p.waitForTimeout(w); human += w; await tap(await p.$("#okBtn")); await p.waitForTimeout(600); continue; }
      await p.waitForTimeout(150);
    }
    const ev = await p.evaluate(() => window.__T), s0 = (ev.find((e) => e[1] === "START") || [0])[0], sec = (t) => ((t - s0) / 1000).toFixed(1);
    const xr = await p.evaluate(() => ((TC.pace || {}).extras || []).map((x) => x.form)).catch(() => []), xby = {}; xr.forEach((f) => (xby[f] = (xby[f] || 0) + 1));
    const asks = ev.filter((e) => e[1] === "ask" && e[2]), line = []; // (a review game's letter has no line: it is counted with the review games)
    const at = (k) => { const e = ev.find((x) => x[1] === k); return e ? sec(e[0]) : "-"; };
    line.push(`gate ${g} lv${L} (QD ${QD}, T ${T}): ${done ? "stamp at " + at("STAMP") + " s, DONE " + at("DONE") + " s" : "NOT FINISHED"} · ${asks.length} questions · ${xr.length} review games ${JSON.stringify(xby)} from ${at("extraRound:start")} s · human waits ${(human / 1000).toFixed(0)} s${errs.length ? " · ERR " + errs[0] : ""}`);
    line.push("   " + ev.filter((e) => e[1] !== "ans" && e[1] !== "line").map((e) => `${sec(e[0])} ${e[1]}${e[2] ? " [" + e[2].slice(0, 22) + "]" : ""}`).join(" · "));
    line.push("   lines: " + ev.filter((e) => e[1] === "line").map((e) => `${sec(e[0])} ${String(e[2]).slice(0, 26)}`).join(" | "));
    console.log(line.join("\n"));
    await ctx.close();
  }
  const run = async () => { while (jobs.length) { const [g, L] = jobs.shift(); await one(g, L).catch((e) => console.log(`gate ${g} lv${L}: ` + e.message.slice(0, 200))); } };
  await Promise.all(Array.from({ length: JOBS }, run));
  await b.close();
})();
