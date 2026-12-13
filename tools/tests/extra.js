/* THE REVIEW GAMES — 每一關一定玩滿六分鐘 (the teacher, 2026-12-13: 「想辦法設計到每一個關卡都要到操作到六分鐘才可以停止。如果
   六分鐘還沒有到，就繼續出題目…整個畫面就不要停」「遊戲方式可以變化…原則就是要非常簡單…就算他練不出來，也要有一個機制來處理…
   題目的範圍不能超過手冊的範圍」). The games: js/puzzles.js "Extra games" (TC.extraRound, TC.extraDeck, TC.listenTap); when they
   come: the ending in js/station.js; with the clock: tools/tests/pace.js (the stamp near the end of the time).

   node tools/tests/extra.js <base>             (about 25 minutes)
   GATES=1,2 LEVELS=1,3 PARTS=DPW JOBS=3 node tools/tests/extra.js <base>        a part of it   (VIEW=1280x720: P on one screen size)
   D  the decks, in the page, every gate × level (TC.extraDeck): enough to play (ten games or more); only the games of the
      level (低年級: listen & tap + letters; 中／高年級: listen & tap + word order + action; gate 3 中／高年級: action + word
      order); every game is this gate's OWN — a card, a line, an action is a booklet line, an easy word, a command or a picture
      word of this gate and of no other (gate 4: never water, teeth, lunchbox, drink or brush, the words of other gates on its
      monster cards); a letter is one this gate does not ask (rule D of js/content.js); nothing twice in one deck; every card
      has a picture (one of our drawings that exists, or an emoji); every line Ollie says there has a clip in the voice that
      says it (a line that falls back to Bella / Liam is listed; a line without a clip fails — never a computer voice)
   P  played, every gate × level (?t=0&xr=<the length of the deck>): Enter through the gate, then the whole deck, each game
      finished another way in turn — listen & tap: the right card · a wrong card first · Enter · 🔊 聽示範 · ⏭ 跳過; word order:
      the tiles in order · Enter · 🔊 · ⏭; action: 做好了 · Enter · ⏭ · by itself · 🔊 then 做好了; letter: the right one ·
      Enter · 🔊 · ⏭. It fails on a page error, a line the computer voice was asked to read (a fake US voice records it), a
      game that is not of the deck or comes twice, a game that does not end in 40 s, a page that scrolls, a panel off the
      screen, a card / tile / letter / 做好了 under 🔊 聽示範 · ⏭ 跳過 or covered (a finger at its middle reaches something
      else), a card whose words do not fit it, not three different cards, a wrong card that does not drop out, a star counter
      that does not go up
   W  waiting — a group that does not answer: the listening game takes one wrong card away after 8 s, the other one after
      15 s, and the right card waves (gate 1 中年級, gate 3 低年級); when the time of the visit is up (the scratch card is
      due), a game nobody finishes ends by itself — listen & tap and the letter after 18 s, the word order after 15 s
      without a tap — and the visit goes on to the stamp (gate 2 低年級, gate 6 中年級) */
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8767";
const GATES = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), LEVELS = (process.env.LEVELS || "1,2,3").split(",").map(Number);
const PARTS = process.env.PARTS || "DPW", JOBS = +(process.env.JOBS || 3);
const LV = { 1: "低年級", 2: "中年級", 3: "高年級" };
const VIEW = /^\d+x\d+$/.test(process.env.VIEW || "") ? { width: +process.env.VIEW.split("x")[0], height: +process.env.VIEW.split("x")[1] } : null; // VIEW=1280x720: one size for every play
const SIZES = [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 1024, height: 768 }, { width: 1280, height: 1024 }, { width: 2560, height: 1080 }, { width: 1280, height: 720 }];
let fails = 0; const notes = [];
const say = (ok, msg) => { if (!ok) fails++; console.log((ok ? "PASS " : "FAIL ") + msg); };

// a US-English computer voice that only writes down what it is asked to read (the game must never ask it)
const FAKE_TTS = () => {
  window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  const v = [{ name: "Fake US English", lang: "en-US", localService: true }];
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => v, cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 400); } } });
};

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  async function open(g, lv, q, vp) {
    const ctx = await b.newContext({ viewport: vp || SIZES[0] }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(String(e.message || e).slice(0, 160)));
    p.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_|Failed to load resource/.test(m.text())) errs.push("console: " + m.text().slice(0, 140)); });
    await p.addInitScript(FAKE_TTS);
    await p.goto(`${base}/station.html?gate=${g}&lv=${lv}&${q}`, { waitUntil: "load" });
    await p.waitForFunction(() => window.TC && TC.extraRound && TC.extraDeck && document.getElementById("startBtn"), null, { timeout: 30000 });
    await p.waitForTimeout(700);
    return { ctx, p, errs };
  }
  const pool = async (jobs) => { const run = async () => { while (jobs.length) { const j = jobs.shift(); try { await j(); } catch (e) { say(false, "crashed: " + String(e.message).slice(0, 200)); } } }; await Promise.all(Array.from({ length: JOBS }, run)); };

  /* ---------- D: the decks ---------- */
  if (PARTS.includes("D")) for (const g of GATES) {
    const { ctx, p, errs } = await open(g, 2, "t=0");
    const res = await p.evaluate((levels) => {
      const C = TC_CONTENT, norm = (s) => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
      const itIs = (w) => (/^(teeth|hands)$/.test(w) ? "They're " + w + "." : "It's " + (/^(water)$/.test(w) ? "" : /^[aeiou]/.test(w) ? "an " : "a ") + w + ".");
      /** what belongs to gate n: its sentences, its easy words / command words / picture words, the letters it asks */
      const own = (n) => {
        const G = C.gates[n], rows = (G.key === "rescue" ? G.scenes : G.key === "talk" ? (G.qa || []).concat(G.finale ? [G.finale] : []) : G.key === "chant" ? G.lines : G.key === "story" ? G.pages : []) || [];
        const lines = new Set(), easy = new Set(), letters = new Set(), add = (s) => s && lines.add(norm(s));
        rows.forEach((x) => add(x.say)); (G.actions || []).forEach((x) => add(x.say)); if (G.wake) add(G.wake.say); if (G.quiet) add(G.quiet.say); if (G.ending) add(G.ending.say);
        ((C.sentences || {})[n] || []).forEach((x) => add(x.s)); ((C.boxes || {})[n] || []).forEach((x) => add(x.text));
        rows.concat((C.boxes || {})[n] || []).forEach((x) => { if (x.low) { const w = TC.lowAction(x.low).w; easy.add(norm(w)); letters.add(w.charAt(0).toUpperCase()); } });
        if (G.key === "monster") { (G.words || []).filter((x) => x.ask || G.words.filter((y) => y.L === x.L).length < 2).forEach((x) => { easy.add(norm(x.w)); add(itIs(x.w)); }); (G.words || []).forEach((x) => letters.add(x.w.charAt(0).toUpperCase())); }
        if (G.key === "tpr") (G.actions || []).forEach((x) => easy.add(norm(x.w)));
        return { lines, easy, letters, key: G.key };
      };
      const g = TC.gate, mine = own(g), others = Object.keys(C.gates).map(Number).filter((n) => n !== g).map((n) => [n, own(n)]);
      const inOther = (kind, v) => others.filter(([, o]) => o[kind].has(norm(v))).map(([n]) => n);
      /** the line Ollie says, as TC.speak plays it: every piece must have a clip, in the voice that is meant to say it */
      const clip = (text, opt) => {
        const voice = opt.voice || TC.voiceOf("host"), line = opt.human != null && !TC.canSayHuman(text) ? opt.human : text, pcs = TC.voicePieces(line);
        if (!pcs.length || !pcs.every((x) => x.clip)) return { bad: `"${line}" has no clip` };
        const fb = pcs.filter((x) => TC.voiceUsed(x.clip, voice) !== voice).map((x) => `"${x.clip}" ${voice}→${TC.voiceUsed(x.clip, voice)}`);
        return fb.length ? { fb: fb.join(", ") } : {};
      };
      const out = [];
      for (const lv of levels) {
        const deck = TC.extraDeck(g, lv), bad = [], fb = [], by = {}, seen = new Set();
        const allowed = lv === 1 ? ["tap", "abc"] : mine.key === "tpr" ? ["act", "build"] : ["tap", "build", "act"];
        if (deck.length < 10) bad.push(`only ${deck.length} games`);
        for (const it of deck) {
          by[it.form] = (by[it.form] || 0) + 1;
          const id = it.form + ":" + it.key; if (seen.has(id)) bad.push(`${id} twice`); seen.add(id);
          if (allowed.indexOf(it.form) < 0) bad.push(`${id}: not a game of ${lv === 1 ? "低年級" : "中／高年級"} here`);
          const chk = (r) => { if (r.bad) bad.push(`${id}: ${r.bad}`); if (r.fb) fb.push(`${id}: ${r.fb}`); };
          if (it.form === "tap") {
            const c = it.card;
            if (!c || !(it.cards || []).length) { bad.push(`${id}: no card`); continue; }
            if (lv === 1 && mine.key !== "tpr") { if (!mine.easy.has(norm(c.key))) bad.push(`${id}: "${c.key}" is not an easy word of this gate`); const o = inOther("easy", c.key); if (o.length) bad.push(`${id}: "${c.key}" is a word of gate ${o.join(", ")}`); }
            else { if (!mine.lines.has(norm(c.say))) bad.push(`${id}: "${c.say}" is not a line of this gate`); const o = inOther("lines", c.say); if (o.length) bad.push(`${id}: "${c.say}" is a line of gate ${o.join(", ")}`); }
            if (c.src && !mine.lines.has(norm(c.src))) bad.push(`${id}: its line "${c.src}" is not of this gate`);
            const kinds = new Set(it.cards.map((x) => x.text + "|" + x.pic)); if (kinds.size < 3) bad.push(`${id}: fewer than three different cards`);
            for (const x of it.cards) {
              if (!x.pic) bad.push(`card "${x.text}": no picture`);
              else if (String(x.pic).charAt(0) === "@" && !(TC.ART && TC.ART[String(x.pic).slice(1)])) bad.push(`card "${x.text}": the drawing ${x.pic} does not exist`);
            }
            chk(clip(c.say, Object.assign({}, c.human ? { human: c.human } : {}, c.who === "model" ? { voice: TC.voiceOf("model") } : {})));
          } else if (it.form === "abc") {
            if (mine.letters.has(it.letter)) bad.push(`${id}: the gate asks this letter already`);
            if ("ABCDEFGHIJKLMNOPRSTUVWY".indexOf(it.letter) < 0) bad.push(`${id}: not a letter of the letter question`);
          } else if (it.form === "build") {
            const n = String(it.say).trim().split(/\s+/).length;
            if (!mine.lines.has(norm(it.say))) bad.push(`${id}: not a line of this gate`);
            const o = inOther("lines", it.say); if (o.length) bad.push(`${id}: a line of gate ${o.join(", ")}`);
            if (n < 3 || n > 5) bad.push(`${id}: ${n} words`);
            chk(clip(it.say, { voice: TC.voiceOf("model") }));
          } else if (it.form === "act") {
            if (mine.key === "tpr") { if (!mine.lines.has(norm(it.say))) bad.push(`${id}: not a command of this gate`); chk(clip(it.opt && it.opt.say, {})); }
            else {
              const w = TC.lowAction(it.word).w; if (!mine.easy.has(norm(w))) bad.push(`${id}: "${w}" is not a word of this gate`);
              const o = inOther("easy", w); if (o.length) bad.push(`${id}: "${w}" is a word of gate ${o.join(", ")}`);
              chk(clip(w.charAt(0).toUpperCase() + w.slice(1) + "!", { human: w.toLowerCase() }));
            }
            if (it.src && !mine.lines.has(norm(it.src))) bad.push(`${id}: its line "${it.src}" is not of this gate`);
          }
        }
        out.push({ lv, n: deck.length, by, bad, fb });
      }
      return out;
    }, LEVELS);
    for (const r of res) {
      say(!r.bad.length && !errs.length, `D gate ${g} ${LV[r.lv]}: ${r.n} games ${JSON.stringify(r.by)}${r.bad.length ? " — " + r.bad.slice(0, 6).join(" · ") : ""}${errs.length ? " · ERR " + errs[0] : ""}`);
      for (const f of r.fb) notes.push(`gate ${g} ${LV[r.lv]}: a voice has no clip of its own, another voice says it — ${f}`);
    }
    await ctx.close();
  }

  /* ---------- P: every game of a deck, played ---------- */
  const look = (p) => p.evaluate(() => {
    const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const meet = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const dockEl = document.getElementById("tdock"), dockOn = dockEl && getComputedStyle(dockEl).display !== "none", dock = dockOn ? R(dockEl) : null;
    const W = innerWidth, H = innerHeight, bad = [];
    const reach = (e, name) => {
      const r = R(e); if (!(r.w > 0 && r.h > 0)) return;
      if (r.l < -1 || r.t < -1 || r.r > W + 1 || r.b > H + 1) bad.push(`${name} off the screen`);
      if (dock && meet(r, dock)) bad.push(`${name} under 🔊 / ⏭`);
      const x = r.l + r.w / 2, y = r.t + r.h / 2, top = document.elementFromPoint(x, y);
      if (top && !(e === top || e.contains(top))) bad.push(`${name} covered by ${top.id ? "#" + top.id : top.className || top.tagName}`);
    };
    const se = document.scrollingElement; if (se.scrollHeight > H + 1 || se.scrollWidth > W + 1) bad.push(`the page scrolls (${se.scrollWidth}×${se.scrollHeight})`);
    const xr = document.querySelector(".xr"), out = { bad, kind: "" };
    if (xr) {
      out.kind = "tap"; const xb = R(xr); if (xb.t < 0 || xb.b > H || xb.l < 0 || xb.r > W) bad.push("the listening panel off the screen");
      if (dock && meet(xb, dock)) bad.push("the listening panel under 🔊 / ⏭");
      if (!dockOn) bad.push("no 🔊 / ⏭ beside the listening game");
      const cards = [...xr.querySelectorAll(".xr-card")]; out.cards = cards.length;
      if (cards.length !== 3) bad.push(`${cards.length} cards`);
      if (new Set(cards.map((c) => c.textContent.trim())).size !== cards.length) bad.push("two cards with the same words");
      cards.forEach((c, i) => {
        if (c.classList.contains("gone")) return;
        reach(c, `card ${i + 1}`);
        const t = c.querySelector(".xr-txt"); if (t && (t.scrollHeight > t.clientHeight + 2 || t.scrollWidth > t.clientWidth + 2)) bad.push(`the words of card ${i + 1} do not fit ("${t.textContent}")`);
        const lh = t ? parseFloat(getComputedStyle(t).lineHeight) || 1 : 1; if (t && t.getBoundingClientRect().height > lh * 3.2) bad.push(`card ${i + 1} has more than three lines ("${t.textContent}")`);
      });
      out.bottom = Math.round(xb.b); out.dockTop = dock ? Math.round(dock.t) : null;
    }
    const pz = document.querySelector(".pz");
    if (pz && pz.querySelector(".bank")) { out.kind = "build"; [...pz.querySelectorAll(".bank .tile, .slots .tile")].forEach((t, i) => reach(t, `tile "${t.textContent}"`)); if (!dockOn) bad.push("no 🔊 / ⏭ beside the word tiles"); }
    const ab = document.querySelector(".ab");
    if (ab) { out.kind = "act"; const d = ab.querySelector(".done"); if (d) reach(d, "做好了"); const w = ab.querySelector(".txt .w"), tx = ab.querySelector(".txt");
      if (w && tx && w.scrollWidth > tx.clientWidth + 2) bad.push(`the line "${w.textContent}" does not fit`); if (!dockOn) bad.push("no 🔊 / ⏭ beside the action"); }
    const abc = [...document.querySelectorAll("#talk.show.in #kLine .abc-btn")];
    if (abc.length) { out.kind = "abc"; abc.forEach((x) => reach(x, `letter ${x.textContent}`)); }
    return out;
  });
  const starN = (p) => p.evaluate(() => { const n = document.querySelector("#pips .pip-n"); return n ? +n.textContent || 0 : 0; });
  async function playDeck(g, lv, vi) {
    // the length of the deck first (the same games, in another order, are played)
    const vp = VIEW || SIZES[vi % SIZES.length];
    const probe = await open(g, lv, "t=0"); const deck = await probe.p.evaluate((lv) => TC.extraDeck(TC.gate, lv).map((x) => x.form + ":" + x.key), lv); await probe.ctx.close();
    const { ctx, p, errs } = await open(g, lv, `t=0&xr=${deck.length}`, vp);
    await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    const t0 = Date.now(), bad = [], how = {}; let k = 0, stars0 = -1, skippedAbc = 0, stamp = false;
    // the gate itself: the teacher's Enter
    while (Date.now() - t0 < 300000) {
      const st = await p.evaluate(() => ({ n: TC.pace.extras.length, stamp: !!document.querySelector(".overlay .stamp"), talk: !!document.querySelector("#talk.show.in"), quiet: TC.isQuiet(), pend: !!TC.pending }));
      if (st.n || st.stamp) break;
      if ((st.talk && !st.quiet) || (!st.talk && st.pend)) { await p.keyboard.press("Enter"); await p.waitForTimeout(450); } else await p.waitForTimeout(150);
    }
    // the review games, one by one
    while (Date.now() - t0 < 900000) {
      const st = await p.evaluate(() => ({ n: TC.pace.extras.length, last: TC.pace.extras[TC.pace.extras.length - 1] || null, stamp: !!document.querySelector(".overlay .stamp") }));
      if (st.stamp) { stamp = true; break; }
      if (st.n <= k) { await p.waitForTimeout(120); continue; }
      k = st.n; const it = st.last, id = it.form + ":" + it.key, tGame = Date.now();
      if (stars0 < 0) stars0 = await starN(p) - 0;
      const s = (k - 1) % (it.form === "tap" ? 5 : 4);
      // wait for the game's screen
      const sel = { tap: ".xr .xr-card", build: ".pz .bank .tile", act: ".ab .done", abc: "#talk.show.in #kLine .abc-btn" }[it.form];
      try { await p.waitForSelector(sel, { timeout: 12000 }); } catch (e) { bad.push(`${id}: its screen did not come`); continue; }
      // the panel has flown in (its own animation has ended: a busy machine draws it later than the clock says)
      await p.waitForFunction(() => { const e = document.querySelector(".xr, .pz, .ab"); return !e || !e.getAnimations || e.getAnimations().every((a) => a.playState !== "running" || (a.effect && a.effect.getTiming().iterations === Infinity)); }, null, { timeout: 4000 }).catch(() => {});
      await p.waitForTimeout(300);
      const L = await look(p); for (const x of L.bad) bad.push(`${id}: ${x}`);
      const quietEnd = async () => { for (let i = 0; i < 60 && (await p.evaluate(() => TC.isQuiet())); i++) await p.waitForTimeout(100); };
      const ended = async () => { // the screen of this game has gone (or the next game has begun)
        for (let i = 0; i < 400; i++) { const e = await p.evaluate(([n, f]) => TC.pace.extras.length > n || !!document.querySelector(".overlay .stamp") ||
            (f === "tap" ? !document.querySelector(".xr") : f === "build" ? !document.querySelector(".pz") : f === "act" ? !document.querySelector(".ab") : !document.querySelector("#talk.show.in #kLine .abc-btn")), [k, it.form]);
          if (e) return true; await p.waitForTimeout(100); }
        return false;
      };
      let way = "";
      if (it.form === "tap") {
        await quietEnd();
        if (s === 0) { way = "the right card"; await p.click('.xr .xr-card[data-ok="1"]', { force: true }); }
        else if (s === 1) { way = "a wrong card first"; await p.click(".xr .xr-card:not([data-ok])", { force: true }); await p.waitForTimeout(900);
          const gone = await p.evaluate(() => document.querySelectorAll(".xr .xr-card.gone").length); if (gone !== 1) bad.push(`${id}: the wrong card did not drop out (${gone} gone)`);
          await p.click('.xr .xr-card[data-ok="1"]', { force: true }); }
        else if (s === 2) { way = "Enter"; await p.keyboard.press("Enter"); }
        else if (s === 3) { way = "🔊 聽示範"; await p.click("#dockHear"); }
        else { way = "⏭ 跳過"; await p.click("#dockSkip"); }
        await p.waitForTimeout(300);
        const ok = await p.evaluate(() => !!document.querySelector(".xr .xr-card.ok") || !document.querySelector(".xr"));
        if (!ok && s !== 3) bad.push(`${id}: ${way} did not find the card`);
      } else if (it.form === "build") {
        if (s === 0) { way = "the tiles in order"; const words = String(it.say).trim().split(/\s+/);
          for (let i = 0; i < words.length; i++) { const done = await p.evaluate(() => !!document.querySelector(".pz.ok") || !document.querySelector(".pz .bank .tile")); if (done) break;
            const tiles = await p.$$(".pz .bank .tile"); let hit = null; for (const t of tiles) if ((await t.textContent()).trim() === words[i]) { hit = t; break; }
            if (!hit) { bad.push(`${id}: no tile "${words[i]}"`); break; } await hit.click(); await p.waitForTimeout(350); } }
        else if (s === 1) { way = "Enter"; await p.keyboard.press("Enter"); }
        else if (s === 2) { way = "🔊 聽示範"; await p.click("#dockHear"); }
        else { way = "⏭ 跳過"; await p.click("#dockSkip"); }
      } else if (it.form === "act") {
        if (s === 0) { way = "做好了"; await p.waitForTimeout(1200); await p.click(".ab .done"); }
        else if (s === 1) { way = "Enter"; await p.waitForTimeout(1200); await p.keyboard.press("Enter"); }
        else if (s === 2) { way = "⏭ 跳過"; await p.waitForTimeout(1200); await p.click("#dockSkip"); }
        else { way = "by itself"; }
      } else if (it.form === "abc") {
        await quietEnd();
        if (s === 0) { way = "the right letter"; await p.click('#kLine .abc-btn[data-ok="1"]'); }
        else if (s === 1) { way = "Enter"; await p.keyboard.press("Enter"); }
        else if (s === 2) { way = "🔊 聽示範"; await p.click("#okBtn ~ #hearBtn, #hearBtn"); }
        else { way = "⏭ 跳過"; await p.click("#skipBtn"); skippedAbc++; }
      }
      how[it.form + " · " + way] = (how[it.form + " · " + way] || 0) + 1;
      if (!(await ended())) bad.push(`${id} (${way}): did not end in 40 s`);
      const secs = (Date.now() - tGame) / 1000; if (secs > 40) bad.push(`${id}: took ${secs.toFixed(0)} s`);
    }
    // after the last game: the scratch card and the stamp (no clock: the teacher's Enter)
    for (let i = 0; i < 400 && !stamp; i++) { stamp = await p.evaluate(() => !!document.querySelector(".overlay .stamp")); if (!stamp) { const pend = await p.evaluate(() => !!TC.pending || !!document.querySelector(".sc-ov")); if (pend) await p.keyboard.press("Enter"); await p.waitForTimeout(300); } }
    const fin = await p.evaluate(() => ({ extras: TC.pace.extras.map((x) => x.form + ":" + x.key), tts: window.__tts || [] }));
    const stars1 = await starN(p);
    await ctx.close();
    const twice = fin.extras.filter((x, i) => fin.extras.indexOf(x) !== i), notDeck = fin.extras.filter((x) => deck.indexOf(x) < 0), missing = deck.filter((x) => fin.extras.indexOf(x) < 0);
    if (twice.length) bad.push("twice: " + twice.join(", ")); if (notDeck.length) bad.push("not of the deck: " + notDeck.join(", ")); if (missing.length) bad.push("not played: " + missing.join(", "));
    if (fin.tts.length) bad.push("the computer voice was asked to read: " + [...new Set(fin.tts)].join(" | "));
    if (!stamp) bad.push("no stamp at the end");
    if (stars1 - stars0 !== fin.extras.length - skippedAbc) bad.push(`the star counter went from ${stars0} to ${stars1} in ${fin.extras.length} games (${skippedAbc} letters skipped: no star)`);
    say(!bad.length && !errs.length, `P gate ${g} ${LV[lv]} ${vp.width}×${vp.height}: ${fin.extras.length} of ${deck.length} games in ${Math.round((Date.now() - t0) / 1000)} s, stars ${stars0} → ${stars1}` +
      (bad.length ? " — " + bad.slice(0, 8).join(" · ") + (bad.length > 8 ? ` · (+${bad.length - 8})` : "") : "") + (errs.length ? " · ERR " + errs[0] : ""));
    return how;
  }
  if (PARTS.includes("P")) {
    const ways = {}, jobs = []; let vi = 0;
    for (const g of GATES) for (const lv of LEVELS) { const v = vi++; jobs.push(async () => { const h = await playDeck(g, lv, v); for (const k of Object.keys(h)) ways[k] = (ways[k] || 0) + h[k]; }); }
    await pool(jobs);
    console.log("     finished by: " + Object.keys(ways).sort().map((k) => `${k} ${ways[k]}`).join(" · "));
  }

  /* ---------- W: a group that waits ---------- */
  if (PARTS.includes("W")) {
    const hints = async (g, lv) => {
      const { ctx, p, errs } = await open(g, lv, "t=0&xr=1");
      await p.keyboard.press("Enter"); await p.waitForTimeout(500);
      for (let i = 0; i < 1500; i++) { const st = await p.evaluate(() => ({ x: !!document.querySelector(".xr"), talk: !!document.querySelector("#talk.show.in"), quiet: TC.isQuiet(), pend: !!TC.pending, n: TC.pace.extras.length }));
        if (st.x) break; if (!st.n && ((st.talk && !st.quiet) || (!st.talk && st.pend))) await p.keyboard.press("Enter"); await p.waitForTimeout(st.n ? 100 : 420); }
      for (let i = 0; i < 80 && (await p.evaluate(() => TC.isQuiet())); i++) await p.waitForTimeout(100); // Ollie has said the line
      const t = Date.now(), at = (s) => p.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t)));
      const count = () => p.evaluate(() => ({ gone: document.querySelectorAll(".xr .xr-card.gone").length, hint: !!document.querySelector('.xr .xr-card.hint[data-ok="1"] .xr-hand'), cards: document.querySelectorAll(".xr .xr-card").length }));
      await at(6.5); const a = await count(); await at(9.5); const c = await count(); await at(13.5); const d = await count(); await at(16.8); const e = await count();
      const anim = await p.evaluate(() => { const x = document.querySelector('.xr .xr-card[data-ok="1"]'); return x ? getComputedStyle(x).animationName : ""; });
      await p.click('.xr .xr-card[data-ok="1"]', { force: true }); await p.waitForTimeout(400);
      const ok = await p.evaluate(() => !!document.querySelector(".xr .xr-card.ok") || !document.querySelector(".xr"));
      await ctx.close();
      const good = a.gone === 0 && !a.hint && c.gone === 1 && !c.hint && d.gone === 1 && e.gone === 2 && e.hint && /xrHint/.test(anim) && ok && !errs.length;
      say(good, `W gate ${g} ${LV[lv]} · nobody taps: wrong cards gone ${a.gone} (6.5 s) → ${c.gone} (9.5 s) → ${d.gone} (13.5 s) → ${e.gone} (16.8 s), the right card waves: ${e.hint ? "yes" : "NO"} (${anim || "no animation"}), a tap then: ${ok ? "found" : "NOT found"}${errs.length ? " · ERR " + errs[0] : ""}`);
    };
    const timeUp = async (g, lv, form) => {
      const probe = await open(g, lv, "t=0"); const deck = await probe.p.evaluate((lv) => TC.extraDeck(TC.gate, lv).map((x) => x.form), lv); await probe.ctx.close();
      const upto = deck.indexOf(form) + 1;
      const { ctx, p, errs } = await open(g, lv, `t=0&xr=${upto + 1}`);
      await p.keyboard.press("Enter"); await p.waitForTimeout(500);
      let reached = false;
      for (let i = 0; i < 3000; i++) {
        const st = await p.evaluate(() => ({ n: TC.pace.extras.length, f: (TC.pace.extras[TC.pace.extras.length - 1] || {}).form, talk: !!document.querySelector("#talk.show.in"), quiet: TC.isQuiet(), pend: !!TC.pending, x: !!document.querySelector(".xr .xr-card"), pz: !!document.querySelector(".pz .bank .tile"), abc: !!document.querySelector("#talk.show.in #kLine .abc-btn") }));
        if (st.n === upto && st.f === form && (st.x || st.pz || st.abc)) { reached = true; break; }
        if ((st.talk && !st.quiet) || (!st.talk && st.pend)) await p.keyboard.press("Enter");
        await p.waitForTimeout(420);
      }
      if (!reached) { say(false, `W gate ${g} ${LV[lv]} · time up: the ${form} game did not come`); await ctx.close(); return; }
      // the visit's time is up now: 25 s are left, less than the scratch card and the stamp need
      await p.evaluate(() => { TC.pace.on = true; TC.pace.total = TC.pace.elapsed() + 25; });
      const t = Date.now(); let endAt = 0;
      for (let i = 0; i < 300; i++) { const e = await p.evaluate(([f]) => (f === "tap" ? !!document.querySelector(".xr .xr-card.ok") || !document.querySelector(".xr") : f === "build" ? !!document.querySelector(".pz.ok") || !document.querySelector(".pz") : !!document.querySelector("#kLine .abc-btn.ok") || !document.querySelector("#talk.show.in #kLine .abc-btn")), [form]);
        if (e) { endAt = (Date.now() - t) / 1000; break; } await p.waitForTimeout(200); }
      let stamp = false; for (let i = 0; i < 200 && !stamp; i++) { stamp = await p.evaluate(() => !!document.querySelector(".overlay .stamp")); if (!stamp) await p.waitForTimeout(250); }
      const n = await p.evaluate(() => TC.pace.extras.length);
      await ctx.close();
      const limit = 20, good = endAt > 0 && endAt <= limit && stamp && n === upto && !errs.length;
      say(good, `W gate ${g} ${LV[lv]} · time up, nobody plays the ${form} game: it ended by itself after ${endAt ? endAt.toFixed(1) + " s" : "— NEVER"} (at most ${limit} s), no further game (${n} played), the stamp ${stamp ? "came" : "did NOT come"}${errs.length ? " · ERR " + errs[0] : ""}`);
    };
    const jobs = [];
    if (GATES.includes(1) && LEVELS.includes(2)) jobs.push(() => hints(1, 2));
    if (GATES.includes(3) && LEVELS.includes(1)) jobs.push(() => hints(3, 1));
    if (GATES.includes(2) && LEVELS.includes(1)) { jobs.push(() => timeUp(2, 1, "tap")); jobs.push(() => timeUp(2, 1, "abc")); }
    if (GATES.includes(6) && LEVELS.includes(2)) jobs.push(() => timeUp(6, 2, "build"));
    await pool(jobs);
  }

  await b.close();
  for (const n of notes) console.log("note: " + n);
  console.log(fails ? `\n${fails} FAILED` : "\nOK  the review games are this gate's own, simple, never stuck, and in reach of the teacher's buttons");
  process.exit(fails ? 1 : 0);
})();
