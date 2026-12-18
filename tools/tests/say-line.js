/* 🦉 念題目 and "tap an English sentence and Ollie says it" (the teacher, 2026-12-07: 「老師可按英語句子代替自己發音
   要多一個按鈕讓老師按以自動念句子」).  A finger plays one gate at every level and, at the first questions, tries what a
   teacher would do instead of speaking English herself. The test fails when
     - 🦉 念題目 cannot be reached by a finger at a question, or it does not say Ollie's line again (the Teacher line of the
       bar), or it gives the answer away (a model sentence is played, the 高年級 blank fills, the 低年級 letter is pressed);
     - a tap on the Teacher line or on Ollie's subtitle bubble does not say the line again, or the key R does not;
     - a tap on the child's sentence: 中年級 — Ollie does not read it; 高年級 — it is read while the blank is still open, or it
       is not read after the right word was picked; 低年級 — anything is said while the letter task is open;
     - a sentence marked data-say (gate 6's page, the sentence out of the gift box; gates 2, 3, 5 between two questions when
       there is a quiet moment) is not said when tapped, is said in the wrong voice, or is said although its answer word is
       still covered;
     - a row of the 📋 list marked 🔈 is not said when tapped, or the list does not fit the screen (it scrolls, a row is off
       the screen, the close button is out of reach);
     - TWO VOICES are heard at once at any moment of the play — also when the teacher presses 🦉 and then ✓ or 🔊 straight
       away (the line that is still being said has to stop);
     - any line is read by the computer voice, the page saw a mouse pointer, or the page had an error.
   usage: node tools/tests/say-line.js <baseUrl of english-quest> [dir with the classroom files | -]
          GATES=2,5 LEVELS=2,3 JOBS=2 in front to choose. */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const base = process.argv[2] || "http://localhost:8767", dir = process.argv[3] && process.argv[3] !== "-" ? path.resolve(process.argv[3]) : "";
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), levels = (process.env.LEVELS || "1,2,3").split(",").map(Number);
const JOBS = +process.env.JOBS || 2, LV = ["", "低年級", "中年級", "高年級"];
const SCENE_SEL = "body > :not(#talk):not(.settings):not(.pz) [data-say], body > [data-say]";

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let fail = 0;
  const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };

  async function play(g, L) {
    const file = dir ? fs.readdirSync(dir).find((x) => new RegExp("(^gate" + g + "-|第" + g + "關).*\\.html$").test(x)) : "";
    if (dir && !file) return line(false, "gate " + g, "no file for it in " + dir);
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, hasTouch: true, offline: !!dir }), p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => {
      window.__ptr = { touch: 0, mouse: 0, pen: 0 }; addEventListener("pointerdown", (e) => { window.__ptr[e.pointerType] = (window.__ptr[e.pointerType] || 0) + 1; }, true);
      window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [{ name: "Fake US English", lang: "en-US" }], cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 300); } } }); } catch (e) {}
      window.__reach = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!(r.width > 20 && r.height > 20) || c.visibility === "hidden" || c.display === "none" || +c.opacity < 0.2) return false;
        const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (top === e || e.contains(top)); };
      // two voices at once? every clip is an <audio> element: whenever one starts, no other may still be playing
      window.__clips = new Set(); window.__overlap = []; window.__plays = 0;
      const name = (a) => { const s = String(a.currentSrc || a.src || ""); return s.startsWith("data:") || s.startsWith("blob:") ? s.slice(0, 22) + "…" + s.length : s.split("/").slice(-2).join("/"); };
      const play0 = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { const r = play0.apply(this, arguments); window.__plays++; window.__clips.add(this);
        const live = [...window.__clips].filter((a) => !a.paused && !a.ended); if (live.length > 1) window.__overlap.push(live.map(name).join(" + "));
        return r; };
    });
    // BREAK=1: the same play with the "one voice at a time" rule switched off — the test must then FAIL (this proves it can hear two voices)
    if (process.env.BREAK && !dir) await p.route(/\/js\/core\.js/, async (route) => { const r = await route.fetch(); let body = await r.text(); const a = "if (sayOn > 0 && curClip)", m = "if (modelOn > 0 && curClip)";
      if (!body.includes(a) || !body.includes(m)) throw new Error("BREAK: the rule was not found in core.js"); body = body.replace(a, "if (false)").replace(m, "if (false)"); await route.fulfill({ response: r, body }); });
    await p.goto(dir ? "file://" + encodeURI(path.join(dir, file)) + "?t=0" : `${base}/station.html?gate=${g}&lv=1&t=0`); await p.waitForTimeout(1500);
    await p.evaluate(() => { // what is said, by which voice; the model sentences; the questions
      window.__said = []; window.__human = 0; window.__model = []; window.__askN = 0;
      const s = TC.speak; TC.speak = function (t, o) { window.__said.push({ t: String(t), v: (o && o.voice) || "" }); return s.apply(this, arguments); };
      const sh = TC.sayHuman; TC.sayHuman = function () { window.__human++; return sh.apply(this, arguments); };
      const m = TC.model; TC.model = function (t) { window.__model.push(String(t)); return m.apply(this, arguments); };
      const a = TC.ask; TC.ask = function () { window.__askN++; return a.apply(this, arguments); };
      // the robot's own race: its blind 🔊 between two questions needs 0.3–0.8 s from the look to the touch on a busy machine, and
      // a question that opens in that time is answered by it (高年級: the blank is filled, 低年級: the letter pressed) — as it would be
      // for a teacher who presses 🔊 at that instant. Such a question is no place to try 🦉 on: the page notes it here.
      const hm = TC.hearModel; TC.hearModel = function () { if (document.querySelector("#talk.show")) window.__metAsk = window.__askN; return hm.apply(this, arguments); };
    });
    const n = {}, count = (k) => { n[k] = (n[k] || 0) + 1; }, bad = [], soft = [];
    const tapAt = async (x, y) => p.touchscreen.tap(x, y);
    const tap = async (sel, k) => { const el = await p.$(sel); if (!el) return false; const q = await el.boundingBox().catch(() => null); if (!q || !q.width) return false; await tapAt(q.x + q.width / 2, q.y + q.height / 2); if (k) count(k); return true; };
    const until = async (fn, ms, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await p.waitForTimeout(120); } return false; };
    const quiet = () => until(() => !TC.isQuiet(), 12000); // Ollie has finished his line (and the 0.9 s after it)
    const norm = (t) => String(t || "").replace(/_+/g, "").replace(/\s+/g, " ").trim();
    const snap = () => p.evaluate(() => ({ said: window.__said.length, human: window.__human, model: window.__model.length, tts: window.__tts.length }));
    // after a tap: was a line said (a clip, not the computer voice)? which one?
    const spoke = async (s0, ms) => { await until((k) => window.__said.length > k.said || window.__model.length > k.model, ms || 2500, s0); await p.waitForTimeout(250);
      return p.evaluate((k) => ({ said: window.__said.slice(k.said), human: window.__human - k.human, model: window.__model.slice(k.model), tts: window.__tts.slice(k.tts) }), s0); };
    const silent = async (s0) => { await p.waitForTimeout(1300); return p.evaluate((k) => window.__said.length === k.said && window.__model.length === k.model && window.__tts.length === k.tts, s0); };

    const room = await p.evaluate(() => !!document.querySelector(".lvl-room .lr-b"));
    if (room) { const bs = await p.$$(".lvl-room .lr-b"), q = await bs[L - 1].boundingBox(); await tapAt(q.x + q.width / 2, q.y + q.height / 2); } else await tap(`#lvSwitch [data-l="${L}"]`);
    await p.waitForTimeout(300); await tap("#startBtn"); await p.waitForTimeout(800);

    /* ---- the teacher's ways to have a line said, tried at one open question ---- */
    async function barChecks() {
      await quiet();
      const q0 = await p.evaluate(() => { const q = (s) => document.querySelector(s), tl = q("#tLine"), kl = q("#kLine");
        return { teacher: tl ? [...tl.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join(" ") : "", blank: !!kl.querySelector(".w.blank"), abc: !!kl.querySelector(".abc-opts"),
          sentence: [...kl.querySelectorAll(".w")].map((w) => w.dataset.t).join(" "), say: window.__reach(q("#sayBtn")) }; });
      const want = norm(q0.teacher);
      // 1. 🦉 念題目
      if (!q0.say) { bad.push("🦉 念題目 cannot be reached by a finger"); return; }
      let s0 = await snap(); await tap("#sayBtn", "🦉"); let r = await spoke(s0);
      if (!r.said.length) bad.push("🦉 said nothing");
      else { if (want && norm(r.said[0].t) !== want) bad.push(`🦉 said "${r.said[0].t}", the bar asks "${want}"`); if (!r.human) bad.push("🦉: no clip was played"); }
      if (r.model.length) bad.push("🦉 played the model sentence (the answer)"); if (r.tts.length) bad.push("🦉: computer voice " + r.tts[0]);
      const after = await p.evaluate(() => { const kl = document.querySelector("#kLine"); return { blank: !!kl.querySelector(".w.blank"), abcOk: !!kl.querySelector(".abc-btn.ok"), pickOk: !!kl.querySelector(".pick-btn.ok"), open: !!document.querySelector("#talk.show") }; });
      if (q0.blank && !after.blank) bad.push("🦉 filled the 高年級 blank"); if (after.abcOk || after.pickOk) bad.push("🦉 pressed the answer"); if (!after.open) bad.push("🦉 closed the question");
      await quiet();
      // 2. a tap on the Teacher line, and on Ollie's subtitle bubble
      if (want) { s0 = await snap(); const bx = await (await p.$("#tLine")).boundingBox(); await tapAt(bx.x + Math.min(60, bx.width / 2), bx.y + Math.min(24, bx.height / 2)); count("Teacher line"); r = await spoke(s0);
        if (!r.said.length || norm(r.said[0].t) !== want) bad.push(`a tap on the Teacher line said ${r.said.length ? '"' + r.said[0].t + '"' : "nothing"}`); if (r.model.length) bad.push("the Teacher line played the model sentence");
        await quiet(); }
      // Ollie's bubble is a subtitle: it leaves 2.6 s + 40 ms a letter after his line BEGAN — about one second after he has
      // stopped. So the finger has to be quick: its place is read in the same round trip as the check, and the page notes whether
      // the touch still met the bubble. On a slow machine (two plays at once, gate 5's lights) it came 0.8–1.5 s late and landed
      // on the scene behind: 🦉 then brings the bubble back and the tap is tried once more. A bubble that WAS met and said
      // nothing is the failure; one that was missed twice is written down in the counts, not failed.
      for (let tryN = 0; tryN < 2; tryN++) {
        s0 = await snap();
        const c = await p.evaluate(() => { const e = document.querySelector("#cap.show"); if (!window.__reach(e)) return null; const q = e.getBoundingClientRect(); window.__capHit = null;
          addEventListener("click", (ev) => { window.__capHit = !!(ev.target && ev.target.closest && ev.target.closest("#cap")); }, { capture: true, once: true }); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
        if (!c) break;
        await tapAt(c.x, c.y); r = await spoke(s0);
        if (await p.evaluate(() => window.__capHit)) { count("Ollie's bubble");
          if (!r.said.length || (want && norm(r.said[0].t) !== want)) bad.push(`a tap on Ollie's bubble said ${r.said.length ? '"' + r.said[0].t + '"' : "nothing"}`); if (r.model.length) bad.push("Ollie's bubble played the model sentence");
          await quiet(); break; }
        if (tryN === 0) { await quiet(); await tap("#sayBtn"); await p.waitForTimeout(300); await quiet(); } else count("Ollie's bubble (gone before the finger came)");
      }
      // 3. the key R
      s0 = await snap(); await p.keyboard.press("r"); count("R"); r = await spoke(s0);
      if (!r.said.length || (want && norm(r.said[0].t) !== want)) bad.push("the key R did not say the question again"); if (r.model.length) bad.push("R played the model sentence");
      await quiet();
      // 4. a tap on the child's sentence
      const word = async () => { const w = await p.$("#kLine .w:not(.blank)"), bx = w && (await w.boundingBox()); if (bx) await tapAt(bx.x + bx.width / 2, bx.y + bx.height / 2); return !!bx; };
      if (q0.abc) { // 低年級: the letter task — nothing may be said
        s0 = await snap(); const big = await p.$("#kLine .abc-big"), bx = big && (await big.boundingBox());
        if (bx) { await tapAt(bx.x + bx.width / 2, bx.y + bx.height / 2); count("letter line (silent)"); if (!(await silent(s0))) bad.push("a tap on the 低年級 letter line said something"); }
      } else if (q0.blank) { // 高年級: silent while the blank is open, read once the word is in
        s0 = await snap(); if (await word()) { count("blank open (silent)"); if (!(await silent(s0))) bad.push("a tap on the sentence said it although the 高年級 blank was open"); }
        await tap('#kLine .pick-btn[data-ok="1"]', "right word"); await until(() => !document.querySelector("#kLine .w.blank"), 2000); await p.waitForTimeout(500);
        s0 = await snap(); await word(); count("child's sentence"); r = await spoke(s0);
        if (!r.model.length) bad.push("高年級: a tap on the finished sentence did not read it"); else if (norm(r.model[0]) !== norm(q0.sentence)) bad.push(`the sentence read was "${r.model[0]}", the bar shows "${q0.sentence}"`);
        if (r.tts.length) bad.push("computer voice: " + r.tts[0]);
      } else { // 中年級 (or a question without a blank): Ollie reads the sentence
        s0 = await snap(); if (await word()) { count("child's sentence"); r = await spoke(s0);
          if (!r.model.length) bad.push("a tap on the child's sentence did not read it"); else if (norm(r.model[0]) !== norm(q0.sentence)) bad.push(`the sentence read was "${r.model[0]}", the bar shows "${q0.sentence}"`);
          if (r.tts.length) bad.push("computer voice: " + r.tts[0]); }
      }
      await quiet();
    }
    /* ---- sentences that carry data-say (the scene, the gift box). soft: a try between two questions — the game goes on
            by itself there, so one miss is only a failure when no try at all gets through ---- */
    async function sceneChecks(where, sel, isSoft) {
      if (!isSoft) await quiet();
      const els = await p.evaluate((s) => TC.isQuiet() ? [] : [...document.querySelectorAll(s)].filter((e) => !e.closest(".settings")).map((e) => { const r = e.getBoundingClientRect();
        return { text: e.dataset.say, who: e.dataset.who || "", blank: !!e.querySelector(".blank"), can: TC.canSayHuman(String(e.dataset.say || "").replace(/\s+/g, " ").trim()), reach: window.__reach(e), x: r.left + r.width / 2, y: r.top + r.height / 2,
          voice: e.dataset.who ? TC.voiceOf(e.dataset.who) : "" }; }), sel);
      let did = 0; const out = isSoft ? soft : bad;
      for (const e of els.filter((x) => x.reach).slice(0, isSoft ? 1 : 3)) {
        if (!isSoft) await quiet(); const s0 = await snap(); await tapAt(e.x, e.y);
        if (e.blank || !e.can) { if (isSoft) continue; if (!(await silent(s0))) out.push(`${where}: "${e.text}" was said although ${e.blank ? "its answer word is covered" : "it has no clip"}`); else count(where + " (covered, silent)"); continue; }
        const r = await spoke(s0, isSoft ? 1200 : 2500), mine = r.said.find((x) => norm(x.t) === norm(e.text));
        if (!mine) out.push(`${where}: a tap on "${e.text}" said ${r.said.length ? '"' + r.said[0].t + '"' : "nothing"}`);
        else { if ((mine.v || "") !== e.voice) bad.push(`${where}: "${e.text}" in voice "${mine.v}", expected "${e.voice}"`); if (!r.human) bad.push(`${where}: no clip for "${e.text}"`); did++; count(where); }
        if (r.tts.length) bad.push("computer voice: " + r.tts[0]);
      }
      if (!isSoft) await quiet(); return did;
    }
    /* ---- the 📋 list: two rows marked 🔈 ---- */
    async function listChecks() {
      await quiet(); if (!(await p.evaluate(() => window.__reach(document.querySelector("#helpBtn"))))) return false; // (under the gift-box screen: at the next question)
      await tap("#helpBtn"); await p.waitForTimeout(500);
      const rows = await p.evaluate(() => [...document.querySelectorAll(".settings td[data-say]")].map((e) => { const r = e.getBoundingClientRect(); return { text: e.dataset.say, who: e.dataset.who || "", voice: e.dataset.who ? TC.voiceOf(e.dataset.who) : "", x: r.left + Math.min(40, r.width / 2), y: r.top + r.height / 2, vis: r.top > 0 && r.bottom < innerHeight }; }));
      if (!rows.length) bad.push("the 📋 list has no row a tap can say");
      // ONE page (2026-12-08: the list had grown past the screen, its close button out of sight below): nothing in it scrolls,
      // every row is on the screen and a finger reaches the close button
      const fit = await p.evaluate(() => { const s = document.querySelector(".settings"); if (!s) return "the 📋 list did not open";
        const sc = [s, ...s.querySelectorAll("*")].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => e.scrollHeight + " px of rows in " + e.clientHeight + " px");
        const out = [...s.querySelectorAll("tr")].filter((r) => { const q = r.getBoundingClientRect(); return q.top < 0 || q.bottom > innerHeight; }).length;
        return (sc.length ? "it scrolls (" + sc[0] + ")" : "") + (out ? " " + out + " rows off the screen" : "") + (window.__reach(s.querySelector(".save")) ? "" : " its close button is out of reach"); });
      if (fit) bad.push("the 📋 list does not fit the screen: " + fit.trim());
      const pickRows = [rows.find((x) => x.vis && !x.who), rows.find((x) => x.vis && x.who)].filter(Boolean);
      for (const e of pickRows) { await quiet(); const s0 = await snap(); await tapAt(e.x, e.y); const r = await spoke(s0);
        if (!r.said.length || norm(r.said[0].t) !== norm(e.text)) bad.push(`📋: a tap on "${e.text}" said ${r.said.length ? '"' + r.said[0].t + '"' : "nothing"}`);
        else { if ((r.said[0].v || "") !== e.voice) bad.push(`📋: "${e.text}" in voice "${r.said[0].v}", expected "${e.voice}"`); if (!r.human) bad.push(`📋: no clip for "${e.text}"`); count("📋 row"); }
        if (r.tts.length) bad.push("computer voice: " + r.tts[0]); }
      n["📋 rows with 🔈"] = rows.length;
      await quiet(); await tap(".settings .save"); await p.waitForTimeout(400);
      if (await p.evaluate(() => !!document.querySelector(".settings"))) bad.push("the 📋 list did not close");
      return true;
    }
    /* ---- 🦉 and then ✓ (or 🔊) straight away: the line that is still being said has to stop ---- */
    async function hurry(then) {
      await quiet(); const o0 = await p.evaluate(() => window.__overlap.length), s0 = await snap();
      await tap("#sayBtn"); await until((k) => window.__human > k.human, 1500, s0); await p.waitForTimeout(180); // Ollie has just begun to say it again
      if (then === "twice") { await tap("#hearBtn"); await p.waitForTimeout(350); await tap("#hearBtn", "🦉 then 🔊 🔊 at once"); } // 🔊 pressed twice: the first model line stops too
      else await tap(then === "ok" ? "#okBtn" : "#hearBtn", then === "ok" ? "🦉 then ✓ at once" : "🦉 then 🔊 at once");
      await p.waitForTimeout(2600);
      const o = await p.evaluate((k) => window.__overlap.slice(k), o0); if (o.length) bad.push(`two voices at once after 🦉 + ${then === "ok" ? "✓" : then === "twice" ? "🔊🔊" : "🔊"}: ${o[0]}`);
    }

    const t0 = Date.now(); let done = false, where = "", askSeen = 0, qN = 0, sceneDid = 0, sceneTries = 0, boxDid = 0, boxTried = false, abSeen = false, cardRound = -1, listDone = false, pzIdle = 0, noBar = 0;
    while (Date.now() - t0 < 600000) {
      const st = await p.evaluate((sel) => {
        const R = window.__reach, q = (s) => document.querySelector(s);
        return { stamp: !!q(".overlay .stamp"), wait: !!q(".overlay, .settings"), talk: !!q("#talk.show"), bar: R(q("#hearBtn")), dock: R(q("#dockHear")), askN: window.__askN,
          ab: !!q(".ab"), sc: !!q(".sc-ov"), pz: !!q(".pz"), scNext: R(q(".sc-next")), tiles: !!q(".pz .bank .tile") && !q(".pz.ok"), box: !!q(".pz .mb-row .mb-box") && !q(".mb-box.open, .mb-box.away"), inBox: !!q(".pz .ans [data-say]"),
          cards: !!q(".cards .slot") && !!q(".bubble .b2") && !q("#talk.show") && !!q(".slots b") && /\/ 2/.test((q(".slots b") || {}).textContent || "") ? (q(".slots b").textContent || "").trim() : "",
          abc: !!q("#kLine .abc-btn"), abcOk: !!q("#kLine .abc-btn.ok"), blank: !!q("#kLine .w.blank"),
          free: !TC.isQuiet() && !q(".pz") && [...document.querySelectorAll(sel)].some((e) => !e.querySelector(".blank") && R(e)) };
      }, SCENE_SEL);
      if (st.stamp) { done = true; break; }
      if (!st.pz || st.talk || st.tiles || st.box) pzIdle = 0;
      if (st.wait) { await p.waitForTimeout(300); continue; }
      if (st.sc) { where = "scratch card"; if (st.scNext) { await tap(".sc-next"); await p.waitForTimeout(600); continue; } if (!st.dock) { await p.waitForTimeout(200); continue; }
        await p.waitForTimeout(500); await tap("#dockHear"); await until(() => window.__reach(document.querySelector(".sc-next")), 5000); continue; }
      if (st.ab) { where = "action screen"; if (!abSeen) { abSeen = true; await p.waitForTimeout(900); await quiet(); } await tap(".ab .done"); await p.waitForTimeout(700); continue; }
      abSeen = false;
      // a sentence of the scene with a quiet moment (gate 6: at the question; gates 2, 3, 5: between two questions)
      if (L > 1 && st.free && !sceneDid && sceneTries < 4) { sceneTries++; sceneDid += await sceneChecks("scene", SCENE_SEL, !st.talk); if (!st.talk) continue; }
      if (st.talk) { where = "question";
        // the bar slides in within a second. A 🔊 that still cannot be pressed after 60 looks is a fault of the game, said at once
        // (2026-12-08, gate 6: a style of the story pictures, ".glow", also caught the ✓ and 🔊 buttons when they began to glow
        // for a child who had not answered for 12 s — they became invisible and tiny; this test then waited its ten minutes out)
        if (!st.bar) { if (++noBar > 60) { const d = await p.evaluate(() => ["okBtn", "hearBtn"].map((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(), c = getComputedStyle(e); return `${id} ${Math.round(r.width)}×${Math.round(r.height)} px, opacity ${c.opacity}, class "${e.className}"`; }).join("; "));
            bad.push("at a question the bar's 🔊 聽示範 could not be pressed by a finger (" + d + ")"); break; }
          await p.waitForTimeout(200); continue; }
        noBar = 0;
        if (st.askN !== askSeen) { askSeen = st.askN;
          // (2026-12-08: gates 5 and 6 高年級 failed with "🦉 pressed the answer" — the robot's blind 🔊 had answered the question 50 ms after it opened)
          if (await p.evaluate(() => window.__metAsk === window.__askN)) { count("🔊 met a question that had just come"); await p.waitForTimeout(600);
            // the sentence out of the gift box has this one question only: a blind 🔊 that met it must not skip its try (2026-12-12:
            // gate 3 高年級 of the classroom file failed so once on a busy machine — four such meetings in one play; alone it passed twice)
            if (st.inBox && !boxTried) { boxTried = true; boxDid += await sceneChecks("gift box", ".pz .ans [data-say]"); }
            continue; }
          qN++; await p.waitForTimeout(600);
          if (st.inBox && !boxTried) { boxTried = true; boxDid += await sceneChecks("gift box", ".pz .ans [data-say]"); } // the sentence out of the gift box
          else if (qN === 1) await barChecks();
          if (!listDone) listDone = await listChecks(); // (the question is still open: nothing else speaks meanwhile)
          if (!st.inBox && !st.abc && qN === 2) await hurry("ok"); // … and this answers it
          else if (!st.inBox && !st.abc && qN === 3) await hurry("hear");
          else if (!st.inBox && !st.abc && qN === 4) await hurry("twice");
          continue; }
        if (st.abc && !st.abcOk) { await tap("#hearBtn"); await p.waitForTimeout(600); continue; } // 低年級: 🔊 presses the right letter
        if (st.abc && st.abcOk) { await p.waitForTimeout(300); continue; }
        await tap("#okBtn"); await p.waitForTimeout(700); continue; }
      if (!st.dock) { await p.waitForTimeout(200); continue; }
      if (st.tiles) { where = "sentence tiles"; await p.waitForTimeout(500); await tap("#dockHear"); await until(() => !!document.querySelector(".pz.ok"), 9000); continue; }
      // the box's question opens 0.65 s after the box: wait for IT. (A fixed wait of 0.7 s ended within 50 ms of that moment; on a
      // busy machine the next blind 🔊 below then landed on the question that had just opened and — 低年級 — pressed its letter,
      // and gate 3 低年級 has no other question to try 🦉 and the 📋 list on.)
      if (st.box) { where = "gift boxes"; await p.waitForTimeout(500); await tap("#dockHear"); await until(() => !!document.querySelector(".mb-box.open"), 3000); await until(() => !!document.querySelector("#talk.show"), 4000); continue; }
      if (st.cards && st.cards.startsWith("0")) { where = "picture cards"; if (cardRound !== st.askN) await p.waitForTimeout(300); cardRound = st.askN; await tap("#dockHear"); await until(() => !!document.querySelector("#talk.show"), 15000); continue; }
      if (st.cards) { await p.waitForTimeout(300); continue; }
      // inside the ending (word tiles, gift boxes) every step that needs 🔊 is handled above: what is left there is a moment between
      // two steps, where a blind 🔊 could answer the question that is about to open — wait (10 s at most, then press as before)
      if (st.pz && ++pzIdle <= 50) { await p.waitForTimeout(200); continue; }
      where = "scene"; await tap("#dockHear"); await p.waitForTimeout(1500);
    }
    const s = await p.evaluate(() => ({ ptr: window.__ptr, tts: [...new Set(window.__tts || [])], overlap: [...new Set(window.__overlap)], plays: window.__plays })).catch(() => ({ ptr: {}, tts: [], overlap: [], plays: 0 }));
    if (!done) bad.push("did not reach the stamp (stopped at: " + (where || "the game") + ")");
    if (s.ptr.mouse) bad.push("the page saw a mouse pointer"); if (s.tts.length) bad.push("computer voice: " + s.tts.slice(0, 2).join(" / ")); if (errs.length) bad.push(errs[0]);
    if (s.overlap.length) bad.push(`two voices at once (${s.overlap.length}×): ${s.overlap.slice(0, 2).join(" | ")}`);
    if (!s.plays) bad.push("no clip was played at all (the test could not watch the voices)"); n.clips = s.plays;
    if (!n["🦉"]) bad.push("🦉 was never tried (no question came)");
    if (L > 1 && g === 6 && !sceneDid) bad.push("the sentence of the story page could not be tapped and said");
    if (L > 1 && !sceneDid && soft.length >= 2) bad.push(soft[0] + ` (${soft.length} tries between two questions)`);
    if (L > 1 && !boxDid) bad.push("the sentence out of the gift box could not be tapped and said");
    if (!n["📋 row"]) bad.push("no 📋 row was said");
    line(!bad.length, `gate ${g} ${LV[L]} ${dir ? file : "(online page)"}`, `${Math.round((Date.now() - t0) / 1000)}s ${JSON.stringify(n)}${bad.length ? " | " + [...new Set(bad)].join(" | ") : ""}`);
    await ctx.close();
  }

  const todo = []; for (const g of gates) for (const L of levels) todo.push([g, L]);
  await Promise.all(Array.from({ length: Math.min(JOBS, todo.length) }, async () => { while (todo.length) { const [g, L] = todo.shift(); await play(g, L).catch((e) => line(false, `gate ${g} ${LV[L]}`, String(e && e.message).slice(0, 200))); } }));
  await b.close(); process.exit(fail ? 1 : 0);
})();
