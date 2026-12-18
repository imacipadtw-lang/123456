/* A group that does NOT answer (2026-12-08).
   Every other robot of this folder answers at once, so nothing that only happens after WAITING was ever looked at — and
   that is where the day goes wrong in front of the parents. Found this way on 2026-12-08:
     - gate 6: nine seconds without an answer the question bar puts its hint on ✓ 說得好 and 🔊 聽示範 (class "glow");
       a style rule of gate 6 for a light in one story picture had the same name, so the two buttons shrank to a fifth
       and went invisible exactly when a child was stuck (there since 2026-11-20);
     - gate 4: fourteen seconds without a tap the monster gets its own hint (class "hint"); a left-over rule of
       css/core.css with that name made the monster see-through;
     - gate 4: the globe and the balloon stood on the monster's speech bubble and on its plate (and after a first fix still
       for the first one to three seconds of every bubble: the toys only looked again a second and a half later — the
       bubble's place is kept free now from the moment the bubble is in the page, "room" in js/toys.js).
   The robot has races of its own, all of them met on that day: a blind press of 🔊 meets tiles, boxes or a question that
   come in the same moment (it waits two seconds, looks again, and a press that did meet a question counts as that
   question's 🔊); words of the dimmed scene behind the START screen are no words under a toy; one letter alone is decoration.
   This robot is the slow group: a finger presses START and then WAITS on every kind of screen until the screen has
   nothing more to show by itself — the hint of the question bar (really nine seconds at the first question and the
   first gift box of a play, 1.5 s afterwards: REAL=1 keeps nine at every question), gate 4's two hints (14 s and 28 s),
   the scratch card that scratches itself (14 s) — and only then presses the teacher's buttons. It fails when
     - after the hint one of the four bar buttons (✓ 🦉 🔊 ⏭) is not where a finger and an eye find it: smaller than it
       was before the hint, see-through, under something, off the screen; or the hint never comes;
     - at any moment of the game the question bar is up and one of its four buttons is like that for a second;
     - 🦉 does not say Ollie's line again, 🔊 plays no model line (低年級: does not choose the letter), ✓ does not go on;
     - gate 4's monster is see-through or of another size once its hint is on, or its cards cannot be reached;
     - the scratch card does not open by itself, OK ▶ / 做好了 / DONE / START cannot be reached after waiting;
     - a toy (or the tapping hand beside it) lies OVER words for 1.5 s (a speech bubble, a plate, a sentence);
     - a rule of the GAME's own style sheet catches an element that is not the game's (the same clash, seen live);
     - no 🔊 聽示範 can be reached for 0.9 s, the gate does not reach the stamp, a computer voice speaks, the page saw a
       mouse pointer or had an error.
   The Final Gate is played the same way (its last line has the same bar).
   The review games that fill the six minutes (2026-12-13, js/puzzles.js "Extra games") come after the gate's own steps:
   without the clock the address asks for XR of them (?xr=, default 6 — every kind). At the first listening game nobody taps:
   one wrong card has to leave after 8 s, the other after 15 s, and the right card waves (class "hint", its 👆) — then the
   right card and 🔊 must be in reach; the action, the word tiles and the letter are waited at like the gate's own.
   usage: node tools/tests/slow-child.js <baseUrl of english-quest> [dir with the classroom files | -] [WxH]
          GATES=4,6 LEVELS=2 FINAL=0 JOBS=2 REAL=1 XR=6 SHOTS=<dir: one picture of every hint> T=<seconds of the clock> in front to choose. */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const base = (process.argv[2] || "http://localhost:8767").replace(/\/$/, ""), dir = process.argv[3] && process.argv[3] !== "-" ? path.resolve(process.argv[3]) : "";
const [VW, VH] = (process.argv[4] || "1920x1080").split("x").map(Number);
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").filter(Boolean).map(Number), levels = (process.env.LEVELS || "1,2,3").split(",").map(Number);
const JOBS = +process.env.JOBS || 2, SHOTS = process.env.SHOTS || "", REAL = !!process.env.REAL, FINAL = process.env.FINAL !== "0", XR = process.env.XR == null ? 6 : +process.env.XR;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LV = ["", "低年級", "中年級", "高年級"];
/* Rules of a game's style sheet that are MEANT to reach outside the game (gate → the start of the selector → why). */
const REACH_OUT = {
  2: ["body.tk-on #cap",                 // the talk show turns Ollie's subtitle into the host's speech bubble beside his desk
      "body.tk-on:has(.clap-banner) #cap", // … and moves it out of the way of the APPLAUSE banner
      "body.tk-on .clap-banner"],          // the banner is gate 2's own; it lies over the whole screen, so it hangs on <body>
};

const INIT = () => {
  window.__ptr = { touch: 0, mouse: 0, pen: 0 }; addEventListener("pointerdown", (e) => { window.__ptr[e.pointerType] = (window.__ptr[e.pointerType] || 0) + 1; }, true);
  window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [{ name: "Fake US English", lang: "en-US" }], cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 300); } } }); } catch (e) {}
  const q = (s) => document.querySelector(s);
  const opac = (e) => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
  const reach = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!(r.width > 30 && r.height > 30) || c.visibility === "hidden" || c.display === "none") return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (top === e || e.contains(top)); };
  window.__reach = reach;
  const name = (t) => !t ? "nothing" : (t.id ? "#" + t.id : "") + "." + String(t.className && t.className.baseVal != null ? t.className.baseVal : t.className).trim().split(/\s+/).slice(0, 3).join(".") + "<" + t.tagName.toLowerCase() + ">";
  /* one of the teacher's four buttons as a finger and an eye meet it: its box, how see-through it is, what lies on it */
  const BTN = { okBtn: "✓ 說得好", sayBtn: "🦉 念題目", hearBtn: "🔊 聽示範", skipBtn: "⏭ 跳過" };
  const look = (id) => { const e = document.getElementById(id); if (!e) return null; const c = getComputedStyle(e); if (c.display === "none") return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight ? document.elementFromPoint(x, y) : null;
    return { id, w: Math.round(r.width), h: Math.round(r.height), o: +opac(e).toFixed(2), vis: c.visibility, on: !!top && (top === e || e.contains(top)), top: top && !(top === e || e.contains(top)) ? name(top) : "", inside: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, cls: e.className }; };
  const wrong = (b, base) => { if (!b) return ""; const why = [];
    if (b.w < 80 || b.h < 44) why.push(`only ${b.w}×${b.h} px`); else if (base && (b.w < base.w * 0.9 || b.h < base.h * 0.9)) why.push(`${b.w}×${b.h} px, was ${base.w}×${base.h}`);
    if (b.o < 0.9) why.push("see-through (opacity " + b.o + ")"); if (b.vis !== "visible") why.push("hidden"); if (!b.inside) why.push("partly off the screen"); else if (!b.on) why.push("under " + b.top);
    return why.length ? `${BTN[b.id]} ${why.join(", ")} [class "${b.cls}"]` : ""; };
  window.__bar = () => Object.keys(BTN).map(look).filter(Boolean);
  window.__barWrong = (base) => window.__bar().map((b) => wrong(b, base && base.find((x) => x.id === b.id))).filter(Boolean);

  /* words on the screen: the boxes of the letters themselves (not of the element they are in) */
  const SKIP = "#toyLayer,#toyFx,#fxLayer,#fxSky,script,style,.tap-hint,#stage canvas";
  const words = () => { const out = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { const t = n.nodeValue.trim(); if (t.length < 2) continue; // (one letter alone is decoration: gate 4's big background letters and its rain of letters)
      const e = n.parentElement; if (!e || e.closest(SKIP)) continue;
      const c = getComputedStyle(e); if (c.visibility === "hidden" || c.display === "none" || parseFloat(c.fontSize) < 15) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter((r) => r.width > 3 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth);
      if (rs.length) out.push({ e, t: t.slice(0, 28), rs }); }
    return out; };
  const onTop = (a, b, x, y) => { // is element a painted over element b at this point? (b is made hit-testable for the look)
    const olds = []; for (let n = b; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) { olds.push([n, n.style.pointerEvents]); n.style.pointerEvents = "auto"; }
    const st = document.elementsFromPoint(x, y); olds.forEach(([n, v]) => { n.style.pointerEvents = v; });
    const ia = st.findIndex((n) => n === a || a.contains(n)), ib = st.findIndex((n) => n === b || b.contains(n) || n.contains(b));
    return ia >= 0 && (ib < 0 || ia < ib); };
  window.__toyOver = {}; const toyRun = {};
  const toyLook = () => { const toys = [...document.querySelectorAll("#toyLayer .toy:not(.off)")].filter((t) => { const c = getComputedStyle(t); return c.visibility !== "hidden" && c.display !== "none" && +c.opacity > 0.5; });
    const now = new Set(), playing = document.body.classList.contains("playing"); if (toys.length) { const ws = words();
      toys.forEach((t) => { const parts = [[t, "the toy " + (t.dataset.toy || "")]]; const hd = t.querySelector(".tap-hint"); if (hd && getComputedStyle(hd).display !== "none" && +opac(hd) > 0.5) parts.push([hd, "the hand of the toy " + (t.dataset.toy || "")]);
        parts.forEach(([el, label]) => { const r = el.getBoundingClientRect(); if (!r.width) return; const k = label === parts[0][1] ? 0.12 : 0.2, box = { l: r.left + r.width * k, r: r.right - r.width * k, t: r.top + r.height * k, b: r.bottom - r.height * k }; // the drawn middle, not the empty corners
          for (const w of ws) { if (opac(w.e) < 0.5) continue; if (!playing && w.e.closest("#stage")) continue; // (the scene behind the START screen is dimmed: its words are not on show)
            for (const s of w.rs) { const ox = Math.min(box.r, s.right) - Math.max(box.l, s.left), oy = Math.min(box.b, s.bottom) - Math.max(box.t, s.top); if (ox < 6 || oy < 6 || ox * oy < 260) continue;
              const x = Math.max(box.l, s.left) + ox / 2, y = Math.max(box.t, s.top) + oy / 2; if (!onTop(el, w.e, x, y)) continue;
              now.add(`${label} lies over "${w.t}" (${name(w.e)})`); break; } } }); }); }
    Object.keys(toyRun).forEach((k) => { if (!now.has(k)) delete toyRun[k]; });
    now.forEach((k) => { toyRun[k] = (toyRun[k] || 0) + 1; if (toyRun[k] === 3 && !window.__toyOver[k]) window.__toyOver[k] = playing ? window.__screen() : "START screen"; }); };

  /* a rule of the game's own style sheet that catches something outside the game */
  window.__out = {}; let gameSel = null, pre = "", lastSheets = 0;
  const PRE = { 1: "rq", 2: "tk", 3: "tpr", 4: "g4", 5: "g5", 6: "g6" };
  const sheets = () => [...document.styleSheets].filter((s) => !s.href && s.ownerNode && (s.ownerNode.closest("#stage") || /^g\dcss$/.test(s.ownerNode.id)));
  const loadSel = () => { const ss = sheets(); if (ss.length === lastSheets && gameSel) return; lastSheets = ss.length; gameSel = []; pre = PRE[(window.TC && TC.gate) || 0] || "";
    const walk = (list) => { for (const r of list) { if (r.cssRules && !r.selectorText) { if (!/keyframes/i.test(r.constructor.name)) walk(r.cssRules); continue; } if (r.selectorText) r.selectorText.split(/,(?![^(]*\))/).forEach((s) => { s = s.trim(); if (s && !/::/.test(s)) gameSel.push(s); }); } };
    ss.forEach((s) => { try { walk(s.cssRules); } catch (e) {} }); gameSel = [...new Set(gameSel)]; window.__gameRules = gameSel.length; };
  const mine = (e) => !pre || !!e.closest("." + pre) || [...e.classList].some((c) => c === pre || c.startsWith(pre + "-") || c.startsWith(pre)) || /^(STYLE|SCRIPT|HTML|HEAD|BODY)$/.test(e.tagName);
  const scanOne = (e) => { if (!gameSel || !gameSel.length || e.nodeType !== 1 || mine(e)) return; let hit; try { hit = e.matches(gameSel.join(",")); } catch (x) { hit = true; }
    if (!hit) return; for (const s of gameSel) { let m = false; try { m = e.matches(s); } catch (x) {} if (m) { const k = `"${s}" catches ${name(e)}`; if (!window.__out[k]) window.__out[k] = s; } } };
  window.__ruleScan = () => { loadSel(); if (gameSel && gameSel.length) document.querySelectorAll("body *").forEach(scanOne); };

  /* an animation that cannot show. Every animation that runs anywhere on the page is looked at once (also the ones a script
     starts with element.animate): it is DEAD when every property it moves is !important on its element — an animation never
     moves a property that is !important — or when it only transforms an inline box (a transform does nothing there). */
  window.__deadAnim = {}; window.__partAnim = {}; const seenAnim = new WeakSet(); let impRules = null, impSheets = -1;
  const kebab = (k) => k === "cssFloat" ? "float" : k === "cssOffset" ? "offset" : k.startsWith("--") ? k : k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
  const loadImp = () => { if (impRules && document.styleSheets.length === impSheets) return; impSheets = document.styleSheets.length; impRules = [];
    const walk = (list) => { for (const r of list) { if (/keyframes/i.test(r.constructor.name)) continue;
      if (r.media && r.cssRules) { let on = true; try { on = matchMedia(r.media.mediaText).matches; } catch (e) {} if (on) walk(r.cssRules); continue; }
      if (r.selectorText && r.style) { const props = []; for (let i = 0; i < r.style.length; i++) if (r.style.getPropertyPriority(r.style[i]) === "important") props.push(r.style[i]); if (props.length) impRules.push({ sel: r.selectorText, props: new Set(props) }); }
      if (r.cssRules && r.cssRules.length) walk(r.cssRules); } };
    [...document.styleSheets].forEach((sh) => { try { walk(sh.cssRules); } catch (e) {} }); };
  const animLook = () => { let list = []; try { list = document.getAnimations(); } catch (e) { return; } if (!list.length) return; loadImp();
    for (const a of list) { if (seenAnim.has(a)) continue; seenAnim.add(a); window.__animN = (window.__animN || 0) + 1; if (a.constructor && a.constructor.name === "CSSTransition") continue; // (a transition stands above !important)
      const ef = a.effect, el = ef && ef.target; if (!el || el.nodeType !== 1 || !el.isConnected) continue; let frames = []; try { frames = ef.getKeyframes(); } catch (e) { continue; }
      const props = [...new Set(frames.flatMap((f) => Object.keys(f)))].filter((k) => !/^(offset|easing|composite|computedOffset)$/.test(k)).map(kebab); if (!props.length) continue;
      const pseudo = String(ef.pseudoElement || "").replace(/^:+/, "").toLowerCase(), imp = new Set();
      for (const k of props) if (!pseudo && el.style && el.style.getPropertyPriority(k) === "important") imp.add(k);
      for (const r of impRules) { if (!props.some((k) => r.props.has(k) && !imp.has(k))) continue;
        for (let part of r.sel.split(/,(?![^(]*\))/)) { part = part.trim(); const m = /::?(before|after|first-line|first-letter|marker|placeholder|backdrop|selection)$/i.exec(part), ps = m ? m[1].toLowerCase() : "";
          if (ps !== pseudo) continue; let hit = false; try { hit = el.matches((m ? part.slice(0, m.index) : part) || "*"); } catch (e) {} if (hit) { props.forEach((k) => { if (r.props.has(k)) imp.add(k); }); break; } } }
      const cs = getComputedStyle(el, pseudo ? "::" + pseudo : null), svg = el.namespaceURI === "http://www.w3.org/2000/svg";
      const onlyTf = props.every((k) => /^(transform|translate|rotate|scale|transform-origin)$/.test(k)), inline = !svg && cs.display === "inline" && (!!pseudo || !/^(IMG|CANVAS|VIDEO|INPUT|BUTTON|SELECT|TEXTAREA|IFRAME|OBJECT)$/.test(el.tagName));
      const what = `"${a.animationName || a.id || "an animation of a script"}" on ${name(el)}${pseudo ? "::" + pseudo : ""}`;
      if (imp.size === props.length) window.__deadAnim[what] = "every property it moves is !important there (" + [...imp].join(", ") + ")";
      else if (onlyTf && inline) window.__deadAnim[what] = "it only transforms an inline box (" + props.join(", ") + " on display:inline does nothing)";
      else if (imp.size) window.__partAnim[what] = "cannot move " + [...imp].join(", ") + " (!important there); it moves " + props.filter((k) => !imp.has(k)).join(", "); } };

  window.__gap = []; window.__barGap = []; let bad0 = 0, badN = 0, told = false, first = "", tick = 0; const barRun = {};
  window.__screen = () => (["#talk.show", ".pz", ".ab", ".sc-ov", ".clap-banner", ".overlay"].filter((s) => q(s)).join("+") || "scene");
  const why = () => ["#dockHear", "#hearBtn"].map((s) => { const e = q(s); if (!e) return s + " missing"; const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (c.display === "none" || !r.width) return s + " not shown"; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (y > innerHeight || x > innerWidth) return s + " off screen";
    if (r.width <= 30 || r.height <= 30) return s + ` only ${Math.round(r.width)}×${Math.round(r.height)} px`; return s + " under " + name(document.elementFromPoint(x, y)); }).join("; ");
  const start = () => {
    if (window.MutationObserver) new MutationObserver((ms) => { loadSel(); const seen = new Set(); let all = false;
      ms.forEach((m) => { if (m.type === "attributes") { if (m.target === document.body || m.target === document.documentElement) all = true; else seen.add(m.target); } else m.addedNodes.forEach((n) => { if (n.nodeType === 1) { seen.add(n); n.querySelectorAll && n.querySelectorAll("*").forEach((x) => seen.add(x)); } }); });
      if (all) window.__ruleScan(); else seen.forEach(scanOne); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    setInterval(() => { tick++;
      const on = document.body.classList.contains("playing") && !q(".overlay, .settings");
      const ok = !on || reach(q("#dockHear")) || reach(q("#hearBtn"));
      if (ok) { bad0 = 0; badN = 0; told = false; } else { const now = performance.now(); if (!bad0) { bad0 = now; first = why(); } badN++; if (now - bad0 > 900 && badN >= 7 && !told) { told = true; window.__gap.push(window.__screen() + " [" + first + "]"); } }
      // the bar is up and has arrived: its four buttons, all the time
      if (q("#talk.show.in") && !q(".overlay, .settings, .ab")) { const seen = new Set(); window.__bar().forEach((b) => { const w = wrong(b, null); if (w) { seen.add(b.id); barRun[b.id] = (barRun[b.id] || 0) + 1; if (barRun[b.id] === 10 && !window.__barGap.includes(w)) window.__barGap.push(w); } });
        Object.keys(barRun).forEach((k) => { if (!seen.has(k)) delete barRun[k]; }); } else Object.keys(barRun).forEach((k) => delete barRun[k]);
      if (tick % 5 === 0) toyLook();
      if (tick % 3 === 1) animLook();
    }, 100); };
  if (document.body) start(); else addEventListener("DOMContentLoaded", start);
};

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let fail = 0;
  const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };

  async function open(url, offline) {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, offline }), p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await p.addInitScript(INIT);
    await p.goto(url); await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__askN = 0; window.__modelN = 0; window.__sayN = 0;
      const a = TC.ask; TC.ask = function (spec) { window.__askN++; window.__hide = !!(spec && spec.hideKey); window.__hintS = (TC.cfg.hintAfter || 9) * (window.__hide ? 1.4 : 1); return a.apply(this, arguments); };
      const m = TC.model; TC.model = function () { window.__modelN++; return m.apply(this, arguments); };
      const s = TC.sayAgain; if (s) TC.sayAgain = function () { const r = s.apply(this, arguments); if (r !== false) window.__sayN++; return r; };
      // a press of 🔊 while a question is up belongs to that question (see the scene presses in play())
      window.__metAsk = 0; const hm = TC.hearModel; TC.hearModel = function () { if (document.querySelector("#talk.show")) window.__metAsk = window.__askN; return hm.apply(this, arguments); };
      window.__hint0 = TC.cfg.hintAfter || 9; });
    const n = {}, count = (k) => { n[k] = (n[k] || 0) + 1; }, bad = [];
    const tap = async (sel, k) => { const el = await p.$(sel); if (!el) return false; const q = await el.boundingBox().catch(() => null); if (!q || !q.width) return false; await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); if (k) count(k); return true; };
    const until = async (fn, ms, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
    const quiet = () => until(() => !TC.isQuiet(), 9000);
    const can = (sel) => p.evaluate((s) => window.__reach(document.querySelector(s)), sel).catch(() => false);
    const notes = new Map(), note = (text, tag) => { const k = notes.get(text); if (k) k.n++; else notes.set(text, { tag, n: 1 }); };
    const tell = () => notes.forEach((v, text) => bad.push(`${text} (first at ${v.tag}${v.n > 1 ? ", " + v.n + " times" : ""})`));
    const stalls = [], stall = (text) => stalls.push(text); // looks repeated because the page drew no frame (not a failure; see question())
    return { ctx, p, errs, n, count, bad, tap, until, quiet, can, note, tell, stall, stalls };
  }

  /** the question bar is up: wait like a child that does not answer, look at the four buttons, then press them */
  async function question(o, tag, st, first) {
    const { p, bad, tap, until, quiet, count } = o;
    await until(() => !!document.querySelector("#talk.show.in"), 4000); await p.waitForTimeout(500);
    // the buttons before the hint (when the hint is not there yet: with the short time it can be quicker than the bar)
    const b0 = await p.evaluate(() => (document.querySelector("#okBtn").classList.contains("glow") ? null : { bar: window.__bar(), wrong: window.__barWrong(null) }));
    if (b0 && b0.wrong.length) o.note("before the hint: " + b0.wrong.join("; "), tag);
    const secs = await p.evaluate(() => window.__hintS || 9);
    const came = await until(() => document.querySelector("#okBtn").classList.contains("glow"), secs * 1000 + 6000);
    if (!came) o.note(`the hint did not come ${Math.round(secs + 6)} s after the question`, tag);
    else { count(first ? "hint (real time)" : "hint"); await p.waitForTimeout(1300);
      const w = await p.evaluate((bs) => { window.__ruleScan(); return window.__barWrong(bs); }, b0 && b0.bar);
      if (w.length) o.note("after the hint: " + w.join("; "), tag);
      // … and the hint itself: something a teacher can SEE has to move on both buttons (eight looks in 1.1 s — the pulse takes one second)
      // The page's animation clock (document.timeline) moves only when the browser draws a frame. On a busy test machine (three
      // browsers, software WebGL) a page can draw no frame for a second; then NOTHING on it animates, and that says nothing about the
      // hint (2026-12-10: twice in one run with two plays in one browser, at gate 1 高年級 q8 and gate 4 中年級 q1, while every other
      // hint of those plays moved; the same four plays one at a time: in all 36 looks the clock moved 1.0–1.3 s and both buttons
      // moved). So a look in which the clock moved less than half a second is looked at again (up to three looks); a button that
      // stays still while the clock DOES move is the failure. LOOKS=1 in front prints every look.
      const look = await p.evaluate(async () => { const ids = { okBtn: "✓ 說得好", hearBtn: "🔊 聽示範" };
        const once = async () => { const seen = {}, t0 = document.timeline.currentTime; Object.keys(ids).forEach((id) => (seen[id] = new Set()));
          for (let i = 0; i < 8; i++) { Object.keys(ids).forEach((id) => { const e = document.getElementById(id); if (!e) return; const c = getComputedStyle(e); seen[id].add([c.filter, c.boxShadow, c.transform, c.opacity, c.backgroundColor, c.outlineColor, c.outlineWidth, c.borderColor].join("|")); }); await new Promise((r) => setTimeout(r, 140)); }
          return { still: Object.keys(ids).filter((id) => { const e = document.getElementById(id); return e && e.classList.contains("glow") && seen[id].size < 2; }).map((id) => ids[id]), ran: Math.round(document.timeline.currentTime - t0) }; };
        let r = await once(); const stalls = [];
        while (r.still.length && r.ran < 500 && stalls.length < 2) { stalls.push(r.ran); r = await once(); }
        return Object.assign(r, { stalls }); });
      if (process.env.LOOKS) console.log(`     look ${tag}: the clock moved ${look.ran} ms${look.stalls.length ? " (after " + look.stalls.join(" / ") + " ms)" : ""}${look.still.length ? ", still: " + look.still.join(" and ") : ""}`); // LOOKS=1 in front: every look
      if (look.stalls.length) o.stall(`${tag}: the page's clock moved ${look.stalls.join(" / ")} ms in 1.1 s, looked again (then ${look.ran} ms${look.still.length ? ", still nothing moved" : ", the hint moved"})`);
      if (look.still.length && look.ran < 500) o.note(`after the hint: the page drew no frame in three looks (its clock moved ${look.ran} ms in 1.1 s) — the machine was too busy to judge the hint on ` + look.still.join(" and "), tag);
      else if (look.still.length) o.note("after the hint: nothing moves on " + look.still.join(" and ") + " — the hint cannot be seen", tag);
      if (SHOTS && (first || w.length)) await p.screenshot({ path: path.join(SHOTS, `${tag.replace(/[^\w-]+/g, "_")}-hint${w.length ? "-WRONG" : ""}.png`) }); }
    // the finger: 🦉 says Ollie's line again, 🔊 does the step, ✓ goes on
    if (first) { await quiet(); const s0 = await p.evaluate(() => window.__sayN); if (await o.can("#sayBtn")) { await tap("#sayBtn", "🦉"); if (!(await until((s) => window.__sayN > s, 2500, s0))) o.note("🦉 念題目 said nothing after the hint", tag); await p.waitForTimeout(300); await quiet(); } else if (came) o.note("🦉 念題目 cannot be reached after the hint", tag); }
    const m0 = await p.evaluate(() => window.__modelN), askN = st.askN;
    if (!(await o.can("#hearBtn"))) { if (came) o.note("🔊 聽示範 cannot be reached after the hint", tag); await p.evaluate(() => TC.hearModel()); } else await tap("#hearBtn", "🔊 question");
    await p.waitForTimeout(500);
    if (st.abc) { if (!(await until(() => !!document.querySelector("#kLine .abc-btn.ok") || !!document.querySelector(".ab"), 3000))) o.note("🔊 did not choose the letter", tag); return; }
    if (st.pick && !(await until(() => !!document.querySelector("#kLine .pick-btn.ok") && !document.querySelector("#kLine .w.blank"), 2500))) o.note("🔊 did not choose the word", tag);
    if (!(await until((m) => window.__modelN > m, 2500, m0))) o.note("🔊 played no model line at a question", tag);
    await quiet(); await p.waitForTimeout(300);
    if (!(await o.can("#okBtn"))) { o.note("✓ 說得好 cannot be reached after 🔊", tag); await p.evaluate(() => TC.teacherOK()); } else await tap("#okBtn", "✓");
    if (!(await until((a) => window.__askN !== a || !document.querySelector("#talk.show"), 4000, askN))) o.note("✓ 說得好 did not go on", tag);
    await p.waitForTimeout(500);
  }

  const verdict = async (o) => { o.tell(); const s = await o.p.evaluate(() => ({ ptr: window.__ptr, tts: [...new Set(window.__tts || [])], gap: [...new Set(window.__gap)], barGap: window.__barGap, dead: window.__deadAnim || {}, part: window.__partAnim || {}, animN: window.__animN || 0, toy: Object.entries(window.__toyOver).map(([k, v]) => k + " — on: " + v), out: window.__out, rules: window.__gameRules || 0 })).catch(() => ({ ptr: {}, tts: [], gap: [], barGap: [], dead: {}, part: {}, animN: 0, toy: [], out: {}, rules: 0 }));
    if (s.gap.length && o.gate) o.bad.push("no 🔊 聽示範 for a finger on: " + s.gap.join(", ")); // (the Final Gate asks one line only: no 🔊 while the badges light up)
    if (s.barGap.length) o.bad.push("for a second while the bar was up: " + s.barGap.join("; "));
    s.toy.forEach((t) => o.bad.push(t));
    Object.entries(s.dead).forEach(([k, why]) => o.bad.push(`the animation ${k} cannot show: ${why}`));
    o.n.animations = s.animN; o.part = Object.entries(s.part).map(([k, why]) => `${k} ${why}`);
    Object.entries(s.out).forEach(([k, sel]) => { const ok = (REACH_OUT[o.gate] || []).some((a) => sel.startsWith(a)); if (!ok) o.bad.push("the game's style rule " + k); });
    if (s.ptr.mouse) o.bad.push("the page saw a mouse pointer"); if (s.tts.length) o.bad.push("computer voice: " + s.tts.slice(0, 2).join(" / ")); if (o.errs.length) o.bad.push(o.errs[0]);
    return s; };

  async function play(g, L) {
    const file = dir ? fs.readdirSync(dir).find((x) => new RegExp("(^gate" + g + "-|第" + g + "關).*\\.html$").test(x)) : "";
    if (dir && !file) return line(false, "gate " + g, "no file for it in " + dir);
    const o = await open(dir ? "file://" + encodeURI(path.join(dir, file)) + `?t=${process.env.T || 0}&xr=${XR}` : `${base}/station.html?gate=${g}&lv=1&t=${process.env.T || 0}&xr=${XR}`, !!dir); o.gate = g;
    const { p, bad, n, count, tap, until, quiet } = o, tag = `g${g}-lv${L}`;
    const room = await p.evaluate(() => !!document.querySelector(".lvl-room .lr-b"));
    if (room) { const bs = await p.$$(".lvl-room .lr-b"), q = await bs[L - 1].boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); } else await tap(`#lvSwitch [data-l="${L}"]`);
    await p.waitForTimeout(5000); // the START screen, left alone
    if (!(await o.can("#startBtn"))) bad.push("START cannot be reached after 5 s on the first screen");
    await tap("#startBtn"); await p.waitForTimeout(800);
    const t0 = Date.now(); let done = false, where = "", askSeen = 0, seen = {}, cardRound = -1, noBar = 0;
    const hintTime = (real) => p.evaluate((r) => { TC.cfg.hintAfter = r ? window.__hint0 : 1.5; }, REAL || real); // for the questions asked from now on
    const once = (k) => { if (seen[k]) return false; seen[k] = 1; return true; }; let idle0 = 0;
    while (Date.now() - t0 < 900000) {
      const st = await p.evaluate(() => { const R = window.__reach, q = (s) => document.querySelector(s);
        return { stamp: !!q(".overlay .stamp"), wait: !!q(".overlay, .settings"), talk: !!q("#talk.show"), bar: R(q("#hearBtn")), dock: R(q("#dockHear")), askN: window.__askN, hide: window.__hide,
          ab: !!q(".ab"), sc: !!q(".sc-ov"), scNext: R(q(".sc-next")), tiles: !!q(".pz .bank .tile") && !q(".pz.ok"), box: !!q(".pz .mb-row .mb-box") && !q(".mb-box.open, .mb-box.away"), pz: !!q(".pz"),
          cards: !!q(".cards .slot") && !!q(".bubble .b2") && !q("#talk.show") && !!q(".slots b") && /\/ 2/.test((q(".slots b") || {}).textContent || "") ? (q(".slots b").textContent || "").trim() : "",
          abc: !!q("#kLine .abc-btn"), abcOk: !!q("#kLine .abc-btn.ok"), pick: !!q("#kLine .pick-btn"), big: !!q(".g4 .big") && !q("#talk.show"),
          xr: !!q(".xr .xr-card") && !q(".xr .xr-card.ok"), xrDone: !!q(".xr") && (!!q(".xr .xr-card.ok") || !q(".xr .xr-card")) }; });
      if (st.stamp) { done = true; break; }
      if (st.wait || st.sc || st.ab || st.talk || st.pz || st.cards || st.big || st.xr || st.xrDone) idle0 = 0;
      if (st.wait) { await p.waitForTimeout(300); continue; }
      if (st.sc) { where = "scratch card";
        if (st.scNext) { await tap(".sc-next", "OK ▶"); await p.waitForTimeout(600); continue; }
        if (once("scratch")) { const s0 = Date.now(); // nobody scratches: the card has to open by itself
          if (!(await until(() => !!document.querySelector(".sc-win.done"), 19000))) bad.push("the scratch card did not open by itself in 19 s"); else n["scratch by itself"] = ((Date.now() - s0) / 1000).toFixed(0) + " s";
          await p.waitForTimeout(1500); if (!(await o.can(".sc-next"))) bad.push("OK ▶ cannot be reached on the open scratch card"); }
        else { await p.waitForTimeout(300); if (st.dock) await tap("#dockHear", "🔊 scratch"); await until(() => window.__reach(document.querySelector(".sc-next")), 5000); }
        continue; }
      if (st.ab) { where = "action screen";
        if (once("ab")) { await p.waitForTimeout(5000); if (!(await o.can(".ab .done"))) bad.push("做好了 cannot be reached after 5 s on the action screen"); if (!(await o.can("#dockHear"))) bad.push("no 🔊 on the action screen after 5 s"); else count("action waited"); }
        else await p.waitForTimeout(900);
        await quiet(); await tap(".ab .done", "做好了"); await p.waitForTimeout(700); continue; }
      if (st.talk) { where = "question";
        if (st.askN !== askSeen) { askSeen = st.askN; noBar = 0;
          const real = await p.evaluate(() => window.__hintS >= window.__hint0 - 0.01); await hintTime(false);
          await question(o, `${tag}-q${st.askN}`, st, real); continue; }
        if (st.abc && st.abcOk) { await p.waitForTimeout(300); continue; }
        if (!st.bar) { if (++noBar > 40) { bad.push("the bar's 🔊 cannot be reached at a question: " + (await p.evaluate(() => window.__barWrong(null).join("; ")))); await p.evaluate(() => TC.teacherOK()); noBar = 0; } await p.waitForTimeout(200); continue; }
        await tap("#okBtn", "✓"); await p.waitForTimeout(700); continue; }
      if (!st.dock) { await p.waitForTimeout(200); continue; }
      if (st.xr) { where = "listen & tap";
        if (once("xr")) { // nobody taps: a wrong card leaves after 8 s, the other after 15 s, and the right card waves
          const k = () => p.evaluate(() => ({ gone: document.querySelectorAll(".xr .xr-card.gone").length, hint: !!document.querySelector('.xr .xr-card.hint[data-ok="1"] .xr-hand') }));
          if (!(await until(() => document.querySelectorAll(".xr .xr-card.gone").length === 1, 14000))) bad.push("listen & tap: no wrong card left after 8 s (+ Ollie's line) without a tap");
          if (!(await until(() => !!document.querySelector('.xr .xr-card.hint[data-ok="1"] .xr-hand'), 12000))) bad.push("listen & tap: the right card did not wave after 15 s without a tap");
          else { await p.waitForTimeout(700); const h = await k(); count("listen hint");
            if (h.gone !== 2) bad.push(`listen & tap: ${h.gone} wrong cards gone when the right one waves`);
            if (!(await p.evaluate(() => window.__reach(document.querySelector('.xr .xr-card[data-ok="1"]'))))) bad.push("listen & tap: the waving card cannot be reached");
            if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-listen-hint.png`) }); }
          if (!(await o.can("#dockHear"))) bad.push("no 🔊 at the listening game after waiting"); }
        else await p.waitForTimeout(900);
        await quiet(); await tap("#dockHear", "🔊 listen");
        if (!(await until(() => !!document.querySelector(".xr .xr-card.ok") || !document.querySelector(".xr"), 9000))) bad.push("🔊 did not find the card of the listening game");
        continue; }
      if (st.xrDone) { await p.waitForTimeout(300); continue; } // Ollie says the line once more and praises
      if (st.tiles) { where = "sentence tiles"; if (once("tiles")) { await p.waitForTimeout(5000);
          const t = await p.evaluate(() => ({ still: !!document.querySelector(".pz .bank .tile") && !document.querySelector(".pz.ok"), dock: window.__reach(document.querySelector("#dockHear")) }));
          if (t.still && !t.dock) bad.push("no 🔊 at the tiles after 5 s"); else if (t.still) count("tiles waited"); } else await p.waitForTimeout(500);
        await tap("#dockHear", "🔊 tiles"); await until(() => !!document.querySelector(".pz.ok"), 9000); continue; }
      if (st.box) { where = "gift boxes"; if (once("box")) { await hintTime(true); await p.waitForTimeout(5000);
          const t = await p.evaluate(() => ({ still: !!document.querySelector(".pz .mb-row .mb-box") && !document.querySelector(".mb-box.open, .mb-box.away"), dock: window.__reach(document.querySelector("#dockHear")) }));
          if (t.still && !t.dock) bad.push("no 🔊 at the gift boxes after 5 s"); else if (t.still) count("boxes waited"); } else await p.waitForTimeout(500);
        await tap("#dockHear", "🔊 box"); await until(() => !!document.querySelector(".mb-box.open"), 3000); await until(() => !!document.querySelector("#talk.show"), 4000); continue; }
      if (st.cards && st.cards.startsWith("0")) { where = "picture cards";
        if (once("cards")) { // gate 4: nobody taps a card — the monster's own hint (14 s), then the right cards light up (28 s)
          const m = () => p.evaluate(() => { const e = document.querySelector(".g4 .mon"); if (!e) return null; let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) o *= +getComputedStyle(x).opacity; const c = getComputedStyle(e); return { hint: e.classList.contains("hint"), o: +o.toFixed(2), fs: c.fontSize, col: c.color }; });
          const m0 = await m();
          if (!(await until(() => { const e = document.querySelector(".g4 .mon"); return !!e && e.classList.contains("hint"); }, 20000))) bad.push("gate 4: the monster's hint did not come in 20 s without a tap");
          else { await p.waitForTimeout(900); const m1 = await m(); count("monster hint");
            if (m0 && m1 && (m1.o < 0.99 || m1.fs !== m0.fs || m1.col !== m0.col)) bad.push(`gate 4: with its hint on the monster changes (opacity ${m0.o} → ${m1.o}, font ${m0.fs} → ${m1.fs}, colour ${m0.col} → ${m1.col})`);
            if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-monster-hint.png`) }); }
          if (!(await until(() => !!document.querySelector(".g4 .card.glowc"), 20000))) bad.push("gate 4: the right cards did not light up after 28 s without a tap"); else { count("cards lit");
            const cover = await p.evaluate(() => [...document.querySelectorAll(".cards .slot")].filter((s) => getComputedStyle(s).visibility !== "hidden" && s.getBoundingClientRect().width > 0 && !window.__reach(s)).length);
            if (cover) bad.push(`gate 4: ${cover} card(s) cannot be reached after waiting`); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-cards-lit.png`) }); }
          if (!(await o.can("#dockHear"))) bad.push("no 🔊 at the picture cards after waiting"); }
        else if (cardRound !== st.askN) await p.waitForTimeout(300);
        cardRound = st.askN; await tap("#dockHear", "🔊 cards"); await until(() => !!document.querySelector("#talk.show"), 15000); continue; }
      if (st.cards) { await p.waitForTimeout(300); continue; }
      if (st.pz || st.big) { await p.waitForTimeout(250); continue; } // a tile or a box is on its way; gate 4: the picture of the next question is
      // a scene without a step of its own (Ollie talks, a picture moves, gate 3's nap …): the teacher waits two seconds, looks
      // again and only then presses 🔊 — so the press never meets tiles or boxes that have just come
      where = "scene"; if (idle0 && Date.now() - idle0 >= 2000) { const still = await p.evaluate(() => { const q = (s) => document.querySelector(s); return !q("#talk.show, .pz, .ab, .sc-ov, .overlay, .settings") && !(q(".cards .slot") && q(".bubble .b2")) && window.__reach(q("#dockHear")); });
        if (still) { await tap("#dockHear", "🔊 scene"); idle0 = 0;
          // the question came in the same moment (the finger was on its way): the press has done that question's step — 低年級: the
          // letter is chosen — so it is not a question nobody answers any more; the loop below finishes it like a teacher would
          const met = await p.evaluate(() => window.__metAsk); if (met && met !== askSeen) { askSeen = met; count("🔊 met a question that had just come"); }
          await p.waitForTimeout(1200); } }
      else { if (!idle0) idle0 = Date.now(); await p.waitForTimeout(250); }
      continue;
    }
    if (done) { await p.waitForTimeout(6000); // the stamp, left alone
      if (!(await o.can(".res-actions .big-btn.go"))) bad.push("DONE cannot be reached after 6 s on the stamp screen");
      const s0 = Date.now(); let open = true;
      while (open && Date.now() - s0 < 12000) { await tap(".res-actions .big-btn.go", "DONE"); await p.waitForTimeout(900); open = await p.evaluate(() => !!document.querySelector(".overlay .stamp")); }
      if (open) bad.push("DONE did not close the stamp in 12 s"); }
    else bad.push("did not reach the stamp (stopped at: " + (where || "the game") + ")");
    const s = await verdict(o);
    if (!n["hint (real time)"] && !bad.some((x) => /hint did not come/.test(x))) bad.push("no question was waited at for the real hint time");
    if (g === 4 && !n["monster hint"] && !bad.some((x) => /monster's hint/.test(x))) bad.push("gate 4: the picture cards were never waited at");
    const xn = await p.evaluate(() => (TC.pace.extras || []).map((x) => x.form)).catch(() => []);
    if (xn.length !== XR) bad.push(`${xn.length} review games, not ${XR}`);
    if (xn.indexOf("tap") >= 0 && !n["listen hint"] && !bad.some((x) => /listen & tap/.test(x))) bad.push("the listening game was never waited at");
    if (XR) n["review games"] = xn.join(",");
    if (!s.rules) bad.push("the game's own style sheet was not found (the test has to learn where the game puts it)");
    line(!bad.length, `gate ${g} ${LV[L]} ${dir ? file : "(online page)"} ${VW}x${VH}`, `${Math.round((Date.now() - t0) / 1000)}s ${JSON.stringify(n)}${bad.length ? " | " + [...new Set(bad)].join(" | ") : ""}`);
    if (o.part && o.part.length) console.log("     (not a failure) an animation that moves only a part of what it names: " + o.part.join(" ; "));
    if (o.stalls.length) console.log("     (not a failure) the page drew no frame for a moment, so the hint was looked at again: " + o.stalls.join(" ; "));
    await o.ctx.close();
  }

  async function final() {
    const file = dir ? fs.readdirSync(dir).find((x) => /^(final-gate|終點).*\.html$/.test(x)) : "";
    const o = await open(dir && file ? "file://" + encodeURI(path.join(dir, file)) : base + "/control.html", !!(dir && file)); o.gate = 0;
    const { p, bad, n, tap, until } = o, t0 = Date.now();
    await p.waitForTimeout(4000); if (!(await o.can("#startBtn"))) bad.push("START cannot be reached after 4 s"); await tap("#startBtn");
    if (!(await until(() => !!document.querySelector("#talk.show"), 40000))) bad.push("START did not open the last question");
    else { await question(o, "final", { askN: await p.evaluate(() => window.__askN), abc: false, pick: await p.evaluate(() => !!document.querySelector("#kLine .pick-btn")) }, true); }
    await verdict(o);
    line(!bad.length, `Final Gate ${dir && file ? file : "(online page)"} ${VW}x${VH}`, `${Math.round((Date.now() - t0) / 1000)}s ${JSON.stringify(n)}${bad.length ? " | " + [...new Set(bad)].join(" | ") : ""}`);
    await o.ctx.close();
  }

  const jobs = []; for (const g of gates) for (const L of levels) jobs.push(() => play(g, L)); if (FINAL) jobs.push(final);
  let next = 0; await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, async () => { while (next < jobs.length) { const j = jobs[next++]; try { await j(); } catch (e) { line(false, "a play broke", e.message.split("\n")[0]); } } }));
  await b.close();
  console.log(fail ? `\n${fail} FAILED` : "\nOK  the teacher's buttons stay in reach however long a group waits");
  process.exit(fail ? 1 : 0);
})();
