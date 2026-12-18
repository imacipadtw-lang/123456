/* 🔊 聽示範 on every screen (the teacher, 2026-12-07: 「不要只有跳過按鈕，每一個畫面都要有示範按鈕，避免學生答不出來的時候
   可以按下示範鈕過關」).  A child who never answers: a finger presses START and then ONLY the teacher's buttons — 🔊 聽示範
   wherever it is, ✓ 說得好 after Ollie has modelled a line, 做好了 on the action screen, OK ▶ on the open scratch card,
   DONE on the stamp. No tile, gift box, picture card, letter or word button is touched. The test fails when
     - a screen of the game has no 🔊 聽示範 a finger can reach for more than 0.9 s (the boarding pass and the stamp are not
       counted: nothing is asked there), or the two teacher buttons lie over something the child has to tap;
     - 🔊 does not do the step: the tiles do not go into place, no gift box opens, the monster is not fed, the right letter /
       word is not chosen, no model line is played, the scratch card does not open;
     - the gate does not reach the stamp, a computer voice speaks, the page saw a mouse pointer or had an error.
   The review games that fill the six minutes (2026-12-13, js/puzzles.js "Extra games") come too: without the clock the address
   asks for XR of them (?xr=, default 6: every kind of game) — 🔊 must find the card of the listening game, put the word tiles
   in order, choose the letter, and the action screen must have its 🔊.
   A 30-second visit (the default since 2026-12-16): T=30 XR=0 in front — no gift box, word puzzle or review game is asked for
   (a short visit has none), the rest is checked as above: 🔊 on every screen (also the big countdown) until the scratch card at 0:00.
   usage: node tools/tests/demo-button.js <baseUrl of english-quest> [dir with the classroom files | -] [WxH]
          GATES=1,4 LEVELS=1,3 JOBS=2 XR=6 SHOTS=<dir for one picture of every kind of screen> in front to choose. */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const base = process.argv[2] || "http://localhost:8767", dir = process.argv[3] && process.argv[3] !== "-" ? path.resolve(process.argv[3]) : "";
const [VW, VH] = (process.argv[4] || "1920x1080").split("x").map(Number);
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), levels = (process.env.LEVELS || "1,2,3").split(",").map(Number);
const JOBS = +process.env.JOBS || 2, SHOTS = process.env.SHOTS || "", XR = process.env.XR == null ? 6 : +process.env.XR;
// T=30 (a 30-second visit, the default of ⚙ since 2026-12-16; with XR=0): only the heart of the gate, cut at 0:00 — see `need` below
const SHORTV = +(process.env.T || 0) > 0 && +(process.env.T || 0) <= 60;
// T=deck (three questions per visit, the default since 2026-12-18; with XR=0): no clock in the address — a gift box or the word
// puzzle comes only when it was dealt, so neither is asked for (when one comes, 🔊 must still do it)
const DECKV = process.env.T === "deck";
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LV = ["", "低年級", "中年級", "高年級"];

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let fail = 0;
  const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };

  async function play(g, L) {
    const file = dir ? fs.readdirSync(dir).find((x) => new RegExp("(^gate" + g + "-|第" + g + "關).*\\.html$").test(x)) : "";
    if (dir && !file) return line(false, "gate " + g, "no file for it in " + dir);
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, offline: !!dir }), p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => {
      window.__ptr = { touch: 0, mouse: 0, pen: 0 }; addEventListener("pointerdown", (e) => { window.__ptr[e.pointerType] = (window.__ptr[e.pointerType] || 0) + 1; }, true);
      window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [{ name: "Fake US English", lang: "en-US" }], cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 300); } } }); } catch (e) {}
      // every 100 ms: can a finger reach a 🔊 聽示範 button? do the teacher's two buttons cover something the child taps?
      window.__gap = []; window.__cover = []; window.__did = { tiles: 0, box: 0, cards: 0, letters: 0, scratch: [], xtiles: 0, xletters: 0, xcards: 0 }; let bad0 = 0, badN = 0, told = false, was = {}, sc0 = 0;
      const reach = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!(r.width > 30 && r.height > 30) || c.visibility === "hidden" || c.display === "none") return false;
        const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (top === e || e.contains(top)); };
      window.__reach = reach;
      const what = () => { const hb = document.querySelector("#talk.show #hearBtn") || document.querySelector("#dockHear"), r = hb && hb.getBoundingClientRect(), t = r && r.width ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
        return (["#talk.show", ".pz", ".ab", ".sc-ov", ".clap-banner", ".overlay"].filter((s) => document.querySelector(s)).join("+") || "scene") + (t ? " (on top: " + (t.id || String(t.className).slice(0, 24) || t.tagName) + ")" : ""); };
      // why no button can be reached at this moment: is the dock hidden, off the screen, or under something?
      let first = "";
      const why = () => ["#dockHear", "#hearBtn"].map((s) => { const e = document.querySelector(s); if (!e) return s + " missing"; const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        if (c.display === "none" || !r.width) return s + " not shown"; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y > innerHeight || x > innerWidth) return s + " off screen";
        const t = document.elementFromPoint(x, y); return s + " under " + (t ? (t.id ? "#" + t.id : "") + "." + String(t.className && t.className.baseVal != null ? t.className.baseVal : t.className).trim().split(/\s+/).slice(0, 3).join(".") + "<" + t.tagName.toLowerCase() + ">" : "nothing"); }).join("; ");
      const edge = (k, on) => { const up = on && !was[k]; was[k] = on; return up; };
      setInterval(() => {
        if (!document.body) return;
        const on = document.body.classList.contains("playing") && !document.querySelector(".overlay, .settings");
        const dock = document.querySelector("#tdock"), ok = !on || reach(document.querySelector("#dockHear")) || reach(document.querySelector("#hearBtn"));
        // (several samples in a row, so that one long frame of a busy computer is not taken for a missing button)
        if (ok) { bad0 = 0; badN = 0; told = false; } else { const now = performance.now(); if (!bad0) { bad0 = now; first = why(); } badN++; if (now - bad0 > 900 && badN >= 7 && !told) { told = true; window.__gap.push(what() + " [" + first + "]"); } }
        // the steps that got done (no finger touches a tile, a box, a card or the foil in this test: 🔊 did them)
        const q = (s) => document.querySelector(s);
        const review = !!(window.TC && TC.pace && (TC.pace.extras || []).length); // the review games have begun
        if (edge("tiles", !!q(".pz.ok"))) window.__did[review ? "xtiles" : "tiles"]++;
        if (edge("box", !!q(".pz .mb-box.open"))) window.__did.box++;
        if (edge("abc", !!q("#kLine .abc-btn.ok"))) window.__did[review ? "xletters" : "letters"]++;   // (no finger touches a letter in this test: 🔊 chose it)
        if (edge("xr", !!q(".xr .xr-card.ok"))) window.__did.xcards++;
        if (edge("cards", /^2/.test(((q(".g4 .slots b") || q(".slots b") || {}).textContent || "").trim()) && !q(".pz"))) window.__did.cards++;
        if (edge("sc", !!q(".sc-ov"))) sc0 = performance.now();
        if (edge("scDone", !!q(".sc-win.done"))) window.__did.scratch.push(Math.round(performance.now() - sc0));
        if (on && dock && getComputedStyle(dock).display !== "none") {
          const d = dock.getBoundingClientRect();
          document.querySelectorAll(".pz .tile, .pz .mb-box, .cards .slot, .g5 .pad, .ab .done, .sc-next, .sc-win canvas, .xr .xr-card, #toyLayer [data-toy]").forEach((e) => {
            const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === "hidden" || c.display === "none" || +c.opacity < 0.2) return;
            const ox = Math.min(r.right, d.right) - Math.max(r.left, d.left), oy = Math.min(r.bottom, d.bottom) - Math.max(r.top, d.top);
            if (ox > 8 && oy > 8) { const k = (e.dataset && e.dataset.toy ? "toy " + e.dataset.toy : e.className.toString().split(" ").slice(0, 2).join(".")) + " under the teacher buttons"; if (!window.__cover.includes(k)) window.__cover.push(k); }
          });
        }
      }, 100);
    });
    await p.goto(dir ? "file://" + encodeURI(path.join(dir, file)) + `?t=${process.env.T || 0}&xr=${XR}` : `${base}/station.html?gate=${g}&lv=1&t=${process.env.T || 0}&xr=${XR}`); await p.waitForTimeout(1500);
    await p.evaluate(() => { // count the questions and the model lines
      window.__askN = 0; window.__modelN = 0;
      const a = TC.ask; TC.ask = function () { window.__askN++; return a.apply(this, arguments); };
      const m = TC.model; TC.model = function () { window.__modelN++; return m.apply(this, arguments); };
    });
    const n = {}, count = (k) => { n[k] = (n[k] || 0) + 1; }, bad = [];
    const tap = async (sel, k) => { const el = await p.$(sel); if (!el) return false; const q = await el.boundingBox().catch(() => null); if (!q || !q.width) return false; await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); if (k) count(k); return true; };
    const until = async (fn, ms, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
    const quiet = () => until(() => !TC.isQuiet(), 9000); // Ollie has finished the line
    const shot = async (kind) => { if (!SHOTS || shot.seen.has(kind)) return; shot.seen.add(kind); await p.screenshot({ path: path.join(SHOTS, `g${g}-lv${L}-${String(shot.seen.size).padStart(2, "0")}-${kind}.png`) }); }; shot.seen = new Set();
    const room = await p.evaluate(() => !!document.querySelector(".lvl-room .lr-b"));
    if (room) { const bs = await p.$$(".lvl-room .lr-b"), q = await bs[L - 1].boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); } else await tap(`#lvSwitch [data-l="${L}"]`);
    await p.waitForTimeout(300); await tap("#startBtn"); await p.waitForTimeout(800);
    const t0 = Date.now(); let done = false, where = "", askSeen = 0, cardRound = -1, abSeen = false;
    while (Date.now() - t0 < 600000) {
      const st = await p.evaluate(() => {
        const R = window.__reach, q = (s) => document.querySelector(s);
        return { stamp: !!q(".overlay .stamp"), wait: !!q(".overlay, .settings"), talk: !!q("#talk.show"), bar: R(q("#hearBtn")), dock: R(q("#dockHear")), askN: window.__askN, modelN: window.__modelN,
          xr: !!q(".xr .xr-card") && !q(".xr .xr-card.ok"), xrDone: !!q(".xr .xr-card.ok"),
          ab: !!q(".ab"), sc: !!q(".sc-ov"), scNext: R(q(".sc-next")), tiles: !!q(".pz .bank .tile") && !q(".pz.ok"), box: !!q(".pz .mb-row .mb-box") && !q(".mb-box.open, .mb-box.away"),
          cards: !!q(".cards .slot") && !!q(".bubble .b2") && !q("#talk.show") && !!q(".slots b") && /\/ 2/.test((q(".slots b") || {}).textContent || "") ? (q(".slots b").textContent || "").trim() : "",
          abc: !!q("#kLine .abc-btn"), abcOk: !!q("#kLine .abc-btn.ok"), pick: !!q("#kLine .pick-btn"), pickOk: !!q("#kLine .pick-btn.ok"), blank: !!q("#kLine .w.blank"), level: (TC.kid && TC.kid.level) || 0 };
      });
      if (st.stamp) { done = true; break; }
      if (st.wait) { await p.waitForTimeout(300); continue; } // the boarding pass
      if (st.sc) { where = "scratch card"; await shot("scratch");
        if (st.scNext) { await tap(".sc-next", "OK ▶"); await p.waitForTimeout(600); continue; }
        if (!st.dock) { await p.waitForTimeout(200); continue; }
        await p.waitForTimeout(500); await tap("#dockHear", "🔊 scratch");
        if (await until(() => window.__reach(document.querySelector(".sc-next")), 5000)) await shot("scratch-open");
        continue; }
      if (st.ab) { where = "action screen"; await shot("action");
        if (!abSeen) { abSeen = true; await p.waitForTimeout(900); await quiet(); const m0 = st.modelN; if (st.dock) { await tap("#dockHear", "🔊 action"); await p.waitForTimeout(400); await quiet(); } else bad.push("no 🔊 on the action screen"); void m0; }
        await tap(".ab .done", "做好了"); await p.waitForTimeout(700); continue; }
      abSeen = false;
      if (st.talk) { where = "question";
        if (!st.bar) { await p.waitForTimeout(200); continue; } // the bar is still sliding in
        if (st.askN !== askSeen) { askSeen = st.askN; await shot(st.abc ? "q-letter" : st.pick ? "q-word" : "q-say"); await p.waitForTimeout(700);
          const m0 = st.modelN; await tap("#hearBtn", "🔊 question"); await p.waitForTimeout(500);
          if (st.abc) { if (!(await until(() => !!document.querySelector("#kLine .abc-btn.ok"), 2500))) bad.push("🔊 did not choose the letter"); else count("letter by 🔊"); continue; }
          if (st.pick) { if (!(await until(() => !!document.querySelector("#kLine .pick-btn.ok") && !document.querySelector("#kLine .w.blank"), 2500))) bad.push("🔊 did not choose the word"); else { count("word by 🔊"); await shot("q-word-shown"); } }
          if (!(await until((m) => window.__modelN > m, 2500, m0))) bad.push("🔊 played no model line at a question");
          await quiet(); continue; }
        if (st.abc && st.abcOk) { await p.waitForTimeout(300); continue; } // the action screen is coming
        await tap("#okBtn", "✓"); await p.waitForTimeout(700); continue; }
      if (!st.dock) { await p.waitForTimeout(200); continue; }
      if (st.xr) { where = "listen & tap"; await shot("listen"); await p.waitForTimeout(600); await quiet();
        // look again right before pressing (2026-12-13): the 🔊 of the loop's last turn ("scene", in the praise after an action game)
        // can have met this game the moment it came up — its demonstration is then running already, the game solves itself and
        // can be gone by now, and a press would act on the NEXT screen (gate 4, the last review game: the press scratched the
        // card, and the game was reported as not found). No finger touches a card and there is no clock here, so a game that is
        // solved was solved by a 🔊 press; the page counts every found card (__did.xcards, checked at the end).
        if (!(await p.evaluate(() => !!document.querySelector(".xr .xr-card") && !document.querySelector(".xr .xr-card.ok")).catch(() => false))) { count("listen: shown by the 🔊 before"); continue; }
        await tap("#dockHear", "🔊 listen");
        if (await until(() => !!document.querySelector(".xr .xr-card.ok"), 9000)) await shot("listen-done"); else bad.push("🔊 did not find the card of the listening game");
        continue; }
      if (st.xrDone) { await p.waitForTimeout(300); continue; } // Ollie says the line once more and praises
      if (st.tiles) { where = "sentence tiles"; await shot("tiles"); await p.waitForTimeout(500); await tap("#dockHear", "🔊 tiles");
        if (await until(() => !!document.querySelector(".pz.ok"), 9000)) await shot("tiles-done");
        continue; }
      if (st.box) { where = "gift boxes"; await shot("gift-boxes"); await p.waitForTimeout(500); await tap("#dockHear", "🔊 box");
        await until(() => !!document.querySelector(".mb-box.open"), 3000); await p.waitForTimeout(700); continue; }
      if (st.cards && st.cards.startsWith("0")) { where = "picture cards"; await shot("cards");
        if (cardRound === st.askN) bad.push("🔊 had to be pressed twice on the picture cards"); else await p.waitForTimeout(300); // (pressed early on purpose: the monster is still hopping in)
        cardRound = st.askN; await tap("#dockHear", "🔊 cards");
        await until(() => !!document.querySelector("#talk.show"), 15000); continue; }
      if (st.cards) { await p.waitForTimeout(300); continue; }
      where = "scene"; await shot("scene"); await tap("#dockHear", "🔊 scene"); await p.waitForTimeout(1500);
      // a question can arrive while 🔊 is being pressed (the bar still sliding in): 🔊 then answers it, which counts too
      if (await p.evaluate(() => !!document.querySelector("#talk.show #kLine .abc-btn.ok")).catch(() => false)) { count("letter by 🔊"); askSeen = await p.evaluate(() => window.__askN); }
    }
    let home = "";
    if (done) { const s0 = Date.now(); let open = true;
      while (open && Date.now() - s0 < 12000) { await p.waitForTimeout(1200); await tap(".res-actions .big-btn.go", "DONE"); await p.waitForTimeout(600); open = await p.evaluate(() => !!document.querySelector(".overlay .stamp")); }
      home = open ? "DONE did not close the stamp in 12 s" : ""; }
    // has: what this gate has at this level (2026-12-12: no 🧩 puzzle in gates 2 and 3, no 低年級 gift box in gate 6)
    const s = await p.evaluate((L) => ({ extras: (TC.pace.extras || []).map((x) => x.form), ptr: window.__ptr, tts: [...new Set(window.__tts || [])], gap: [...new Set(window.__gap)], cover: window.__cover, did: window.__did,
      has: { box: TC.boxPool ? TC.boxPool(TC.gate, L).length : 1, puzzle: (((window.TC_CONTENT || {}).sentences || {})[TC.gate] || []).length } }), L).catch(() => ({ ptr: {}, tts: [], gap: [], cover: [], did: { scratch: [] }, has: { box: 1, puzzle: 1 } }));
    if (s.did.tiles) n["tiles by 🔊"] = s.did.tiles; if (s.did.box) n["box by 🔊"] = s.did.box; if (s.did.cards) n["cards by 🔊"] = s.did.cards;
    // the letters are counted in the page (2026-12-08): a 🔊 press meant for the scene can meet a letter question that is just
    // sliding in and answer it — the loop above then never sees the chosen letter, the action screen is already up
    if (s.did.letters) n["letter by 🔊"] = s.did.letters;
    if (s.did.scratch.length) { n["scratch by 🔊"] = s.did.scratch.map((ms) => (ms / 1000).toFixed(1) + " s").join(","); if (s.did.scratch.some((ms) => ms > 12000)) bad.push("the scratch card opened by its own timer, not by 🔊"); }
    if (!done) bad.push("did not reach the stamp (stopped at: " + (where || "the game") + ")"); if (home) bad.push(home);
    if (s.gap.length) bad.push("no 🔊 聽示範 for a finger on: " + s.gap.join(", "));
    if (s.cover.length) bad.push(s.cover.join("; "));
    if (s.ptr.mouse) bad.push("the page saw a mouse pointer"); if (s.tts.length) bad.push("computer voice: " + s.tts.slice(0, 2).join(" / ")); if (errs.length) bad.push(errs[0]);
    // what 🔊 must have done at this level (a 30-second visit, T=30: no gift box and no word puzzle at all — and 低年級 gate 3
    // has no letter either: Ollie leads the commands, the letter and its action came only with the gift box)
    const has = SHORTV || DECKV ? { box: 0, puzzle: 0 } : s.has, none = SHORTV ? "a 30-second visit has none" : "this gate has none at this level";
    const need = (has.box ? ["box by 🔊"] : []).concat(["scratch by 🔊"], L === 1 ? (SHORTV && g === 3 ? [] : ["letter by 🔊", "🔊 action"]) : has.puzzle ? ["tiles by 🔊"] : [], L === 3 ? ["word by 🔊"] : [], g === 4 ? ["cards by 🔊"] : []);
    if (!has.box && !DECKV && n["box by 🔊"]) bad.push("a gift box opened, but " + none);
    if (L >= 2 && !has.puzzle && !DECKV && n["tiles by 🔊"]) bad.push("word tiles came, but " + (SHORTV ? none : "this gate has no puzzle"));
    need.forEach((k) => { if (!n[k]) bad.push("never happened: " + k); });
    // the review games: every listening card found, every word order put in place, every letter chosen by 🔊
    const xn = (f) => (s.extras || []).filter((x) => x === f).length;
    if (XR && (s.extras || []).length !== XR) bad.push(`${(s.extras || []).length} review games, not ${XR}`);
    if (s.did.xcards !== xn("tap")) bad.push(`🔊 found ${s.did.xcards} cards in ${xn("tap")} listening games`);
    if (s.did.xtiles !== xn("build")) bad.push(`🔊 put ${s.did.xtiles} of ${xn("build")} review sentences in order`);
    if (s.did.xletters !== xn("abc")) bad.push(`🔊 chose ${s.did.xletters} letters in ${xn("abc")} letter games`);
    if (XR) n["review games"] = (s.extras || []).join(",");
    line(!bad.length, `gate ${g} ${LV[L]} ${dir ? file : "(online page)"} ${VW}x${VH}`, `${Math.round((Date.now() - t0) / 1000)}s ${JSON.stringify(n)}${bad.length ? " | " + [...new Set(bad)].join(" | ") : ""}`);
    await ctx.close();
  }

  const todo = []; for (const g of gates) for (const L of levels) todo.push([g, L]);
  await Promise.all(Array.from({ length: Math.min(JOBS, todo.length) }, async () => { while (todo.length) { const [g, L] = todo.shift(); await play(g, L).catch((e) => line(false, `gate ${g} ${LV[L]}`, String(e && e.message).slice(0, 200))); } }));
  await b.close(); process.exit(fail ? 1 : 0);
})();
