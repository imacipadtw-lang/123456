/* The clock of a gate — 每一關 6 分鐘 (TC.pace in english-quest/js/core.js, the ending in js/station.js).
   Since 2026-12-13 a visit always lasts its time (the teacher: 「想辦法設計到每一個關卡都要到操作到六分鐘才可以停止。如果六分鐘還沒
   有到，就繼續出題目…整個畫面就不要停，不需要提早結束」): when the gate's list, its puzzle and its gift boxes are done and the
   clock still has time, the review games of the gate follow (TC.extraRound, js/puzzles.js; tools/tests/extra.js checks them).
   The teacher's keys only (Enter = ✓ / go on), a little "thinking time" before every answer:
     A  a short clock (?t=120): the gate still asks at least four questions, and the stamp is on the screen near the END of the
        time — not after it, and not more than LATE_MAX seconds before it (the review games fill the rest)
     B  no clock (?t=0): the fixed number of questions of every gate (8 · 8 · 8 · 3+3 · 7 · 7; TC.pace.asked), one word puzzle (中／高年級,
        gates 1, 4, 5, 6 — gates 2 and 3 have none since 2026-12-12), one gift box (none for 低年級 in gate 6: its box has no easy word),
        and no review game (they need the clock)
     C  the clock menu: the countdown runs down, ＋1 分鐘 adds a minute, 現在收尾 goes straight to the scratch card (no puzzle, no box,
        no review game)
     D  the six-minute clock and answers at once (gate 2, 中年級 — it takes six minutes): the gate asks its list ONCE (no sentence
        twice: 題目不能重複) and opens its two gift boxes (no puzzle); then the review games until the time is up — no game twice
        before every game of the deck has been played — and the stamp comes near the end of the six minutes, not earlier
   usage: node tools/tests/pace.js [base] [gates, default 1-6] [levels, default 1,2,3] [parts, default ABCD]
   (needs a static server on english-quest/; three pages run side by side) */
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8767";
const gates = (process.argv[3] || "1,2,3,4,5,6").split(",").map(Number), levels = (process.argv[4] || "1,2,3").split(",").map(Number), parts = process.argv[5] || "ABCD";
const FIXED = { 1: 8, 2: 8, 3: 8, 4: 6, 5: 7, 6: 7 }; // gate questions without the clock, as the gate counts them (TC.pace.asked); the finales of gates 2 and 3 come on top
const LIST2 = 8; // gate 2 with the clock: the questions of its list (the eight host lines in content.js `qa`, 2026-12-12), each once
const PUZZLE = { 1: 1, 2: 0, 3: 0, 4: 1, 5: 1, 6: 1 }; // gates with a 🧩 sentence (content.js `sentences`, 2026-12-12)
const LOWBOX = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 0 }; // 低年級: a gate with a gift box that has an easy word (`low`)
// the stamp is meant to be up TC.PACE.STAMP (12 s) before the time ends; a game that is under way is finished first, so it can come a
// little later or, when the next game would not fit, earlier
const LATE_MAX = 40, OVER_MAX = 3;
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  let fail = 0; const out = [];
  const say = (ok, msg) => { if (!ok) fail++; out.push((ok ? "PASS " : "FAIL ") + msg); console.log((ok ? "PASS " : "FAIL ") + msg); };

  /** opens a gate, presses START and plays it with Enter; returns what happened */
  async function play(g, L, t, opt) {
    opt = opt || {};
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${base}/station.html?gate=${g}&lv=${L}&t=${t}`); await p.waitForTimeout(1000);
    await p.evaluate(() => {
      const T = (window.__P = { asks: [], ev: [], phase: "" });
      const now = () => Math.round(performance.now());
      const ask0 = TC.ask; TC.ask = function (spec) { T.asks.push({ t: now(), say: spec.say, phase: T.phase }); return ask0.call(TC, spec); };
      // (a review game's word order is a sentencePuzzle too — with { extra: true } as its sixth argument: it is no 🧩 puzzle)
      const wrap = (o, n, ph, not) => { const f = o[n]; if (!f) return; o[n] = function () { if (not && not(arguments)) return f.apply(this, arguments); const before = T.phase; T.phase = ph; T.ev.push([now(), ph + ":start"]); const pr = f.apply(this, arguments); Promise.resolve(pr).then(() => { T.ev.push([now(), ph + ":end"]); T.phase = before; }); return pr; }; };
      wrap(TC, "sentencePuzzle", "puzzle", (a) => !!(a[5] && a[5].extra)); wrap(TC, "mysteryBox", "box"); wrap(TC, "scratchCard", "scratch");
      const G = TC.games[TC_CONTENT.gates[TC.gate].key]; wrap(G, "play", "game");
    });
    await p.evaluate(() => window.__P.ev.push([Math.round(performance.now()), "START"]));
    await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    const t0 = Date.now(), limit = (opt.limit || 300) * 1000; let stamp = 0, lastQ = "", steps = 0; const notes = {};
    while (Date.now() - t0 < limit) {
      const st = await p.evaluate(() => ({ talk: !!document.querySelector("#talk.show.in"), quiet: TC.isQuiet(), stamp: !!document.querySelector(".overlay .stamp"), go: !!document.querySelector(".overlay .res-actions .go"), pend: !!TC.pending,
        q: (document.querySelector("#tLine") || {}).innerText + "→" + (document.querySelector("#kLine") || {}).innerText, clock: (document.querySelector("#clock .cl-t") || {}).textContent || "", cls: (document.querySelector("#clock") || {}).className || "",
        left: TC.pace.on ? TC.pace.left() : null, total: TC.pace.total, asked: TC.pace.asked, bar: window.__P.asks.filter((a) => a.phase === "game").length, time: (document.querySelector(".res-time") || {}).textContent || "" }));
      notes.paced = st.asked;
      if (opt.each) await opt.each(p, st, notes);
      if (st.stamp) { if (!stamp) { stamp = Date.now() - t0; notes.resTime = st.time; notes.extras = await p.evaluate(() => TC.pace.extras.map((x) => x.form + ":" + x.key)); notes.deck = await p.evaluate(() => TC.extraDeck(TC.gate, TC.kid ? TC.kid.level : 2).length); } if (st.go) { await p.waitForTimeout(700); notes.resTime = await p.evaluate(() => (document.querySelector(".res-time") || {}).textContent || ""); await p.keyboard.press("Enter"); break; } await p.waitForTimeout(200); continue; }
      if (st.talk) { if (st.quiet) { await p.waitForTimeout(120); continue; }
        if (st.q !== lastQ) { lastQ = st.q; await p.waitForTimeout(opt.think == null ? 2500 : opt.think); }
        await p.keyboard.press("Enter"); steps++; await p.waitForTimeout(450); continue; }
      if (st.pend) { await p.waitForTimeout(opt.think == null ? 600 : Math.min(600, opt.think)); await p.keyboard.press("Enter"); steps++; await p.waitForTimeout(450); continue; }
      await p.waitForTimeout(150);
    }
    const P = await p.evaluate(() => window.__P), s0 = (P.ev.find((e) => e[1] === "START") || [0])[0];
    const count = (ph) => P.ev.filter((e) => e[1] === ph + ":start").length, game = P.asks.filter((a) => a.phase === "game");
    const res = { stamp: stamp / 1000, asks: notes.paced || 0, extras: notes.extras || [], deck: notes.deck || 0, bar: game.length, distinct: new Set(game.map((a) => a.say)).size, puzzles: count("puzzle"), boxes: count("box"), scratch: count("scratch"), errs, notes,
      scratchAt: ((P.ev.find((e) => e[1] === "scratch:start") || [0])[0] - s0) / 1000, gameEnd: ((P.ev.find((e) => e[1] === "game:end") || [0])[0] - s0) / 1000 };
    await ctx.close(); return res;
  }
  const pool = async (jobs, n) => { const run = async () => { while (jobs.length) { const j = jobs.shift(); try { await j(); } catch (e) { say(false, "test crashed: " + String(e.message).slice(0, 160)); } } }; await Promise.all(Array.from({ length: n }, run)); };

  /* A — a short clock */
  if (parts.includes("A")) await pool(gates.flatMap((g) => levels.map((L) => async () => {
    const T = 120, r = await play(g, L, T, { limit: 200 });
    const ok = r.stamp > 0 && r.stamp <= T + OVER_MAX && r.stamp >= T - LATE_MAX && r.asks >= 4 && r.scratch === 1 && !r.errs.length;
    say(ok, `A gate ${g} lv${L} · clock ${T} s: stamp at ${r.stamp.toFixed(0)} s, ${r.asks} questions, ${r.puzzles} puzzle, ${r.boxes} box, ${r.extras.length} review games${r.errs.length ? " · ERR " + r.errs[0] : ""}${r.stamp > T + OVER_MAX ? " — LATE" : ""}${r.stamp && r.stamp < T - LATE_MAX ? " — TOO EARLY (the visit did not use its time)" : ""}${r.asks < 4 ? " — fewer than four questions" : ""}`);
  })), 3);

  /* B — no clock: the fixed numbers */
  if (parts.includes("B")) await pool(gates.flatMap((g) => levels.map((L) => async () => {
    const r = await play(g, L, 0, { limit: 240, think: 300 });
    const want = FIXED[g], pz = L >= 2 ? PUZZLE[g] : 0, bx = L === 1 ? LOWBOX[g] : 1;
    const ok = r.stamp > 0 && r.asks === want && r.puzzles === pz && r.boxes === bx && r.scratch === 1 && !r.extras.length && !r.errs.length;
    say(ok, `B gate ${g} lv${L} · no clock: ${r.asks} questions (want ${want}), ${r.puzzles} puzzle (want ${pz}), ${r.boxes} box (want ${bx}), ${r.extras.length} review games (want 0), stamp at ${r.stamp.toFixed(0)} s${r.errs.length ? " · ERR " + r.errs[0] : ""}`);
  })), 3);

  /* C — the clock menu */
  if (parts.includes("C")) await pool(gates.map((g) => async () => {
    const seen = { texts: [], plus: null, wrapAt: 0, askedAtWrap: -1, menu: false };
    const r = await play(g, 2, 360, { limit: 200, think: 1200, each: async (p, st, notes) => {
      if (st.left == null) return;
      if (seen.texts.length < 3 && (!seen.texts.length || seen.texts[seen.texts.length - 1] !== st.clock)) seen.texts.push(st.clock);
      if (st.asked >= 2 && seen.plus == null && st.talk) {
        await p.click("#clock"); await p.waitForTimeout(250);
        seen.menu = await p.evaluate(() => !!document.querySelector(".clock-menu .cm-b.wrap") && !!document.querySelector(".clock-menu .cm-b.plus") && !!document.querySelector(".clock-menu .cm-b.minus"));
        const before = await p.evaluate(() => TC.pace.total); await p.click(".clock-menu .cm-b.plus"); const after = await p.evaluate(() => TC.pace.total);
        await p.click(".clock-menu .cm-b.minus"); const back = await p.evaluate(() => TC.pace.total);
        seen.plus = [before, after, back];
        await p.click(".clock-menu .cm-b.wrap"); seen.askedAtWrap = st.asked; seen.barAtWrap = st.bar; seen.wrapAt = Date.now();
        await p.waitForTimeout(300);
        seen.closed = await p.evaluate(() => !document.querySelector(".clock-menu"));
      }
    } });
    const down = seen.texts.length >= 2 && /⏱ \d:\d\d/.test(seen.texts[0]) && seen.texts[0] !== seen.texts[1];
    const plus = seen.plus && seen.plus[1] === seen.plus[0] + 60 && seen.plus[2] === seen.plus[0];
    // after 現在收尾 no new question comes — not the finale question of gate 2, not the nap of gate 3, not the last page of gate 6 —
    // no puzzle, no gift box; the scratch card and the stamp do
    const ok = r.stamp > 0 && seen.menu && down && plus && seen.closed && r.asks <= seen.askedAtWrap && r.bar <= seen.barAtWrap && r.puzzles === 0 && r.boxes === 0 && !r.extras.length && r.scratch === 1 && !r.errs.length;
    say(ok, `C gate ${g} · clock menu: countdown ${seen.texts.slice(0, 2).join(" → ")}${down ? "" : " (NOT running)"} · ＋1/－1 分鐘 ${seen.plus ? seen.plus.join(" → ") : "?"}${plus ? "" : " (WRONG)"} · 現在收尾 after ${seen.askedAtWrap} questions: ${r.asks} asked in all, ${r.puzzles} puzzle, ${r.boxes} box, ${r.extras.length} review games, stamp at ${r.stamp.toFixed(0)} s · ${r.notes.resTime || "no time on the stamp"}${r.errs.length ? " · ERR " + r.errs[0] : ""}`);
  }), 3);

  /* D — the six-minute clock, answers at once (gate 2: its list is the quickest): the whole list ONCE (never a second round:
     題目不能重複), its two boxes, no puzzle — and then the review games until the time is up (不需要提早結束) */
  if (parts.includes("D") && gates.includes(2)) {
    const T = 360, r = await play(2, 2, T, { limit: T + 60, think: 0 });
    // no review game twice before the whole deck was played (a very fast group starts it again, in a new order)
    const twice = []; for (let i = 0; r.deck && i < r.extras.length; i += r.deck) { const part = r.extras.slice(i, i + r.deck); part.forEach((x, k) => { if (part.indexOf(x) !== k) twice.push(x); }); }
    const ok = r.stamp >= T - LATE_MAX && r.stamp <= T + OVER_MAX && r.asks === LIST2 && r.bar === LIST2 + 1 && r.distinct === r.bar && r.puzzles === 0 && r.boxes === 2 && r.extras.length > 0 && !twice.length && r.scratch === 1 && !r.errs.length;
    say(ok, `D gate 2 lv2 · clock ${T} s, answers at once: ${r.asks} questions (want ${LIST2}: the list once) + the finale, ${r.distinct} different sentences of ${r.bar}${r.distinct === r.bar ? "" : " — A SENTENCE CAME TWICE"}, ${r.puzzles} puzzle (want 0), ${r.boxes} boxes (want 2), ` +
      `then ${r.extras.length} review games (a deck has ${r.deck})${twice.length ? " — TWICE IN ONE DECK: " + twice.join(", ") : ""}, the scratch card at ${r.scratchAt.toFixed(0)} s, the stamp at ${r.stamp.toFixed(0)} s (want ${T - LATE_MAX}–${T + OVER_MAX})${r.errs.length ? " · ERR " + r.errs[0] : ""}`);
  }

  await b.close();
  console.log(fail ? `\n${fail} FAILED` : `\nall ${out.length} checks passed`);
  process.exit(fail ? 1 : 0);
})();
