/* The words of the tapped things (the teacher, 2026-12-04: 「點下去要出現英語發音還有英語單字」).
   In every gate a finger taps, on the START screen, every floating picture and every toy, and, after START, every toy
   and every scene thing (gate 3: the hoop and the pennant). After each tap the test checks:
     - the word label (.toy-fx.word) shows the expected English word (and its Chinese), inside the screen, and keeps its
       shape: two lines high, as wide as its words (2026-12-08: in gate 6 the story's own ".spk" rule blew the label up to
       a 389 px square — the label is "toy-fx word spk" when its word is heard; tests/css-scope.js guards the names);
     - the expected word was said, and the sound that played is that word's ElevenLabs clip (toy-voice.js, or el-words /
       voice-m) — and the page never started a computer voice (speechSynthesis). A word waits while Ollie talks (up to
       2.5 s, then it stays silent): when he began a line just as the finger landed, the test waits for him and then wants
       the word (2026-12-12: gate 5's "Your turn!" came at the turntable in every play; the word followed 1.8–2.8 s after
       the tap) — the result line lists these words.
   Then one toy and one scene thing per gate are tapped twice, 0.75 s apart: the second tap (often while the thing is still
   busy with its trick or story) must show and say the word again.
   The expected word of each scene thing is written here again on purpose (not read from js/toys.js), so a wrong
   mapping in toys.js shows up.
   usage: node tools/tests/toy-words.js <baseUrl of english-quest> [dir with the classroom files]
          (with the dir it checks the classroom files INSTEAD of the online pages: run it once without, once with)
          GATES=1,6 in front to choose; SHOTS=<dir> to save a screenshot after one tap per gate. */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const base = process.argv[2] || "http://localhost:8767", dir = process.argv[3] ? path.resolve(process.argv[3]) : "";
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), shots = process.env.SHOTS || "";
// [selector, expected clip key | function(element description) → key]
const SCENE = {
  1: [[".rq .fan", "fan", "fan"], [".rq .bellw", "bell", "bell"], [".rq .siren", "siren", "siren"], [".rq .clk", "clock", "clock"], [".rq .win", "window", "win"], [".rq .desk", "desk", "desk"], [".rq .doorbg", "door", "door"], [".rq .ceil .lamp", "light", "lamp"]],
  2: [[".tk .cannon", "confetti", "cannon"], [".tk .mic", "microphone", "mic"], [".tk .mug", "cup", "mug"], [".tk .onair", "on air", "onair"], [".tk .gsign", "guest", "gsign"], [".tk .cur", "curtain", "cur"], [".tk .aud .p", "audience", "crowd"], [".tk .bug", "tv", "bug"]],
  3: [],
  4: [[".g4 .bgl", (d) => "letter " + d.text.toLowerCase(), "letter"]],
  5: [[".g5 .spk", "speaker", "speaker"], [".g5 .decks", "turntable", "decks"], [".g5 .ballw .ball", "disco ball", "mirror"], [".g5 .eq i", "music", "striker"]],
  6: [[".g6>img.prop", (d) => ({ "st-apple": "apple", "st-snack": "cookie" })[d.alt], "bite"], [".g6 .idle-cast", (d) => ({ "st-rooster": "rooster", "st-girl": "girl", "st-boy": "boy" })[d.alt], "cast"], [".g6 .g6-rib", "ribbon", "ribbon"]]
};
const TOY = { globe: "globe", bball: "basketball", beach: "beach ball", balloon: "balloon", star: "star", gift: "gift", drum: "drum", button: "button" };
const START_PIC = { "rq-bell": "bell", "rq-heart": "heart", "rq-lunchbox": "lunchbox", "rq-bandage": "bandage", star: "star", trophy: "trophy", "rq-desk": "desk", "rq-tap": "faucet",
  "talk-welcome": "thank you", "talk-bye": "goodbye", "talk-mic": "microphone", "talk-ready": "ready", "talk-tv": "tv", "talk-basketball": "basketball", "talk-mug": "cup",
  "talk-morning": "good morning", "talk-okay": "okay", "talk-good": "good", "talk-chair": "chair", "tpr-soap": "soap", "tpr-brush": "toothbrush", "tpr-mask": "mask", "tpr-juice": "juice", "tpr-cloth": "cloth",
  "p-water": "water", "p-light": "light", "p-book": "book", "p-drink": "drink", "p-brush": "toothbrush", "p-lunchbox": "lunchbox", "p-fan": "fan", "p-window": "window",
  "chant-dj": "dj", "chant-ball": "disco ball", "chant-vinyl": "record", "chant-rest": "rest", "chant-thumb": "great", "chant-run": "run",
  "st-rooster": "rooster", "st-clock": "clock", "st-teddy": "teddy bear", "st-moon": "moon", "st-boy": "boy", "st-girl": "girl", "st-bus": "school bus" };
const ROOM = { 1: "一年級教室-第1關", 2: "二年級教室-第2關", 3: "三年級教室-第3關", 4: "四年級教室-第4關", 5: "五年級教室-第5關", 6: "六年級教室-第6關" };

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let fail = 0, total = 0;
  const words = new Set();
  for (const g of gates) {
    let url = `${base}/station.html?gate=${g}&lv=2&t=${process.env.T || 0}`;
    if (dir) { const f = fs.readdirSync(dir).find((n) => n.startsWith(ROOM[g]) && n.endsWith(".html")) || fs.readdirSync(dir).find((n) => new RegExp("gate-?0?" + g + "\\b|第" + g + "關").test(n) && n.endsWith(".html")); if (!f) { console.log(`FAIL gate ${g}: no classroom file in ${dir}`); fail++; continue; } url = "file://" + encodeURI(path.join(dir, f)) + `?t=${process.env.T || 0}`; }
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, hasTouch: true, offline: !!dir }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => {
      window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [], cancel() {}, pause() {}, resume() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 50); } } }); } catch (e) {}
      window.__played = []; const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.__played.push(String(this.currentSrc || this.src)); return play.apply(this, arguments); };
    });
    await p.goto(url); await p.waitForTimeout(2500);
    const bad = [], seen = [], byCode = [], skipped = [], waited = []; let nBusy = 0, nTwice = 0;
    const quietWait = async () => { for (let i = 0; i < 40; i++) { if (!(await p.evaluate(() => TC.isQuiet && TC.isQuiet()))) return; await p.waitForTimeout(250); } };
    /** tap a point, then check that `key` was shown and said with its own clip */
    async function check(x, y, key, what, story, again) {
      if (!again) total++; await quietWait();
      const before = await p.evaluate(() => ({ said: TC.Toys.said.length, played: window.__played.length }));
      if (story) await p.evaluate(([sel, i, name]) => TC.Toys.act(name, document.querySelectorAll(sel)[i]), story);
      else { if (Array.isArray(x)) { const q = await pointNow(...x); if (!q) { total--; return null; } [x, y] = q; } await p.touchscreen.tap(x, y); }
      await p.waitForTimeout(450);
      const look = () => p.evaluate(([before, key]) => {
        const lab = [...document.querySelectorAll(".toy-fx.word")].pop(), rr = lab && lab.getBoundingClientRect();
        const said = TC.Toys.said.slice(before.said).map((s) => s.key), played = window.__played.slice(before.played);
        const TV = window.TC_TOY_VOICE || {}, E = window.TC_EL_AUDIO || {}, M = window.TC_VOICE_M || {};
        const files = [TV[key] && TV[key][0], E[key] && E[key].file, M[key]].filter(Boolean).map((f) => (window.TC_AUDIO_DATA && window.TC_AUDIO_DATA[f]) || f);
        const ownClip = played.some((s) => files.some((f) => (/^data:/.test(f) ? s === f : s.endsWith(f))));
        return { text: lab ? lab.querySelector("b").textContent : "", zh: lab ? lab.querySelector("small").textContent : "", want: (TC.Toys.words[key] || [])[0], spk: !!lab && lab.classList.contains("spk"),
          inside: !!rr && rr.left >= 0 && rr.top >= 0 && rr.right <= innerWidth && rr.bottom <= innerHeight, said, ownClip, played: played.map((s) => s.slice(0, 60)),
          tall: lab ? lab.offsetHeight / parseFloat(getComputedStyle(lab).fontSize) : 0, spill: lab ? lab.scrollWidth - lab.clientWidth : 0 }; // (its layout box: the pop-in only scales it)
      }, [before, key]);
      let r = await look();
      // the word waits while Ollie talks (playWord in js/toys.js: up to 2.5 s, then it stays silent — never two voices at once).
      // When Ollie began a line just as the finger landed (2026-12-12, gate 5: his "Your turn!" came at the turntable in every
      // play), wait for him: the word must come right after him, with its own clip — a word that never comes still fails
      if (r.text === r.want && r.want && !r.said.includes(key) && (await p.evaluate(() => TC.isQuiet && TC.isQuiet()))) {
        const t0 = Date.now(); await quietWait(); await p.waitForTimeout(500);
        const r2 = await look(); r = Object.assign({}, r, { said: r2.said, ownClip: r2.ownClip, played: r2.played });
        waited.push(`${key} ${((Date.now() - t0) / 1000).toFixed(1)} s${r.said.includes(key) ? "" : " (NOT said)"}`);
      }
      const shaped = r.tall > 1.2 && r.tall <= 2.6 && r.spill <= 2;   // English + Chinese = about 2.1 letter heights; nothing sticks out of the box
      const ok = r.text === r.want && !!r.want && r.zh && r.inside && r.spk && r.said.includes(key) && r.ownClip && shaped;
      // a bobbing toy drifted in front of the thing just as the finger landed (the toy in front rightly takes the tap): once more
      // (its word may still be waiting for Ollie to finish, so only its label is up yet)
      const toyInFront = r.said.length ? r.said.every((k) => k !== key && Object.values(TOY).includes(k)) : r.text !== r.want && Object.values(TOY).includes(r.text);
      if (!ok && !again && toyInFront) { await p.waitForTimeout(1200); return check(x, y, key, what, story, true); }
      if (!ok) bad.push(`${what} → want "${key}": label "${r.text}" ${r.zh}${r.inside ? "" : " (OFF SCREEN)"}${r.spk ? "" : " (no 🔊)"}${shaped ? "" : ` (LABEL OUT OF SHAPE: ${r.tall.toFixed(1)} letter heights tall, words ${r.spill} px wider than the box)`}, said [${r.said}], own clip ${r.ownClip ? "yes" : "NO"} ${r.played.join(" ")}`);
      else { seen.push(key); words.add(key); }
      await p.waitForTimeout(800);   // the same word twice within 0.7 s is not repeated
      return ok;
    }
    /** the free middle of an element (where the finger reaches it, not a button, the teacher bar or a toy) */
    const targets = (sel, only) => p.evaluate(([sel, only]) => [...document.querySelectorAll(sel)].map((n, i) => {
      if (only != null && i !== only) return null;
      const r = n.getBoundingClientRect(), cs = getComputedStyle(n); if (!r.width || !r.height || +cs.opacity === 0 || cs.visibility === "hidden" || cs.display === "none") return null;
      const NOT = "#toyLayer,#toyFx,button,a,[role=button],.pick-btn,.abc-btn,#talk,#hud,.overlay,.sc-ov,.settings,.pz,.g4 .cards .slot";   // not the thing: a toy, a button, the teacher's bar, the header
      // the equaliser bars bounce (their top moves): tap them low, where a bar always is
      for (const [u, v] of (/\.eq i$/.test(sel) ? [[0.5, 0.9], [0.5, 0.8]] : [[0.5, 0.5], [0.5, 0.35], [0.5, 0.65], [0.35, 0.5], [0.65, 0.5]])) {
        const x = r.left + r.width * u, y = r.top + r.height * v; if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) continue;
        const top = document.elementFromPoint(x, y);
        if (!top || top.closest(NOT)) continue;
        if (!n.contains(top) && cs.pointerEvents !== "none") continue;   // something else lies on it here (it moves, or a part of the scene covers it)
        // a finger is not one pixel (2026-12-08: the second lamp of gate 1 shows through an 18-px gap between the clock and the 📋
        // button of the header — a touch there lands on the clock): the place has to be free a little way round the point too
        if ([[-14, 0], [14, 0], [0, -14], [0, 14]].some(([dx, dy]) => { const t = document.elementFromPoint(x + dx, y + dy); return !!t && !!t.closest(NOT); })) continue;
        // right next to a toy: the toy bobs and may be in front a moment later (the toy in front rightly takes the tap)
        if ([...document.querySelectorAll("#toyLayer .toy:not(.off)")].some((t) => { const q = t.getBoundingClientRect(); return q.width && x >= q.left - 40 && x <= q.right + 40 && y >= q.top - 40 && y <= q.bottom + 40; })) continue;
        // the START button pulses and the pictures drift: a picture next to a button may be under it a moment later
        if (sel === "#scan .floaty img" && [...document.querySelectorAll("#scan button,#scan a,#lvSw button,.home-link")].some((m) => { const q = m.getBoundingClientRect(); return q.width && x >= q.left - 70 && x <= q.right + 70 && y >= q.top - 70 && y <= q.bottom + 70; })) continue;
        // behind the monster: not reachable — and the monster hops (its box moves): a letter right beside it may be behind it when the finger lands
        if (sel === ".g4 .bgl" && [...document.querySelectorAll(".g4 .mon,.g4 .cards,.g4 .fin")].some((m) => { const q = m.getBoundingClientRect(); return q.width && x >= q.left - 60 && x <= q.right + 60 && y >= q.top - 60 && y <= q.bottom + 60; })) continue;
        return { i, x, y, text: (n.textContent || "").trim(), alt: n.alt || "", cls: n.className && n.className.baseVal != null ? n.className.baseVal : String(n.className) };
      }
      return null;
    }).filter(Boolean), [sel, only]);
    // the pictures drift and the toys bob: where is it NOW (right before the finger lands)?
    const pointNow = async (sel, i) => { const t = (await targets(sel, i))[0]; return t ? [t.x, t.y] : null; };
    const toyTargets = (when) => p.evaluate((when) => [...document.querySelectorAll(`#toyLayer .toy[data-when="${when}"]`)].map((t, i) => ({ t, i })).filter(({ t }) => !t.classList.contains("off") && +getComputedStyle(t).opacity > 0.5).map(({ t, i }) => ({ i, kind: t.dataset.toy })), when);
    const toyNow = (when, i) => p.evaluate(([when, i]) => { const t = document.querySelectorAll(`#toyLayer .toy[data-when="${when}"]`)[i]; if (!t || t.classList.contains("off")) return null; const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); return top && t.contains(top) ? [x, y] : null; }, [when, i]);

    // 1. the START screen: the floating pictures and the toys
    const pics = await targets("#scan .floaty img"); let nPic = 0;
    for (const d of pics) { const k = START_PIC[d.alt]; if (!k) continue; if (await check(["#scan .floaty img", d.i], 0, k, `START picture ${d.alt}`)) nPic++; }
    for (const t of await toyTargets("start")) { const q = await toyNow("start", t.i); if (q) await check(q[0], q[1], TOY[t.kind], `START toy ${t.kind}`); }
    // gate 6: the three listeners (.idle-cast) wait behind the START screen and leave when the story starts (since 2026-12-08
    // the story starts right after Ollie's opening line): their story and their words are checked here, started by code
    const early = new Set();
    for (const [sel, want, story] of SCENE[g].filter(([sel]) => sel === ".g6 .idle-cast")) {
      const ds = await p.evaluate((sel) => [...document.querySelectorAll(sel)].map((n) => ({ text: (n.textContent || "").trim(), alt: n.alt || "" })), sel);
      if (!ds.length) { bad.push(`${sel}: not behind the START screen`); continue; }
      for (let i = 0; i < ds.length; i++) { const key = want(ds[i]); if (key) await check(0, 0, key, `${sel} ${ds[i].alt} (behind the START screen: started by TC.Toys.act)`, [sel, i, story]); }
      early.add(sel); byCode.push(sel + " ×" + ds.length);
    }
    if (shots) fs.mkdirSync(shots, { recursive: true });
    // 2. START, then the scene things and the toys of the game
    await p.touchscreen.tap(...(await p.evaluate(() => { const r = document.querySelector("#startBtn").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })));
    await p.waitForTimeout(3500);
    let shot = false;
    if (g === 3) {
      const pts = await p.evaluate(() => { const s = document.querySelector("#stage .tpr svg.bg"), m = s && s.getScreenCTM(); if (!m) return null; const P = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; return { hoop: P(1421, 262), flag: P(400, 280) }; });
      if (!pts) bad.push("gate 3: no gym picture"); else { await check(...pts.flag, "flag", "gym pennant"); await p.waitForTimeout(400); await check(...pts.hoop, "hoop", "gym hoop");
        // the ball is put away while a tall question bar is up (高年級: at every question): the hoop must show and say its word
        // all the same (2026-12-08). The ball is hidden and the hoop touched in ONE step, so that the page cannot bring it back between
        total++; await p.waitForTimeout(3000); await quietWait();
        const off = await p.evaluate(([x, y]) => { const t = document.querySelector('#toyLayer .toy[data-toy="bball"][data-when="play"]'), s0 = TC.Toys.said.length, top = document.elementFromPoint(x, y);
          if (!t || !top) return { none: true }; const was = t.classList.contains("off"); t.classList.add("off");
          top.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: "touch", isPrimary: true, button: 0 }));
          if (!was) t.classList.remove("off");
          return { s0 }; }, pts.hoop);
        await p.waitForTimeout(450);
        if (!off.none) Object.assign(off, await p.evaluate((s0) => { const lab = [...document.querySelectorAll(".toy-fx.word")].pop(); return { said: TC.Toys.said.slice(s0).map((q) => q.key), label: lab ? lab.querySelector("b").textContent : "" }; }, off.s0));
        if (off.none || !off.said.includes("hoop") || off.label !== "hoop") bad.push(`gym hoop with the ball put away → want "hoop": label "${off.label || ""}", said [${off.said || ""}]`); else seen.push("hoop (ball put away)"); }
      if (shots) { await p.screenshot({ path: path.join(shots, `toy-word-gate${g}.png`) }); shot = true; }
      await p.waitForTimeout(2600);
    }
    // gate 4: the letters are looked at once the monster has landed and its speech bubble is up — a letter that is free while
    // the monster is still hopping in lies BEHIND it a moment later, and the monster rightly takes that tap. (2026-12-08: the
    // globe and the balloon step aside for the bubble now, so this step began two seconds earlier: in the middle of the hop.)
    if (g === 4) { await p.waitForFunction(() => { const b = document.querySelector(".g4 .bubble"); return !!b && +getComputedStyle(b).opacity > 0.9; }, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1500); }
    for (const [sel, want, story] of SCENE[g]) {
      const ts = await targets(sel);
      if (!ts.length) {   // e.g. the audience under the teacher bar, the ribbon while the book is closed: the same story and word, started by code
        const d = await p.evaluate((sel) => { const n = document.querySelector(sel); return n && { text: (n.textContent || "").trim(), alt: n.alt || "" }; }, sel);
        if (!d && early.has(sel)) continue;   // (checked behind the START screen; gone now, as it should be)
        if (!d) { bad.push(`${sel}: not on the screen`); continue; }
        const key = typeof want === "function" ? want(d) : want; await check(0, 0, key, `${sel} (no finger can reach it now: started by TC.Toys.act)`, [sel, 0, story]); byCode.push(sel); continue;
      }
      for (const d of ts.slice(0, sel === ".g4 .bgl" ? 6 : 3)) {
        const key = typeof want === "function" ? want(d) : want; if (!key) continue;
        await check([sel, d.i], 0, key, `${sel}${d.alt ? " " + d.alt : d.text && d.text.length < 3 ? ' "' + d.text + '"' : ""}`);
        if (shots && !shot) { await p.screenshot({ path: path.join(shots, `toy-word-gate${g}.png`) }); shot = true; }
      }
    }
    if (g === 4) {   // a tap on the monster (in front of the background letters) must not flip a letter or show a word
      total++; await quietWait(); await p.waitForTimeout(2500);
      const m = await p.evaluate(() => { const r = document.querySelector(".g4 .mon").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4, said: TC.Toys.said.length, labels: document.querySelectorAll(".toy-fx.word").length }; });
      await p.touchscreen.tap(m.x, m.y); await p.waitForTimeout(450);
      const a = await p.evaluate(() => ({ said: TC.Toys.said.length, labels: document.querySelectorAll(".toy-fx.word").length }));
      if (a.said !== m.said || a.labels > m.labels) bad.push(`a tap on the monster showed or said a word (said ${m.said}→${a.said}, labels ${m.labels}→${a.labels})`); else seen.push("(monster: no word)");
    }
    for (const t of await toyTargets("play")) { if (g === 3 && t.kind === "bball") continue; await quietWait(); const q = await toyNow("play", t.i); if (q) await check(q[0], q[1], TOY[t.kind], `toy ${t.kind}`); }
    // a second tap while the thing is still busy with its trick or story: no second trick, but the word is shown and said again
    async function twice(where, busyNow, key, what) {
      total++; await quietWait(); await p.waitForTimeout(800);
      const s0 = await p.evaluate(() => TC.Toys.said.length);
      let q = await where(); if (!q) { total--; skipped.push(`${what} (not reachable now)`); return; }
      await p.touchscreen.tap(...q); await p.waitForTimeout(750);
      q = await where(); if (!q) { total--; skipped.push(`${what} (moved away before the second tap)`); return; }
      const busy = await busyNow(); await p.touchscreen.tap(...q); await p.waitForTimeout(450);
      const s = await p.evaluate((s0) => TC.Toys.said.slice(s0).map((x) => x.key), s0);
      if (s.length === 2 && s.every((k) => k === key)) { seen.push(key); nBusy += busy ? 1 : 0; nTwice++; }
      else bad.push(`${what}: want "${key}" said on both taps, said [${s}]${busy ? " (the second tap came while it was busy)" : ""}`);
      await p.waitForTimeout(800);
    }
    // (not the gift: a second tap there must not cut off the word of the picture that came out of it)
    const toy0 = (await toyTargets("play")).find((t) => !(g === 3 && t.kind === "bball") && t.kind !== "gift");
    if (toy0) await twice(() => toyNow("play", toy0.i), () => p.evaluate((i) => !!document.querySelectorAll('#toyLayer .toy[data-when="play"]')[i]._busy, toy0.i), TOY[toy0.kind], `toy ${toy0.kind} tapped twice`);
    // the gift: a second tap while the picture that came out of it says its word must not cut that word off
    const gift = (await toyTargets("play")).find((t) => t.kind === "gift");
    if (gift) {
      total++; await quietWait(); await p.waitForTimeout(800);
      const s0 = await p.evaluate(() => TC.Toys.said.length), q = await toyNow("play", gift.i);
      if (!q) { total--; skipped.push("gift tapped twice (not reachable now)"); }
      else {
        await p.touchscreen.tap(...q); await p.waitForTimeout(1150);
        const q2 = await toyNow("play", gift.i); if (q2) await p.touchscreen.tap(...q2); await p.waitForTimeout(450);
        const s = { keys: await p.evaluate((s0) => TC.Toys.said.slice(s0).map((x) => x.key), s0) };
        const ok = s.keys.length === 2 && s.keys[0] === "gift" && s.keys[1] !== "gift";
        if (!q2) { total--; skipped.push("gift tapped twice (moved away before the second tap)"); }
        else if (ok) { seen.push("gift"); nTwice++; } else bad.push(`gift tapped twice: want [gift, <the picture's word>] with no second "gift" cutting it off, said [${s.keys}]`);
      }
      await p.waitForTimeout(800);
    }
    const [sel0, want0] = SCENE[g][0] || [], d0 = sel0 && (await targets(sel0))[0];
    if (d0) await twice(() => pointNow(sel0, d0.i), () => p.evaluate(([s, i]) => (document.querySelectorAll(s)[i]._toyUntil || 0) > Date.now(), [sel0, d0.i]), typeof want0 === "function" ? want0(d0) : want0, `${sel0} tapped twice`);
    const tts = await p.evaluate(() => window.__tts);
    if (tts.length) bad.push("computer voice: " + tts.slice(0, 3).join(" / "));
    if (errs.length) bad.push("page errors: " + errs.slice(0, 3).join(" / "));
    console.log(`${bad.length ? "FAIL" : "PASS"} gate ${g}${dir ? " (classroom file)" : ""}: ${seen.length} taps shown + said with their own clip (${nPic} START pictures); tapped twice ${nTwice} (the second tap while busy: ${nBusy})${skipped.length ? " — not tried: " + skipped.join(", ") : ""}${byCode.length ? `; started by code, not reachable by a finger at that moment: ${byCode.join(", ")}` : ""}${waited.length ? `; the word waited for Ollie to finish: ${waited.join(", ")}` : ""}${bad.length ? "\n   - " + bad.join("\n   - ") : ""}`);
    fail += bad.length ? 1 : 0; await ctx.close();
  }
  console.log(`${fail ? "FAIL" : "PASS"} ${total} taps, ${words.size} different words: ${[...words].sort().join(", ")}`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
