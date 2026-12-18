/* =====================================================================
   Tucheng English Day — shared engine for every gate
   - one big START button per screen (no passport scanning), level 低／中／高年級
   - AI speech recognition (Web Speech API) + teacher override
   - human pronunciation clips (Wikimedia Commons) / labelled computer voice
   - voice recording replay, stamps, optional Google Sheet sync
   ===================================================================== */
(function () {
  "use strict";
  const TC = (window.TC = window.TC || {});
  /* Calm pictures — on request only: "?calm=1" in the address (remembered for this tab; "?calm=0" ends it). The computer's own
     setting "reduce motion" (Windows: 動畫效果 off; a browser then reports prefers-reduced-motion) changes NOTHING: every
     classroom shows the same lively game (the teacher, 2026-12-07: 「動畫非常可愛吸引人」). Until 2026-12-08 that setting cut
     every animation to 0.01 s — and an ENDLESS animation of 0.01 s is a flicker from frame to frame (measured with that setting
     emulated: gate 1 had 111 of them at once, the hint of the two buttons among them; the tap effects and the 3D turning were
     off). Whether a classroom computer has the setting off is not known — so it must not matter.
     tools/tests/motion.js plays every show page with the setting emulated and fails when anything differs. */
  TC.calm = (function () { let on = false;
    try { const m = /[?&]calm=([01])(?:&|$)/.exec(location.search); if (m) sessionStorage.setItem("tcCalm", m[1]); on = sessionStorage.getItem("tcCalm") === "1"; } catch (e) { on = /[?&]calm=1(?:&|$)/.test(location.search); }
    if (on) document.documentElement.classList.add("calm"); return on; })();
  const $ = (s, r = document) => r.querySelector(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  TC.$ = $; TC.sleep = sleep;
  TC.h = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else if (k === "style") e.style.cssText = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  const h = TC.h;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  TC.esc = esc;

  /* ---------------- settings (stored on this device only) ---------------- */
  const DEF = { syncUrl: "", listen: false, /* no microphone at the venue: the host presses the tick; older saved "asr" settings are ignored on purpose */ volume: 0.9, voice: "", roster: "", hintAfter: 9, rounds: 0, gateTime: 30, /* one gate = 30 seconds (the teacher, 2026-12-16: 「改成每關30秒」「您秒數都要設定成30秒倒數的版面」「無論如何30秒就出現刮刮卡」「把最精華有趣互動動畫精彩的畫面留下來 每關30秒」); from 2026-12-08 to 12-15 it was 6 minutes (「抓定時間6分鐘一個關卡」), on 2026-12-07 6 min 30 s — ⚙ 每關時間 still offers them; 0 = no clock, fixed number of questions */ ollieAsks: true, sentence: "auto", level: 1 };
  TC.cfg = Object.assign({}, DEF, safeJSON(localStorage.getItem("tc_cfg")) || {});
  delete TC.cfg.wordVoice; // 2026-12-04: the Wikimedia recordings are gone — every voice is ElevenLabs
  TC.cfg.ollieAsks = true; // 115.11.20: the 老師問 mode was removed — Ollie (the TV) always asks
  // 115.11.20: three levels — 1 低年級 (only the ABC letter + do the action) · 2 中年級 (whole sentence shown, read it) · 3 高年級 (fill in the blank)
  if (!TC.cfg.lv3) { TC.cfg.level = TC.cfg.level === 2 ? 3 : 2; TC.cfg.lv3 = 1; } // old 初級 (word shown) → 中年級, old 中級 (blank) → 高年級
  // 2026-12-16 (the teacher: 「您秒數都要設定成30秒倒數的版面」): every computer goes to 30 seconds ONCE — also one that kept 6 minutes,
  // 不計時 or 快速 3 回合 (quick mode has no clock); what the teacher sets in ⚙ afterwards stays
  if (!TC.cfg.t30) { TC.cfg.gateTime = 30; TC.cfg.rounds = 0; TC.cfg.t30 = 1; }
  // 2026-12-18 (the principal, through the teacher: 「把時間限制去除，但是每個人要闖三題，然後三題要從十幾題隨機挑出來，因為題庫題目太少，
  // 後面的學生都知道答案了」「每三題一張刮刮卡…4-6題題目要不一樣 7-9題也不一樣」): every computer goes ONCE to THREE QUESTIONS per
  // visit, no clock (cfg.rounds = 3, the old quick mode), the questions dealt from the gate's deck (TC.deal below)
  if (!TC.cfg.q3) { TC.cfg.rounds = 3; TC.cfg.gateTime = 0; TC.cfg.q3 = 1; }
  { const q = +(new URLSearchParams(location.search).get("lv") || 0); if (q >= 1 && q <= 3) TC.cfg.level = q; }
  if (!(TC.cfg.level >= 1 && TC.cfg.level <= 3)) TC.cfg.level = 2;
  TC.LEVELS = { 1: { zh: "低年級", tip: "1–2 年級 · 大小寫字母＋做動作" }, 2: { zh: "中年級", tip: "3–4 年級 · 看整句念出來" }, 3: { zh: "高年級", tip: "5–6 年級 · 點字填空再念" } };
  try { localStorage.setItem("tc_cfg", JSON.stringify(TC.cfg)); } catch (e) {}
  TC.saveCfg = () => { try { localStorage.setItem("tc_cfg", JSON.stringify(TC.cfg)); } catch (e) {} };
  function safeJSON(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  /** rounds per child: standard, or capped in quick mode */
  TC.rounds = (d) => (TC.cfg.rounds ? Math.min(d, TC.cfg.rounds) : d);

  /* ---------------- the clock of a gate: 30 秒 since 2026-12-16 (below); 每一關 6 分鐘 from 2026-12-08 to 12-15 (the teacher,
     2026-12-08: 「抓定時間6分鐘一個關卡」), still one of the choices of ⚙ 每關時間 ----------------
     (2026-12-07: 「每一關要6.5分鐘 6關要40分鐘 請重新拿捏出題 不少不多剛剛好」 — the next day the teacher fixed it at six minutes.)
     Nobody knows beforehand how fast a group answers, so the NUMBER of questions is not fixed any more: the clock decides.
     station.js starts the clock at START (TC.pace.begin). Before every question a gate asks TC.pace.more(done, { tail }):
     "is there time for one more — with my own finale (tail seconds), the word puzzle (中／高年級), one gift box, the scratch card and
     the stamp still to come?"  A slow group is asked fewer questions, never fewer than PACE.MIN; a fast group gets the whole list ONCE
     and then goes on to the ending — a list never starts again (the teacher, 2026-12-08: 「題目不能重複」); the stamp is meant to be on the screen PACE.STAMP seconds before the time is up (stickers, next room).
     Off — ⚙ 每關時間 = 不計時, quick mode (快速 3 回合) or ?t=0 in the address: more() is always true and every gate asks its
     fixed number as before.  ?t=<seconds> sets another length for this page only (the tests use it). */
  /* Seconds, fitted to the simulated "ordinary" group of 2026-12-08 (a robot that waits 14 s before every ✓ and 3 s per word
     tile — NOT real children): the word puzzle and a gift box are [fixed part, part that grows with the group's speed P.f];
     the scratch card (the child scratches, or it scratches itself after 14 s; the points stay up to 9 s) does not depend on
     the group, the stamp follows it at once (RESULT); STAMP is the time kept free after the stamp (stickers, next room). P.f = what a question took lately / what it takes the ordinary
     group in this gate (o.unit of TC.pace.more, NOMINAL when a gate gives none); 1 = ordinary, above SLOW no word puzzle. */
  /* 2026-12-13 (the teacher: 「每一個關卡都要到操作到六分鐘才可以停止。如果六分鐘還沒有到，就繼續出題目…整個畫面就不要停，不需要提早結束」
     「遊戲方式可以變化…一定要做到六分鐘才會結束…要非常簡單…題目的範圍不能超過手冊的範圍」): a visit now USES its six minutes.
     When the gate's own list, its word puzzle and its gift boxes are done and time is left, the EXTRA GAMES go on — little
     listening, word-order and action games with this gate's own booklet lines (TC.extraRound in js/puzzles.js) — one after
     the other until the ending just fits. The stamp is meant to be up STAMP = 12 seconds before the time is up (it was 30:
     the scratch card now starts at about 5:29 of 6:00). A question, a puzzle, a box or an extra game is started only when
     all of it fits but for OVER seconds at most (or half of it, when it is short) — the extra games fill what is left. */
  /* 2026-12-16 (the teacher: 「改成每關30秒」「無論如何30秒就出現刮刮卡」「把最精華有趣互動動畫精彩的畫面留下來 每關30秒」): THE SHORT
     VISIT.  A clock of SHORT seconds or less (30 s by default) plays only the heart of the gate: no opening line of Ollie, no word
     puzzle, no gift box, no review game — the gate's own questions with their animations (at least TWO — SMIN; the teacher, 2026-12-17: 「至少兩題」), and its own finale while
     there is time.  At 0:00 the scratch card comes WHATEVER is on the screen (station.js cuts the gate off, js/core.js TC.cutOff);
     a gate that is done before 0:00 shows a big countdown until then.  A further question is started only when most of it
     still fits (SGO × what one question of this group took — the answer and its animation; the last STAIL seconds of the
     finale may be cut).  The scratch card scratches itself after SCARD seconds and shows its points SSTAY seconds. */
  const PACE = { MIN: 4, NOMINAL: 22, PUZZLE: [6, 28], BOX: [10, 14], SCRATCH: 18, RESULT: 1, STAMP: 12, SLOW: 1.3, GO: 0.5, OVER: 8, RED: 30,
    SHORT: 60, SMIN: 2, SGO: 0.8, STAIL: 5, SWARN: 10, SRED: 5, SCARD: 8, SSTAY: 5 };
  TC.PACE = PACE;
  { const q = new URLSearchParams(location.search).get("t"); if (q != null && q !== "" && isFinite(+q)) TC.paceQuery = Math.max(0, +q); }
  // ?t=<seconds> in the address (the test suites, one page) means the clock or — t=0 — the fixed numbers: no three-question deck
  // on that page (not saved: the settings were stored above)
  if (TC.paceQuery != null) TC.cfg.rounds = 0;
  /* ?xr=<n> (the tests): without the clock, so many extra games are played after the gift boxes (with the clock the clock decides) */
  { const q = new URLSearchParams(location.search).get("xr"); if (q != null && q !== "" && isFinite(+q)) TC.extraQuery = Math.max(0, Math.round(+q)); }
  /** the seconds one gate may take (0 = no clock) */
  TC.gateSeconds = () => (TC.cfg.rounds ? 0 : TC.paceQuery != null ? TC.paceQuery : Math.max(0, +TC.cfg.gateTime || 0));
  const P = (TC.pace = {
    on: false, total: 0, t0: 0, wrap: false, marks: [], asked: 0, f: 1,
    said: [],   // what was asked in this visit ({ say, low }: TC.ask writes it down) — the extra games begin with these lines
    extras: [], // the extra games of this visit ({ form, key, say }: TC.extraRound; the tests read it)
    begin(sec) { P.total = Math.max(0, +sec || 0); P.on = P.total > 0; P.short = P.on && P.total <= PACE.SHORT; P.t0 = performance.now(); P.wrap = false; P.marks = []; P.asked = 0; P.f = 1; P.est = 0; P.said = []; P.extras = []; },
    end() { P.on = false; P.short = false; P.wrap = false; },
    elapsed() { return (performance.now() - P.t0) / 1000; },
    left() { return P.on ? P.total - P.elapsed() : Infinity; },
    /** the teacher's clock menu: one minute more / less */
    add(sec) { if (P.on) { P.total = Math.max(P.elapsed() + 30, P.total + sec); P.wrap = false; } },
    /** the teacher's clock menu 「現在收尾」: no further question, no puzzle, no gift box — straight to the scratch card and the stamp
        (works without the clock too) */
    wrapUp() { P.wrap = true; },
    /** what this group needs for "PUZZLE" | "BOX" | "SCRATCH" (seconds) */
    cost(k) { const v = PACE[k]; return Array.isArray(v) ? v[0] + v[1] * P.f : v; },
    /** does the word puzzle belong to this visit?  中／高年級 only, and not for a group that needs long for every question
        (a slow group keeps its time for the easy part: the questions of the gate) */
    puzzle(level) { return level >= 2 && P.f <= PACE.SLOW; },
    /** the seconds the rest of the visit needs once the gate's own game is over */
    rest() { return P.short ? 0 : PACE.SCRATCH + PACE.RESULT + PACE.STAMP; }, // from the scratch card to the end of the visit (a short visit: the card comes AT 0:00)
    ending(level) { return P.short ? 0 : (P.puzzle(level) && P.hasPuzzle() ? P.cost("PUZZLE") : 0) + (P.hasBox(level) ? P.cost("BOX") : 0) + P.rest(); },
    /** does this gate have a word puzzle / a gift box for this level?  (2026-12-12: gates 2 and 3 have no puzzle sentence, and
        低年級 opens only the boxes with an easy word — the ending must not keep time for what never comes) */
    hasPuzzle() { const C = window.TC_CONTENT || {}; return TC.gate == null || ((C.sentences || {})[TC.gate] || []).length > 0; },
    hasBox(level) { return TC.gate == null || !TC.boxPool || TC.boxPool(TC.gate, level).length > 0; },
    /** may the gate ask one more question?  done = questions asked so far · o.tail = seconds of the gate's own finale ·
        o.min = at least so many · o.keep = questions that must still come after this one (gate 6 always reads the last page,
        gates 2 and 3 end with one more question) · o.unit = seconds of one question for an ordinary group in this gate.
        P.asked counts the questions that were let through. */
    more(done, o) { const yes = P.room(done, o || {}); if (yes) P.asked = done + 1; return yes; },
    room(done, o) {
      if (P.wrap && done) return false;
      if (!P.on) return true;
      const now = performance.now();
      P.marks[done] = now;
      if (done < (P.short ? PACE.SMIN : o.min || PACE.MIN)) return true; // a short visit: at least TWO questions (the teacher, 2026-12-17)
      const k = Math.min(done, 3), from = P.marks[done - k] || P.t0;
      const est = Math.max(8, Math.min(70, (now - from) / 1000 / k)); // what one question took lately (the last three)
      P.est = est;
      P.f = Math.max(0.5, Math.min(1.8, est / (o.unit || PACE.NOMINAL))); // … and with it how fast this group is
      // a short visit: one more only while most of it fits — with what must still come after it (o.keep) and a few seconds
      // of the gate's finale; the card comes at 0:00 anyway
      if (P.short) return P.left() - Math.min(o.tail || 0, PACE.STAIL) - (o.keep || 0) * est >= PACE.SGO * est;
      // one more only if at least half of it fits — and all of it but for OVER seconds (a slow group's question is long:
      // half of it would be too much over the time now that the stamp comes only 12 s before the end)
      return P.left() - (o.tail || 0) - P.ending(TC.kid ? TC.kid.level : 2) - (o.keep || 0) * est >= P.part(est);
    },
    /** the part of something that takes `sec` seconds that must still fit before it is started */
    part(sec) { return sec - Math.min(sec * PACE.GO, PACE.OVER); },
    /** may a gate still ask the question it keeps for its end (gate 2's finale, gate 3's wake-up call, gate 6's last page)?
        With a long clock: unless the teacher pressed ⏩ 現在收尾 (as before).  A short visit: only while most of a question
        of this group still fits — otherwise the gate goes straight on to its finale. */
    oneMore() { if (TC.deckOn && TC.deckOn()) return false; /* three questions per visit (2026-12-18): no finale question — gate 2's finale is a card of the deck, gate 3's alarm clock wakes Ollie */ return !P.wrap && (!P.short || P.left() >= PACE.SGO * (P.est || PACE.NOMINAL)); },
    /** is there time for something that needs `need` seconds until the time is up?  (always yes without the clock) */
    fits(need) { return !P.wrap && (!P.on || P.left() >= need); }
  });
  TC.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /** questions for a gate that follows the clock: next(i) gives the i-th — the whole list in a new order, then the list again in
      another order (a fast group), and so on; a new round never begins with the question that was just asked */
  TC.laps = function (pool) {
    let list = [];
    return (i) => {
      while (list.length <= i && pool.length) { const lap = TC.shuffle(pool); if (list.length && lap.length > 1 && lap[0] === list[list.length - 1]) lap.push(lap.shift()); list = list.concat(lap); }
      return list[i];
    };
  };

  /* ---------------- THE DECK of a gate (2026-12-18, the principal: 「每個人要闖三題，三題要從十幾題隨機挑出來…後面的學生都知道
     答案了」「每三題一張刮刮卡…4-6題題目要不一樣 7-9題也不一樣」) ----------------
     A visit of three questions (TC.cfg.rounds = 3, no clock) is DEALT three cards from the gate's deck: the gate's own questions
     and — so that every gate has nine and more — its gift-box sentences and its word-puzzle sentence (js/content.js: they belong
     to this gate only).  The deck is shuffled once and dealt in order, three by three, so the next two groups get other questions;
     only when it is used up is a new deck shuffled, with the questions of the last two visits put at its end.  It is kept in
     localStorage (tc_deck_<gate>) so a reload goes on with it.  A card a level cannot have (低年級: a box without an easy word,
     the puzzle) is passed over for that visit and stays for the next one; every visit gets at least one of the gate's own
     questions (its animation is the heart of the gate).  keys: g1 scene.say, g2 qa.t (the finale is one of them), g3 action.say,
     g4 "L:<letter>" (a monster) / "W:<word>" (a bonus picture), g5 line.say, g6 page.say; "box:<sentence>", "PUZ" (not "pz": that is a style class of js/puzzles.js). */
  TC.deckOn = () => !!TC.cfg.rounds && !TC.pace.on;
  TC.deckNative = function (gate) {
    const G = (TC_CONTENT.gates || {})[gate] || {};
    if (G.scenes && G.scenes.length) return G.scenes.map((x) => x.say);
    if (G.qa && G.qa.length) return G.qa.map((x) => x.t).concat(G.finale ? [G.finale.t] : []);
    if (G.actions && G.actions.length) return G.actions.map((x) => x.say);
    if (G.lines && G.lines.length) return G.lines.map((x) => x.say);
    if (G.pages && G.pages.length) return G.pages.map((x) => x.say);
    if (G.words && G.words.length) {
      const L = TC.g4Letters ? TC.g4Letters(G) : [...new Set(G.words.filter((w) => G.words.filter((v) => v.L === w.L).length > 1).map((w) => w.L))];
      return L.map((l) => "L:" + l).concat(G.words.filter((w) => L.indexOf(w.L) < 0).map((w) => "W:" + w.w));
    }
    return [];
  };
  TC.deckExtra = (gate) => ((TC_CONTENT.boxes || {})[gate] || []).map((b) => "box:" + b.text).concat(((TC_CONTENT.sentences || {})[gate] || []).length ? ["PUZ"] : []);
  TC.deckFits = function (gate, key, level) {
    if (key === "PUZ") return level >= 2;
    if (key.slice(0, 4) === "box:") return TC.boxPool(gate, level).some((b) => "box:" + b.text === key);
    return true;
  };
  TC.deal = function (gate, level, n) {
    n = n || 3;
    const K = "tc_deck_" + gate, nat = TC.deckNative(gate), ext = TC.deckExtra(gate), all = nat.concat(ext);
    const core = nat.filter((k) => k.slice(0, 2) !== "W:"); // every visit gets at least one of these (gate 4: a monster — a bonus picture alone has no monster to dance)
    let st = null; try { st = JSON.parse(localStorage.getItem(K)); } catch (e) {}
    if (!st || !Array.isArray(st.deck)) st = { deck: [], recent: [] };
    st.deck = st.deck.filter((k) => all.indexOf(k) >= 0); st.recent = (st.recent || []).filter((k) => all.indexOf(k) >= 0);
    // a new deck: the extra cards spread out (one in each three as far as they go), the cards of the last two visits at its end
    const fresh = () => {
      const N = TC.shuffle(nat), E = TC.shuffle(ext), T = Math.max(1, Math.ceil(all.length / n)), slots = [];
      for (let t = 0; t < T; t++) slots.push([]);
      E.forEach((k, i) => slots[i % T].push(k));
      let j = 0; for (let t = 0; t < T; t++) while (slots[t].length < n && j < N.length) slots[t].push(N[j++]);
      for (; j < N.length; j++) slots[T - 1].push(N[j]);
      const d = [].concat(...slots.map((x) => TC.shuffle(x))), old = st.recent.concat(got);
      return d.filter((k) => old.indexOf(k) < 0).concat(d.filter((k) => old.indexOf(k) >= 0).sort((a, b) => old.indexOf(a) - old.indexOf(b))); // the oldest of them first
    };
    const got = [];
    const take = () => {
      for (let i = 0; i < st.deck.length && got.length < n; ) {
        const k = st.deck[i], needCore = got.length === n - 1 && !got.some((g) => core.indexOf(g) >= 0);
        if (got.indexOf(k) < 0 && TC.deckFits(gate, k, level) && (!needCore || core.indexOf(k) >= 0)) { got.push(k); st.deck.splice(i, 1); } else i++;
      }
    };
    if (!st.deck.length) st.deck = fresh();
    take();
    // this deck cannot fill the visit (used up, or what is left is not for this level): a new deck goes behind it — the cards
    // left stay first, and no card comes twice in one visit
    if (got.length < n) { const keep = st.deck; st.deck = keep.concat(fresh().filter((k) => keep.indexOf(k) < 0 && got.indexOf(k) < 0)); take(); }
    st.recent = st.recent.concat(got).slice(-2 * n);
    try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {}
    return { keys: got, native: got.filter((k) => nat.indexOf(k) >= 0), pz: got.indexOf("PUZ") >= 0, boxes: got.filter((k) => k.slice(0, 4) === "box:").map((k) => k.slice(4)) };
  };
  /** the rows of a gate's own list that were dealt to this visit (null: no deck — the gate chooses as before) */
  TC.dealt = function (api, list, keyOf) {
    const d = api && api.deal; if (!d) return null;
    return d.native.map((k) => list.find((x) => keyOf(x) === k)).filter(Boolean);
  };

  /* ---------------- players (kept for the Live Board colours; passport scanning was removed) ----------------
     (a new player id is made each time START is pressed)  */
  const AV_COLORS = ["#ffc83d", "#2ee6b6", "#4cc9ff", "#ff5fa2", "#9b6bff", "#ff9a2e", "#7ee36b", "#ff7a7a"];
  TC.levelFromGrade = (g) => (g <= 2 ? 1 : g <= 4 ? 2 : 3); // 1 低年級 · 2 中年級 · 3 高年級
  TC.parseKid = function (raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    const m = s.match(/^TCES[-_ ]?(\d{1,3})[-_ ]?([1-6])[-_ ]?(.*)$/i);
    if (!m) return null;
    const id = m[1].padStart(2, "0"), grade = +m[2];
    let name = (m[3] || "").replace(/[._]+/g, " ").trim();
    const r = TC.roster()[id];
    if (!name && r) name = r.name;
    if (!name) name = "Traveler " + id;
    name = name.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w+/g, (w) => w);
    return mkKid(id, name, grade);
  };
  function mkKid(id, name, grade) {
    return { id, name, grade, level: TC.levelFromGrade(grade), color: AV_COLORS[(+id) % AV_COLORS.length] };
  }
  TC.mkKid = mkKid;
  TC.kidPayload = (k) => `TCES-${k.id}-${k.grade}-${k.name.replace(/\s+/g, ".")}`;
  TC.roster = function () {
    const out = {};
    String(TC.cfg.roster || "").split(/\n/).forEach((line) => {
      const p = line.split(/[,\t]| {1,}/).map((x) => x.trim()).filter(Boolean);
      if (p.length >= 2 && /^\d+$/.test(p[0])) {
        const id = p[0].padStart(2, "0");
        const g = p.find((x, i) => i > 0 && /^[1-6]$/.test(x));
        const name = p.slice(1).filter((x) => x !== g).join(" ");
        out[id] = { id, name, grade: g ? +g : 3 };
      }
    });
    return out;
  };

  /* ---------------- sound effects (synthesised, no files) ---------------- */
  let ac = null, bus = null;
  TC.ac = () => {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) {
        ac = new C();
        // master bus: compressor + a soft echo send so effects sound full on TV speakers
        const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(ac.destination);
        bus = ac.createGain(); bus.gain.value = 1; bus.connect(comp);
        const d = ac.createDelay(1); d.delayTime.value = 0.16; const fb = ac.createGain(); fb.gain.value = 0.22; const wet = ac.createGain(); wet.gain.value = 0.18;
        const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3500;
        bus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(comp);
      }
    }
    if (ac && ac.state === "suspended") ac.resume();
    return ac;
  };
  const out = () => bus || (ac && ac.destination);
  function tone(f, t0, dur, type = "sine", vol = 0.25, f2 = null) {
    const c = TC.ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, c.currentTime + t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + t0 + dur);
    const v = vol * TC.cfg.volume;
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(v, c.currentTime + t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g).connect(out()); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  function noise(t0, dur, vol = 0.3, hp = 800) {
    const c = TC.ac(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "highpass"; f.frequency.value = hp; g.gain.value = vol * TC.cfg.volume;
    s.buffer = b; s.connect(f).connect(g).connect(out()); s.start(c.currentTime + t0);
  }
  function sparkle(t0) { for (let i = 0; i < 6; i++) tone(2093 + Math.random() * 1500, t0 + i * 0.045, 0.12, "sine", 0.06); }
  TC.tone = tone; TC.noise = noise; // js/toys.js builds its own little sound effects (gulp, cuckoo, knock …) from these; nothing is spoken
  /* Sounds children like (the teacher, 2026-12-07: 「音效要討小孩喜歡的方式」): xylophone and glockenspiel notes, bubbles, boings and
     slide whistles instead of bare square and sawtooth beeps — and a soft "uh-oh" instead of a buzzer for a wrong tap, so nobody
     is told off in front of the parents.  Everything is synthesised here from sine waves and noise: no sound file, no tune. */
  /** a tone whose pitch slides through the points [[seconds, Hz], …] (boing, slide whistle, bubble) */
  function bend(pts, t0, type = "sine", vol = 0.2, hold = 0.6) {
    const c = TC.ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), T = c.currentTime + t0, end = pts[pts.length - 1][0], v = vol * TC.cfg.volume;
    o.type = type; o.frequency.setValueAtTime(pts[0][1], T);
    pts.slice(1).forEach(([t, f]) => o.frequency.exponentialRampToValueAtTime(f, T + t));
    g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(v, T + 0.015); g.gain.setValueAtTime(v, T + end * hold); g.gain.exponentialRampToValueAtTime(0.0001, T + end);
    o.connect(g).connect(out()); o.start(T); o.stop(T + end + 0.05);
  }
  /** a breath of air that sweeps up or down (swish) */
  function swish(t0, dur, f1, f2, vol = 0.2) {
    const c = TC.ac(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), T = c.currentTime + t0;
    f.type = "bandpass"; f.Q.value = 1.1; f.frequency.setValueAtTime(f1, T); f.frequency.exponentialRampToValueAtTime(f2, T + dur);
    g.gain.value = vol * TC.cfg.volume; s.buffer = b; s.connect(f).connect(g).connect(out()); s.start(T);
  }
  const xylo = (f, t, v = 0.28) => { tone(f, t, 0.34, "sine", v); tone(f * 4, t, 0.07, "sine", v * 0.3); };                                   // a wooden bar
  const glock = (f, t, v = 0.2, d = 0.7) => { tone(f, t, d, "sine", v); tone(f * 2.76, t, d * 0.35, "sine", v * 0.2); tone(f * 5.4, t, d * 0.15, "sine", v * 0.08); }; // a little metal bar
  const bubble = (t, f = 440, v = 0.3) => bend([[0, f], [0.075, f * 2.5]], t, "sine", v, 0.35);
  TC.sfx = function (name) {
    switch (name) {
      case "ding": glock(1047, 0, 0.2, 0.5); glock(1319, 0.07, 0.2, 0.5); glock(1568, 0.14, 0.22, 0.8); sparkle(0.2); break;             // a right answer: ti-ti-ting
      case "sparkle": sparkle(0); break;
      case "coin": glock(988, 0, 0.18, 0.14); glock(1319, 0.075, 0.22, 0.5); break;
      case "pop": bubble(0, 460, 0.32); break;
      case "click": tone(1300, 0, 0.05, "sine", 0.16, 900); break;                                                                          // a soft wooden tick
      case "wrong": bend([[0, 392], [0.17, 370]], 0, "sine", 0.2, 0.7); bend([[0, 311], [0.3, 277]], 0.2, "sine", 0.2, 0.7); tone(196, 0, 0.16, "triangle", 0.07); tone(155.5, 0.2, 0.28, "triangle", 0.07); break; // "uh-oh", kindly
      case "boost": bend([[0, 380], [0.75, 1500]], 0, "sine", 0.16, 0.8); swish(0, 0.8, 500, 3600, 0.16); break;                             // a slide whistle going up
      case "whoosh": swish(0, 0.4, 500, 3200, 0.24); break;
      case "stamp": tone(100, 0, 0.32, "sine", 0.65, 42); noise(0, 0.12, 0.3, 250); glock(784, 0.2, 0.18, 0.4); glock(1047, 0.3, 0.2, 0.9); break; // thump — ta-da
      case "drum": for (let i = 0; i < 14; i++) noise(i * 0.07, 0.06, 0.18 + i * 0.01, 300); break;
      case "tick": tone(1000, 0, 0.05, "sine", 0.16, 720); break;
      case "kick": tone(150, 0, 0.18, "sine", 0.6, 45); break;
      case "snare": noise(0, 0.12, 0.25, 1200); break;
      case "hat": noise(0, 0.04, 0.12, 6000); break;
      case "fanfare": [523, 659, 784, 1047].forEach((f, i) => { tone(f, i * 0.12, 0.35, "triangle", 0.22); xylo(f * 2, i * 0.12, 0.1); }); [1047, 1319, 1568].forEach((f) => { tone(f, 0.5, 1.1, "triangle", 0.15); glock(f * 2, 0.5, 0.05, 1.1); }); tone(131, 0.5, 1.1, "sine", 0.35); tone(262, 0.5, 1.1, "sine", 0.18); sparkle(0.55); break;
      case "levelup": [392, 523, 659, 784].forEach((f, i) => xylo(f, i * 0.07, 0.24)); glock(1047, 0.28, 0.22, 0.7); sparkle(0.36); break;    // a run up the xylophone
      // new, for the lively touches of js/fx.js and the clock
      case "boing": bend([[0, 190], [0.09, 560], [0.2, 300], [0.3, 470], [0.4, 330], [0.52, 400]], 0, "sine", 0.24, 0.5); break;
      case "bubble": bubble(0, 520, 0.22); bubble(0.09, 700, 0.18); break;
      case "slide": bend([[0, 1400], [0.45, 420]], 0, "sine", 0.16, 0.8); break;                                                             // a slide whistle going down
      case "tada": xylo(392, 0, 0.24); xylo(523, 0.1, 0.24); [523, 659, 784, 1047].forEach((f) => glock(f, 0.22, 0.12, 1)); sparkle(0.3); break;
      // the campus surprises (js/campus3d.js): rain and the school bell
      case "rain": for (let i = 0; i < 26; i++) noise(i * 0.09, 0.12, 0.05, 2500 + Math.random() * 2500); break;
      case "bell": // the school chime everyone knows (the Westminster Quarters, a traditional tune from 1793): Mi Do Re Sol · Sol Re Mi Do
        [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => { const t = i * 0.55 + (i > 3 ? 0.45 : 0); tone(f, t, 1.6, "sine", 0.22); tone(f * 2.76, t, 0.5, "sine", 0.04); tone(f * 2, t, 0.9, "sine", 0.06); }); break;
      case "catch": xylo(659, 0, 0.22); xylo(440, 0.12, 0.22); glock(880, 0.24, 0.2, 0.5); break;
    }
  };

  /* ---------------- voices: human clips first, labelled TTS otherwise ---------------- */
  TC.audioBase = "assets/audio/";
  /* where a clip's sound comes from: its mp3 file — or, in the single-file classroom edition (tools/build_classroom.py),
     a data: address built into the page (TC_AUDIO_DATA[file]) */
  const fileSrc = (file) => (window.TC_AUDIO_DATA && window.TC_AUDIO_DATA[file]) || (/^data:/.test(file) ? file : TC.audioBase + file);
  /* Six voices, all made with ElevenLabs (AI voices) — three women and three men, one pair for every two gates:
       gates 1–2   "f"  Bella   + "m"  Liam     the two full sets (el-words / ai-sentences, and window.TC_VOICE_M: clip key → file)
       gates 3–4   "f2" Jessica + "m2" Chris    window.TC_VOICES[voice]: clip key → file; each holds the lines of its two gates
       gates 5–6   "f3" Matilda + "m3" Brian
     In the odd gate of a pair Ollie's own lines (questions, commands) are the woman's voice and the model answer (🔊) the
     man's; in the even gate the other way round — so women and men are heard equally. Praise takes either voice of the pair
     at random. A line a voice has no clip for is spoken by the full set of the same kind (Bella or Liam), never by a computer
     voice. The Final Gate and the opening show use the first pair. */
  const PAIRS = [["f", "m"], ["f2", "m2"], ["f3", "m3"]];
  TC.voicePair = (gate) => { const g = +gate || TC.gate || 1; return PAIRS[g >= 1 && g <= 6 ? (g - 1) >> 1 : 0]; };
  TC.voiceOf = (role, gate) => { const g = +gate || TC.gate || 1, pr = TC.voicePair(g), odd = g % 2 === 1; return (role === "model") === odd ? pr[1] : pr[0]; };
  /* [the file of a clip in a voice, the voice that really speaks it (after the fall-back)] */
  const voiceClip = (key, a, v) => {
    const V = window.TC_VOICES || {}, M = window.TC_VOICE_M || {};
    if (v && V[v] && V[v][key]) return [V[v][key], v];
    if (/^m/.test(v || "") && M[key]) return [M[key], "m"];
    return [a.file, "f"];
  };
  TC.voiceUsed = (key, v) => { const a = clipOf(key); return a ? voiceClip(key, a, v)[1] : ""; }; // for the tests
  /* the voices are not equally loud (every clip has the same peak, but e.g. Liam's are about 1.7 dB quieter on average than
     Bella's): window.TC_VOICE_GAIN (made by tools/pack_voice.py from the measured loudness) evens them out */
  const voiceGain = (v) => { const G = window.TC_VOICE_GAIN || { f: 0.83, m: 1 }; return G[v] || 1; };
  TC.fileSrc = fileSrc; TC.voiceGain = voiceGain;   // for js/toys.js (the words the toys say)
  /* ----- every English line the TV says is a clip made with ElevenLabs (AI voices; the Wikimedia recordings of the first
     versions were taken out on 2026-12-04: everything now comes from the school's own account) -----
     A whole sentence is never glued together from single-word clips (that loses the weak forms and the linking:
     "It's a tiger" must have the weak /ə/): it has a clip of its own, or is played as the pieces between its commas. */
  /** a clip by key: the word clips (TC_EL_AUDIO) first, then the sentence clips (TC_AI_AUDIO, unless ⚙ turns sentences off) */
  const clipOf = (k) => (window.TC_EL_AUDIO || {})[k] || (TC.cfg.sentence !== "off" && (window.TC_AI_AUDIO || {})[k]) || null;
  TC.clipOf = clipOf;
  const clipKey = (k) => clipOf(k) ? k : clipOf(k.replace(/ /g, "-")) ? k.replace(/ /g, "-") : null;
  const normTok = (w) => String(w).toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' -]/g, "").replace(/^['-]+|['-]+$/g, "");
  /** split a line into playable pieces: [{t: text as written, clip: key in TC_AUDIO or null}] (longest phrase first: "ice cream") */
  TC.voiceTokens = function (text) {
    const words = String(text || "").replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)), out = [];
    for (let i = 0; i < words.length;) {
      let hit = null;
      for (let n = Math.min(12, words.length - i); n >= 1 && !hit; n--) { const k = clipKey(words.slice(i, i + n).map(normTok).join(" ")); if (k) hit = { t: words.slice(i, i + n).join(" "), clip: k, n }; }
      if (!hit) hit = { t: words[i], clip: null, n: 1 };
      out.push(hit); i += hit.n;
    }
    return out;
  };
  const isName = (t) => TC.kid && normTok(t) === normTok(TC.kid.name);
  const clipCache = {};
  let curClip = null; // the clip that is playing now (TC.stopModel can cut it short)
  function playClip(key, voice) {
    const a = clipOf(key); if (!a) return Promise.resolve(false);
    return new Promise((res) => {
      const [file, by] = voiceClip(key, a, voice), ck = by + ":" + key, au = clipCache[ck] || (clipCache[ck] = new Audio(fileSrc(file)));
      let fin = false; const done = (ok) => { if (!fin) { fin = true; if (curClip && curClip.au === au) curClip = null; res(ok); } };
      curClip = { au, done };
      try { au.currentTime = 0; } catch (e) {}
      au.volume = Math.min(1, TC.cfg.volume * voiceGain(by)); au.onended = () => done(true); au.onerror = () => done(false);
      const p = au.play(); if (p && p.catch) p.catch(() => done(false));
      setTimeout(() => done(false), 4000);
    });
  }
  TC.preloadClips = (words) => (words || []).forEach((w) => { const k = clipKey(normTok(w)); const a = k && clipOf(k); if (a && !clipCache["f:" + k]) { const au = new Audio(); au.preload = "auto"; au.src = fileSrc(a.file); clipCache["f:" + k] = au; } });
  /** The TV never glues separate word recordings into a sentence (that sounds unnatural: no weak forms, no linking).
      A line is cut at its punctuation; a piece is a human recording only when ONE recording covers the whole piece
      ("Yes!", "Tiger!", "Good morning!"). Anything longer is a sentence: see TC.speak. */
  TC.voicePieces = function (text) {
    const src = String(text || "").replace(/\[[^\]]*\]/g, " ");
    // a line with a clip of its own is said in ONE go, commas and all ("Can you close the door, please?", "No, not yet.",
    // 2026-12-08: the comma lines recorded whole sound like one sentence, not like two pieces with a gap)
    const all = TC.voiceTokens(src);
    if (all.length === 1 && all[0].clip) return [{ text: src.trim(), clip: all[0].clip }];
    return src.split(/[.!?…,;:]+/).map((x) => x.trim()).filter(Boolean)
      .map((seg) => { const t = TC.voiceTokens(seg); return { text: seg, clip: t.length === 1 && t[0].clip ? t[0].clip : null }; });
  };
  /** true when every piece of the line (apart from the child's name) is one human recording */
  TC.canSayHuman = (text) => { const p = TC.voicePieces(text); return p.length > 0 && p.every((x) => x.clip || isName(x.text)); };
  /** play the pieces of a line that have a recording; onPiece(piece) fires as each starts. Resolves true if anything was played. */
  /* Never two voices at once: a line that is still being said stops when the next one starts. (The teacher presses 🦉 念題目
     or taps a sentence and then ✓ straight away, or ⏭ skips a line Ollie has not finished: without this the old line and
     the new one were heard together.) The line that was cut gives its turn away: only the newest one ends the "quiet" time. */
  let sayRun = 0, sayOn = 0;
  const cutSay = () => { sayRun++; if (sayOn > 0 && curClip) { const c = curClip; try { c.au.pause(); } catch (e) {} c.done(false); } };
  const quietEnd = () => { if (sayOn === 0 && modelOn === 0) TC.quiet(false); }; // the "quiet" time ends with the LAST line that is being said
  TC.sayHuman = async function (text, onPiece, voice) {
    const pieces = TC.voicePieces(text).filter((x) => x.clip); let any = false;
    cutSay(); const my = sayRun; sayOn++;
    TC.quiet(true);
    try { for (const pc of pieces) { onPiece && onPiece(pc); any = (await playClip(pc.clip, voice)) || any; if (my !== sayRun) break; await sleep(140); if (my !== sayRun) break; } }
    finally { sayOn--; quietEnd(); onPiece && onPiece(null); }
    return any;
  };
  /* subtitle for what Ollie says (the words light up as they are spoken) */
  let capT = null;
  TC.caption = function (text, active = -1, toks = null, tag = "") { tag = ""; // 115.11.21: no voice-type labels (AI 語音／電腦語音) on screen
    let c = $("#cap"); if (!c) { c = h("div", { id: "cap" }); document.body.append(c); }
    clearTimeout(capT);
    if (!text) { c.classList.remove("show"); return; }
    c.innerHTML = `<img src="${TC.art ? TC.art("ollie") : ""}" alt="">` + (toks ? toks.map((t, i) => `<span class="${i === active ? "on" : ""}">${esc(t.t)}</span>`).join(" ") : `<span>${esc(text)}</span>`)
      + (tag ? `<i style="font:700 .42em/1 system-ui;font-style:normal;margin-left:.6em;padding:.25em .6em;border-radius:99px;background:rgba(255,255,255,.22);white-space:nowrap;vertical-align:middle">${esc(tag)}</i>` : false ? `<i style="font:700 .42em/1 system-ui;font-style:normal;margin-left:.6em;padding:.25em .6em;border-radius:99px;background:rgba(255,255,255,.22);white-space:nowrap;vertical-align:middle">電腦語音</i>` : "");
    c.classList.add("show");
    capT = setTimeout(() => c.classList.remove("show"), 2600 + text.length * 40);
  };
  let voices = [];
  function loadVoices() { voices = (window.speechSynthesis && speechSynthesis.getVoices()) || []; }
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  TC.voices = () => voices.filter((v) => /^en[-_]US/i.test(v.lang));
  /* Online voices (Edge "Natural", Chrome "Google US English") sound best but need the internet. Without a
     connection — or after one of them has failed — only voices installed on this computer are used. */
  let remoteDown = false;
  TC.pickVoice = function () {
    const local = remoteDown || navigator.onLine === false, ok = (v) => !local || v.localService !== false;
    const us = TC.voices().filter(ok);
    if (TC.cfg.voice) { const v = voices.find((x) => x.name === TC.cfg.voice); if (v && ok(v)) return v; }
    const pref = [/Aria.*Natural/i, /Jenny.*Natural/i, /Ana.*Natural/i, /Natural/i, /Google US English/i, /Samantha/i, /Zira/i];
    for (const p of pref) { const v = us.find((x) => p.test(x.name)); if (v) return v; }
    return us[0] || voices.find((v) => /^en/i.test(v.lang) && ok(v)) || null;
  };
  function ttsSpeak(text, opt = {}) {
    if (!window.speechSynthesis || !text) return Promise.resolve();
    return new Promise((res) => {
      try { speechSynthesis.cancel(); } catch (e) {}
      const u = new SpeechSynthesisUtterance(text);
      const v = TC.pickVoice(); if (v) u.voice = v;
      u.lang = "en-US"; u.rate = opt.rate || 0.9; u.pitch = opt.pitch || 1; u.volume = TC.cfg.volume;
      let done = false, started = false; const fin = () => { if (!done) { done = true; TC.quiet(false); TC.ollie && TC.ollie("idle"); res(); } };
      TC.quiet(true);
      u.onstart = () => { started = true; };
      u.onend = fin;
      u.onerror = (e) => { // an online voice with no connection: say it once more with a voice on this computer
        const err = e && e.error;
        if (!started && !opt.retry && v && v.localService === false && err !== "canceled" && err !== "interrupted") { remoteDown = true; done = true; ttsSpeak(text, Object.assign({}, opt, { retry: true })).then(res); } else fin();
      };
      setTimeout(fin, 1500 + text.length * 120);
      TC.ollie && TC.ollie("talk");
      speechSynthesis.speak(u);
    });
  }
  /** can this screen read a whole sentence aloud? (a US-English computer voice exists and the teacher has not switched it off) */
  TC.canSentence = () => TC.cfg.sentence !== "off" && !!window.speechSynthesis && !!TC.pickVoice();
  /**
   * Ollie says a line; the text always appears as a subtitle.
   *  - a line with a clip is played from its clip: the whole line in ONE clip, or its pieces in order. Every line of the
   *    game has one (ElevenLabs AI-voice clips; node tools/need_audio.js checks it before every push);
   *  - only a line WITHOUT a clip — none today; a sentence somebody adds later without making its clip — is read by this
   *    screen's computer voice. The test suites record every line the computer voice is asked to read and want none;
   *  - with ⚙ 整句怎麼唸 = 只唸單字, or no English computer voice on this screen, only the pieces that have a clip are
   *    heard (opt.human can name what to say then) and the teacher says the sentence.
   */
  TC.speak = async function (text, opt = {}) {
    if (!text || (TC.cutOff && !opt.ending)) return; // after a short visit's 0:00 only the scratch card and the stamp speak (TC.cutAll)
    TC.lastSpoken = { text, opt }; // 🦉 念題目 between two questions says this line again
    TC.stopModel(); // a 🔊 demonstration still being said stops when Ollie's next line starts (never two voices at once)
    const spoken = String(text).replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    if (!TC.canSayHuman(text) && TC.canSentence()) { TC.caption(text, "tts"); return ttsSpeak(spoken, opt); }
    const line = opt.human != null && !TC.canSayHuman(text) ? opt.human : text, toks = TC.voiceTokens(text);
    const tag = TC.voicePieces(line).some((x) => x.clip && clipOf(x.clip).ai) ? "AI 語音" : "";
    // opt.noCap (the listening game of the extra games, js/puzzles.js): the line is only HEARD — its words are on one of the
    // three cards the children choose from, and a subtitle would give the answer away
    if (!opt.noCap) TC.caption(text, -1, toks, tag); else TC.caption("");
    if (!TC.voicePieces(line).some((x) => x.clip)) { await sleep(Math.min(1600, 600 + text.length * 30)); return; }
    TC.ollie && TC.ollie("talk");
    await TC.sayHuman(line, (pc) => { if (!pc || opt.noCap) return; const i = toks.findIndex((t) => t.clip === pc.clip); TC.caption(text, i, toks, tag); }, opt.voice || TC.voiceOf("host"));
    TC.ollie && TC.ollie("idle");
  };
  /** after an answer: the whole model sentence, "Yes! It's a tiger." (one voice, in one go); on a screen without the sentence
      voice the human recordings "Yes! Tiger!" are heard instead and the sentence stays on screen for the teacher. */
  TC.sayAnswer = (ok, sentence, word) => { const W = String(word || ""), y = ok ? "Yes! " : ""; return TC.speak(y + (sentence || W), { human: y + W.charAt(0).toUpperCase() + W.slice(1) + "!" }); };
  /** Ollie's praise after a right answer: a random passport (5)-1..3 line — "Good job!", "Well done!", "Awesome!", "Excellent!", "That's right!", "You got it!" */
  let lastPraise = -1;
  TC.praise = function () {
    const L = (window.TC_CONTENT && TC_CONTENT.praise) || ["Good job!"]; let i; do { i = (Math.random() * L.length) | 0; } while (i === lastPraise && L.length > 1); lastPraise = i;
    return TC.speak(L[i], { voice: TC.voicePair()[Math.random() < 0.5 ? 0 : 1] }); // praise: the woman's or the man's voice of this gate's pair, at random
  };
  /** The host's own line (a question or a command). Spoken by the TV only in "電腦問" mode; in "老師問" mode the teacher says it. */
  TC.teacherLine = function (text) { return TC.cfg.ollieAsks ? TC.speak(text) : Promise.resolve(TC.caption(text)); };
  /** Count one finished activity as a turn with 1–3 stars (for games where the child acts instead of speaking). */
  TC.countTurn = function (stars = 3) { TC.stats.turns++; TC.stats.lines++; TC.stats.stars += stars; };
  /** Big "Give him a big hand!" banner (passport (5)-4): parents and friends clap. */
  TC.clapBanner = async function (ms = 3200) {
    if (TC.cutOff) return; // a short visit is over (TC.cutAll)
    const c = TC_CONTENT.clap, b = h("div", { class: "clap-banner" }, h("div", { class: "hands" }, "👏"), h("div", { class: "en" }, c.say), h("div", { class: "zh" }, c.zh + "　拍拍手！"));
    document.body.append(b); TC.sfx("fanfare"); TC.confetti(160);
    // (a wait that ends at once when a 30-second visit is cut off at 0:00 — TC.cutAll has taken the banner away)
    const nap = async (t) => { const end = performance.now() + t; while (!TC.cutOff && performance.now() < end) await sleep(Math.min(60, end - performance.now())); };
    await TC.speak(c.say); await nap(Math.max(0, ms - 1200)); b.classList.add("out"); await nap(400); b.remove();
  };
  /** number of points on the scratch card: the number word is a human recording */
  TC.sayPoints = (n) => { const w = { 10: "ten", 20: "twenty", 30: "thirty" }[n]; /* a scratch card is 10, 20 or 30 points */ return w ? TC.speak(`${w[0].toUpperCase() + w.slice(1)} points!`, { human: w, ending: true }) : Promise.resolve(); };
  /** Model the answer: first the answer word (or the whole phrase, "Good morning!") from its human recording,
      then — when the answer is a sentence — the whole sentence read in one go by the computer voice. */
  let modelRun = 0, modelOn = 0;
  /** stop Ollie's model line at once (the teacher pressed ✓ while he was still saying it) */
  TC.stopModel = function () { modelRun++; if (modelOn > 0 && curClip) { const c = curClip; try { c.au.pause(); } catch (e) {} c.done(false); } };
  TC.model = async function (sentence, word) {
    if (TC.cutOff) return "none"; // a short visit is over (TC.cutAll)
    const kl = $("#kLine"), spans = kl ? [...kl.querySelectorAll(".w")] : [];
    const light = (on, words) => spans.forEach((sp) => sp.classList.toggle("saying", !!on && (words || []).some((w) => sp.dataset.n === TC.norm(w)[0])));
    const whole = TC.voicePieces(sentence), one = whole.length === 1 && whole[0].clip ? whole[0].clip : null;
    const wordKey = word && clipKey(normTok(word)), humanWord = wordKey || null; // the answer word's own clip (ElevenLabs or Wikimedia)
    TC.stopModel(); cutSay(); // never two voices at once: a model line still being said (🔊 pressed twice) and a line Ollie is still saying (🦉 just before 🔊) stop
    const my = ++modelRun, clips = whole.map((x) => x.clip), mv = TC.voiceOf("model"); // the model answer: the other voice than Ollie's questions
    if (whole.length > 1 && clips.every(Boolean)) {
      // a line of several pieces, each with its own clip ("Sorry, | I am late."): just the sentence, piece by piece — no separate word first (the teacher, 2026-11-21)
      modelOn++;
      try {
        showSrc("ai", clips[0]); spans.forEach((sp) => sp.classList.add("saying")); TC.quiet(true);
        for (const c of clips) { await playClip(c, mv); if (my !== modelRun) break; await sleep(140); if (my !== modelRun) break; }
        if (modelOn <= 1) light(false); // (not when a newer model line has already lit the words again)
      } finally { modelOn--; quietEnd(); }
      return "ai";
    }
    if (one && one === humanWord) { // the line IS the word ("Yes!", "Bow!"): say it once
      modelOn++; try { showSrc(clipOf(one).ai ? "aiword" : "human", one); spans.forEach((sp) => sp.classList.add("saying")); TC.quiet(true); await playClip(one, mv); if (modelOn <= 1) light(false); } finally { modelOn--; quietEnd(); }
      return "ai";
    }
    if (one && clipOf(one).ai) {
      // a whole-sentence AI clip: just the sentence, in one go — no separate word first (the teacher, 2026-11-21)
      modelOn++;
      try {
        showSrc("ai", one); spans.forEach((sp) => sp.classList.add("saying")); TC.quiet(true); await playClip(one, mv); if (modelOn <= 1) light(false);
      } finally { modelOn--; quietEnd(); }
      return "ai";
    }
    const key = one || wordKey;
    const sentenceToo = !one && sentence && TC.canSentence(); // a separate sentence still to read → skip the lone word, read only the sentence (the teacher, 2026-11-21)
    if (key && !sentenceToo) { modelOn++; try { showSrc(clipOf(key).ai ? "aiword" : "human", key); light(true, key.split(/[ -]/)); TC.quiet(true); await playClip(key); if (modelOn <= 1) light(false); } finally { modelOn--; quietEnd(); } }
    if (sentenceToo) { showSrc("tts"); spans.forEach((sp) => sp.classList.add("saying")); await ttsSpeak(String(sentence).replace(/\[[^\]]*\]/g, " "), { rate: 0.85 }); light(false); return "tts"; }
    if (!key) { showSrc("none"); return "none"; }
    return "human";
  };
  function showSrc(kind, word) {
    const t = $("#srcTag"); if (!t) return;
    if (kind === "aiword") { const a = clipOf(word) || {}; t.className = "src-tag"; t.textContent = "AI 語音"; t.title = "AI voice"; return; }
    if (kind === "ai") { const a = clipOf(word) || {}; t.className = "src-tag"; t.textContent = "整句：AI 語音"; t.title = "AI voice, not a human recording"; return; }
    if (kind === "human") {
      const a = clipOf(String(word).toLowerCase());
      t.className = "src-tag human"; t.textContent = "真人發音"; t.title = a ? `${a.file} · ${a.speaker} · ${a.licence}` : "Human recordings";
    } else if (kind === "none") { t.className = "src-tag"; t.textContent = "請老師示範"; t.title = "No human recording for this line — the teacher models it"; }
    else { t.className = "src-tag"; t.textContent = "整句：電腦語音"; t.title = "The whole sentence is read by the computer voice of this screen (text-to-speech); single words are human recordings"; }
  }

  /* While the TV itself is talking, ignore what the recogniser hears (prevents the
     speakers' own model answer from counting as the child's answer). */
  let quietUntil = 0;
  /* 「發音要自然清晰」(the teacher, 2026-12-07): while a voice clip plays, the sound effects step back a little (the effects bus
     goes down to 60 %, and comes back when the line is over), so a ding or a pop never covers a word. */
  const duck = (on) => { if (!bus || !ac) return; try { const t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(on ? 0.6 : 1, t, on ? 0.03 : 0.2); } catch (e) {} };
  TC.quiet = (on) => { quietUntil = on ? Infinity : performance.now() + 900; duck(on); if (on && TC.Toys && TC.Toys.hush) TC.Toys.hush(); };   // Ollie speaks: a toy's word stops
  TC.isQuiet = () => performance.now() < quietUntil;

  /* ---------------- microphone: level meter only (nothing is recorded or stored) ---------------- */
  const Mic = (TC.Mic = { stream: null, analyser: null, level: 0, ok: false });
  Mic.init = async function () {
    if (Mic.ok || Mic.released) return Mic.ok;
    try {
      Mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const c = TC.ac(); const src = c.createMediaStreamSource(Mic.stream);
      Mic.analyser = c.createAnalyser(); Mic.analyser.fftSize = 1024; src.connect(Mic.analyser);
      const buf = new Float32Array(Mic.analyser.fftSize);
      (function loop() {
        Mic.analyser.getFloatTimeDomainData(buf);
        let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        const rms = Math.sqrt(s / buf.length);
        Mic.level = Math.max(Mic.level * 0.82, Math.min(1, rms * 7));
        const m = $("#micMeter"); if (m) m.style.width = (Mic.level * 100).toFixed(0) + "%";
        const wv = $("#wave");
        if (wv && wv.offsetParent) { // live voice waveform: shows the AI is listening
          const g = wv.getContext("2d"), W = wv.width, H = wv.height; g.clearRect(0, 0, W, H);
          const grad = g.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, "#2ee6b6"); grad.addColorStop(0.5, "#ffc83d"); grad.addColorStop(1, "#ff5fa2");
          g.strokeStyle = grad; g.lineWidth = 3; g.beginPath();
          for (let i = 0; i < W; i++) { const v = buf[Math.floor((i / W) * buf.length)] || 0; const y = H / 2 + Math.max(-1, Math.min(1, v * 6)) * (H / 2 - 4); i ? g.lineTo(i, y) : g.moveTo(i, y); }
          g.stroke();
        }
        requestAnimationFrame(loop);
      })();
      Mic.ok = true; return true;
    } catch (e) { console.warn("mic", e); Mic.ok = false; return false; }
  };
  Mic.release = function () {
    try { Mic.stream && Mic.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    Mic.stream = null; Mic.released = true;
  };

  /* ---------------- AI speech recognition ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const ASR = (TC.ASR = { supported: !!SR, state: SR ? "idle" : "unsupported", rec: null, want: false, handler: null });
  ASR.start = function (handler) {
    ASR.handler = handler;
    if (!SR || !TC.cfg.listen) { setAIPill(); return; }
    ASR.want = true;
    if (ASR.rec) return;
    const r = new SR();
    r.lang = "en-US"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 5;
    r.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i], alts = [];
        for (let j = 0; j < res.length; j++) alts.push(res[j].transcript);
        ASR.handler && ASR.handler(alts, res.isFinal);
      }
    };
    r.onerror = (e) => {
      if (e.error === "audio-capture" && Mic.stream) { // some Android panels cannot share the mic: give it to the recogniser
        Mic.release(); TC.toast("已把麥克風交給 AI 語音辨識", 3000);
      }
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { ASR.state = "denied"; ASR.want = false; }
      else if (e.error === "network") ASR.state = "network";
      setAIPill();
    };
    r.onstart = () => { ASR.state = "on"; setAIPill(); };
    r.onend = () => { ASR.rec = null; if (ASR.state === "on") ASR.state = "idle"; setAIPill(); if (ASR.want) setTimeout(() => ASR.want && ASR.start(ASR.handler), ASR.state === "network" ? 2000 : 150); };
    try { r.start(); ASR.rec = r; } catch (e) { ASR.rec = null; }
  };
  ASR.stop = function () { ASR.want = false; ASR.handler = null; if (ASR.rec) try { ASR.rec.abort(); } catch (e) {} ASR.rec = null; };
  function setAIPill() {
    const p = $("#aiPill"); if (!p) return;
    p.style.display = TC.cfg.listen ? "" : "none"; // no microphone in use: no AI status at all
    const map = {
      on: ["on", "AI 正在聽 Listening"], idle: ["", "AI 待命"], unsupported: ["off", "老師判定模式（此瀏覽器無語音辨識）"],
      denied: ["off", "麥克風未授權 · 老師判定"], network: ["off", "AI 需網路 · 老師判定"]
    };
    const st = !TC.cfg.listen ? ["off", "AI 關閉 · 老師判定"] : map[ASR.state] || map.idle;
    p.className = "ai-pill " + st[0]; p.innerHTML = `<i></i>${st[1]}`;
  }
  TC.setAIPill = setAIPill;

  /* ---------------- answer matching (kid-friendly, lenient) ---------------- */
  const NUM = { 0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve", 20: "twenty" };
  const SOUND = { two: ["to", "too"], four: ["for", "fore"], eight: ["ate"], one: ["won"], red: ["read"], blue: ["blew"], bear: ["bare"],
    pink: ["ping"], plane: ["plain", "playing"], taxi: ["texas", "taxis"], bike: ["bite", "back"], bus: ["boss", "buzz"], cheese: ["chee", "cheers", "jeez"],
    hi: ["high"], fly: ["flies"], tiger: ["tigger"], zebra: ["zibra", "zeebra"], cake: ["kate"], cookie: ["cooky", "cookies"], sit: ["set"], clap: ["clip", "club"],
    friend: ["friends", "french"], swim: ["swimming"], climb: ["climbing", "time"], jump: ["jumping", "john"], run: ["running", "ron"], ride: ["right", "riding", "write"],
    // common near-misses for young Taiwanese learners (kept apart from other words in the same game)
    monkey: ["money", "monkeys"], rabbit: ["rabid", "robert"], turtle: ["total"], elephant: ["element"], duck: ["dock", "doc"],
    lion: ["line", "lying"], horse: ["house", "hose"], train: ["drain"], boat: ["both", "vote"], truck: ["track", "chuck"], egg: ["eggs", "ig"],
    green: ["grin"], purple: ["people"], white: ["wide", "why"], black: ["block"], stand: ["stan", "standing"], dance: ["dense", "dancing"],
    pizza: ["pisa"], lemon: ["lemons", "lemmon"], apple: ["apples", "app"], father: ["farther"], tennis: ["tenis"] };
  SOUND.tiger.push("taiga", "tigers");
  TC.norm = function (text) {
    let t = " " + String(text).toLowerCase() + " ";
    t = t.replace(/\b1st\b/g, "first").replace(/\b2nd\b/g, "second").replace(/\b3rd\b/g, "third");
    t = t.replace(/\b(\d+)\b/g, (m, d) => NUM[d] || m);
    t = t.replace(/[’`]/g, "'").replace(/\bit's\b/g, "it is").replace(/\bi'm\b/g, "i am").replace(/\blet's\b/g, "let us");
    t = t.replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim();
    return t ? t.split(" ") : [];
  };
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function stem(w) { return w.replace(/'s$/, "").replace(/(ies)$/, "y").replace(/(es|s)$/, "").replace(/ing$/, ""); }
  TC.wordMatch = function (tok, target) {
    if (tok === target) return true;
    if (stem(tok) === stem(target) && stem(target).length >= 3) return true;
    if ((SOUND[target] || []).includes(tok)) return true;
    const L = target.length;
    if (L >= 5 && lev(tok, target) <= 1) return true;
    if (L >= 8 && Math.abs(tok.length - L) <= 1 && lev(tok, target) <= 2) return true;
    return false;
  };
  /** which candidate did the child say? exact/stem matches win over fuzzy ones */
  TC.pickHeard = function (text, list) {
    const toks = TC.norm(text || "");
    const exact = list.find((c) => toks.some((t) => t === c || stem(t) === stem(c)));
    return exact || list.find((c) => toks.some((t) => TC.wordMatch(t, c))) || null;
  };
  /** keys = [["bus"], ["fast","quick"]]  -> every group needs one alternative heard */
  TC.matchKeys = function (tokens, keys) {
    if (!keys || !keys.length) return tokens.length > 0;
    const joined = " " + tokens.join(" ") + " ";
    return keys.every((group) => group.some((alt) => {
      const parts = TC.norm(alt);
      if (parts.length > 1) return joined.includes(" " + parts.join(" ") + " ") || parts.every((p) => tokens.some((t) => TC.wordMatch(t, p)));
      return tokens.some((t) => TC.wordMatch(t, parts[0]));
    }));
  };
  TC.coverage = function (tokens, sentence) {
    const want = TC.norm(sentence); if (!want.length) return 0;
    let hit = 0; want.forEach((w) => { if (tokens.some((t) => TC.wordMatch(t, w))) hit++; });
    return hit / want.length;
  };

  /* ---------------- talk bar: one turn of teacher ↔ kid dialogue ---------------- */
  let turn = null, revealKey = () => {};
  TC.ask = function (spec) {
    // spec: {teacher, tzh, say, zh, keys, word, distractors:[{w, keys}], onWrong(w), onHeard(tokens)}
    if (TC.cutOff) return Promise.resolve({ ok: false, cancelled: true, cut: true }); // a short visit is over: no new question (TC.cutAll)
    if (turn) turn.finish({ ok: false, cancelled: true });
    return new Promise((resolve) => {
      const talk = $("#talk");
      $("#tLine").innerHTML = esc(spec.teacher || "") + (spec.tzh ? `<span class="t-zh">${esc(spec.tzh)}</span>` : "");
      $("#kLine").style.fontSize = ""; // a long 高年級 sentence may have been made smaller last time
      const keyWords = new Set((spec.keys || []).flat().flatMap((k) => TC.norm(k)));
      const sayWords = String(spec.say || "").split(/\s+/).filter(Boolean);
      // 高年級 gets ONE blank (the teacher: one word to pick): the answer word (spec.word), else the first key word that is in
      // the sentence — never two ("Thank you for listening" hid both thank and listening, and the button read "Thank listening")
      let hideAt = -1;
      if (spec.hideKey && (spec.hideAlways || (TC.kid && TC.kid.level === 3))) {
        const cands = [spec.word].concat((spec.keys || [])[0] || []).filter(Boolean).flatMap((k) => TC.norm(k));
        for (const c of cands) { hideAt = sayWords.findIndex((w) => TC.wordMatch(TC.norm(w)[0] || "", c)); if (hideAt >= 0) break; }
      }
      $("#kLine").innerHTML = sayWords.map((w, i) => {
        const n = TC.norm(w)[0] || ""; const isKey = [...keyWords].some((k) => TC.wordMatch(n, k));
        const hide = i === hideAt; // hide only the mystery word
        return `<span class="w${isKey ? " key" : ""}${hide ? " blank" : ""}" data-n="${esc(n)}" data-t="${esc(w)}">${hide ? "?" + w.replace(/[a-z]/gi, "").slice(-1) : esc(w)}</span>`;
      }).join(" ") + (spec.zh ? `<span class="t-zh">${esc(spec.zh)}</span>` : "");
      const kw = String(spec.word || ((spec.keys || [])[0] || [])[0] || "").trim();
      // 低年級 (1–2 年級): no booklet sentence in the question bar. Two very easy steps:
      //   1. big and small letters — the first letter of an easy word is shown in one case, the child taps its partner
      //      in the other case ("H" → h, or "h" → H);  2. Ollie says the word and does its action, the child copies it.
      let lowLine = "";
      // spec.low (2026-12-08): the easy word of this question, chosen in js/content.js so that no letter comes twice in a gate
      // and no easy word twice in the game; without it the word is worked out from the answer word, as before
      const lw = String(spec.low || kw).trim();
      // spec.letter (2026-12-13, the extra games of js/puzzles.js): ONLY the letter — big ↔ small, no word, no picture and no
      // action afterwards. It is a letter this gate has not asked (so "no letter twice in a gate" still holds).
      const letterOnly = /^[a-z]$/i.test(String(spec.letter || ""));
      if (TC.kid && TC.kid.level === 1 && !spec.noAbc && (letterOnly || (lw && /^[a-z]/i.test(lw)))) {
        const ans = lw, low = letterOnly ? { w: String(spec.letter) } : TC.lowAction ? TC.lowAction(lw) : { w: lw }, word = low.w; // easy word + its own action
        const L = word[0].toUpperCase(), l = L.toLowerCase();
        // true: "H" is shown, the child finds "h". A lone "l" looks like "I", so L and I are always shown as capitals
        const bigShown = L === "L" || L === "I" || Math.random() < 0.5;
        const show = bigShown ? L : l, want = bigShown ? l : L;
        // letters whose two cases look alike (C c, O o, S s…) are fine: the child still has to tell them from the other two
        const pool = "ABCDEFGHIJKLMNOPRSTUVWY".split("").filter((c) => c !== L && !((L === "L" || L === "I") && (c === "L" || c === "I")) && !(!bigShown && (c === "L" || c === "I")));
        const opts = [L]; while (opts.length < 3) opts.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
        for (let i = opts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [opts[i], opts[j]] = [opts[j], opts[i]]; }
        lowLine = bigShown ? "Find the small letter!" : "Find the big letter!";
        $("#tLine").innerHTML = esc(lowLine) + `<span class="t-zh">${bigShown ? "找出小寫字母" : "找出大寫字母"}</span>`;
        // the question (picture, the letter, what to find) on one line, the three answers on the next (the teacher,
        // 2026-12-04: 「不要在同一行 題目答案分兩行」)
        $("#kLine").innerHTML = `<span class="abc-q">${low.props ? `<span class="abc-pic" aria-hidden="true">${TC.propHTML ? TC.propHTML(low.props[0]) : low.props[0]}</span>` : ""}<span class="abc-big">${esc(show)}</span>`
          + `<span class="abc-do zh">的${bigShown ? "小寫" : "大寫"}是哪一個？</span></span>`
          + `<span class="abc-opts"><span class="pick-tip zh" aria-hidden="true">👆</span>${opts.map((c) => `<button type="button" class="abc-btn" data-c="${c}"${c === L ? ' data-ok="1"' : ""} aria-label="${bigShown ? "小寫" : "大寫"} ${c}">${bigShown ? c.toLowerCase() : c}</button>`).join("")}</span>`;
        $("#kLine").dataset.want = want;
        $("#kLine").querySelectorAll(".abc-btn").forEach((b) => b.addEventListener("click", () => {
          TC.ac();
          if (b.dataset.c === L) { if (b.classList.contains("ok")) return; b.classList.add("ok"); TC.sfx("coin"); const mine = turn;
            setTimeout(() => { if (turn !== mine) return; (TC.actionBuddy && !letterOnly ? TC.actionBuddy(ans) : Promise.resolve()).then(() => { if (turn === mine) TC.teacherOK(); }); }, 450); }
          else { b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad"); TC.sfx("wrong"); }
        }));
      }
      // 高年級 (5–6 年級): the answer sentence has one blank. To keep it easy in front of guests, two words are offered:
      //   the child taps the right one, the blank fills in, and the CHILD reads the sentence out. Ollie does not read it
      //   first (the teacher's rule, 2026-11-21): he models a line only when the teacher presses 🔊 聽示範.
      const blanks = lowLine ? [] : [...$("#kLine").querySelectorAll(".w.blank")];
      if (blanks.length && TC.kid && TC.kid.level === 3 && spec.pick !== false) {
        const bare = (t) => String(t).replace(/[^A-Za-z' ]/g, "").trim();
        const right = blanks.map((b) => bare(b.dataset.t)).join(" "), cap = /^[A-Z]/.test(right);
        const pool = TC.wrongWords(right, keyWords, spec.say);
        let wrong = pool.length ? pool[(Math.random() * pool.length) | 0] : (right.toLowerCase() === "book" ? "door" : "book");
        if (cap) wrong = wrong.charAt(0).toUpperCase() + wrong.slice(1);
        const opts = Math.random() < 0.5 ? [right, wrong] : [wrong, right];
        const row = h("span", { class: "pick-opts", role: "group", "aria-label": "選出空格裡的字" }, h("span", { class: "pick-tip zh", "aria-hidden": "true" }, "👆"),
          ...opts.map((o) => h("button", { type: "button", class: "pick-btn", "data-ok": o === right ? "1" : "0" }, o)));
        $("#kLine").append(row); // the answers get a line of their own, below the sentence and its Chinese (the teacher, 2026-12-04: 題目答案分兩行)
        // with the answers on their own line, a long sentence gets a little smaller (never below 80 %) so it stays on one line
        // and the bar does not grow over the scene
        const kl = $("#kLine"), ws = [...kl.querySelectorAll(".w")], rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        if (ws.length > 1) { let f = parseFloat(getComputedStyle(kl).fontSize) / rem; const min = f * 0.8;
          const oneLine = () => ws[ws.length - 1].offsetTop - ws[0].offsetTop < ws[0].offsetHeight * 0.5;
          while (!oneLine() && f > min + 0.01) { f = Math.max(min, f * 0.95); kl.style.fontSize = f.toFixed(2) + "rem"; } }
        row.querySelectorAll(".pick-btn").forEach((b) => b.addEventListener("click", () => {
          TC.ac();
          if (b.dataset.ok === "1") { if (b.classList.contains("ok")) return; b.classList.add("ok"); row.classList.add("done"); TC.sfx("coin"); revealKey(); }
          else { b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad"); TC.sfx("wrong"); }
        }));
      }
      $("#heard").innerHTML = "&nbsp;"; // 115.11.20: the one-line hint for child / host was removed (管理者要求)
      $("#okBtn").classList.remove("glow"); { const hb = $("#hearBtn"); if (hb) hb.classList.remove("glow"); }
      revealKey = () => $("#kLine").querySelectorAll(".w.blank").forEach((w) => { w.classList.remove("blank"); w.textContent = w.dataset.t; });
      talk.classList.add("show");
      let asked = null;
      // Ollie's own line of this question (🦉 念題目 and a tap on the Teacher line say it again)
      const qLine = lowLine || (spec.teacher && !spec.silentTeacher ? spec.teacher.replace(/___/g, "") : "");
      if (lowLine) asked = TC.speak(lowLine); // 低年級: Ollie only says the letter task, not the booklet question
      else if (TC.cfg.ollieAsks && spec.teacher && !spec.silentTeacher) asked = TC.speak(spec.teacher.replace(/___/g, ""));
      // The child says the line FIRST (the teacher's rule, 2026-11-21). Ollie only asks the question; he never reads the
      // answer by himself. He models it when — and only when — the teacher presses 🔊 聽示範 (or H).
      void asked;
      const wrongSeen = new Set();
      let finished = false, hintT = null, best = 0;
      const t0 = Date.now();
      TC.lastAsk = spec; // 🔊 聽示範 between two questions says this line once more
      // what this visit has asked so far — the extra games (js/puzzles.js) begin with the lines the children have just met
      if (TC.pace && !spec.extra) TC.pace.said.push({ say: spec.say || "", low: lowLine && !letterOnly && TC.lowAction ? TC.lowAction(lw).w : "" });
      const finish = async (r) => {
        if (finished) return; finished = true; turn = null;
        if (TC._abClose) TC._abClose(); // ⏭ 跳過 while Ollie shows the action: the action screen closes with the turn
        TC.stopModel(); // never two voices at once: Ollie's model line stops when the teacher presses ✓
        clearTimeout(hintT); ASR.stop();
        r.ms = Date.now() - t0;
        if (r.ok) {
          r.stars = r.by === "ai" ? (best >= 0.8 ? 3 : 2) : 2;
          if (r.by === "ai") { const b = h("div", { class: "ai-badge" }, "🤖 AI 聽懂了！", h("q", {}, r.heard)); document.body.append(b); setTimeout(() => b.remove(), 1900); }
          revealKey();
          $("#kLine").querySelectorAll(".w").forEach((w) => w.classList.add("hit"));
          TC.sfx("ding");
          if (TC.fx) TC.fx.star($("#talk").classList.contains("show") ? $("#kLine") : null); // a star flies up to the dots at the top (js/fx.js)
          TC.stats.lines++; TC.stats.stars += r.stars; TC.stats.turns++; TC.lastSay = spec.say;
          TC.log({ type: "line", say: spec.say, heard: r.heard || "", by: r.by });
        }
        resolve(r);
      };
      turn = { finish, spec, line: qLine };
      ASR.start((alts, isFinal) => {
        if (finished || TC.isQuiet()) return;
        const tokensList = alts.map((a) => TC.norm(a));
        const shown = alts[0];
        $("#heard").innerHTML = `🤖 AI 聽到：<b>${esc(shown)}</b>`;
        // karaoke highlight
        const all = tokensList.flat();
        $("#kLine").querySelectorAll(".w").forEach((w) => { if (all.some((t) => TC.wordMatch(t, w.dataset.n))) w.classList.add("hit"); });
        spec.onHeard && spec.onHeard(all);
        for (let i = 0; i < tokensList.length; i++) {
          const toks = tokensList[i];
          best = Math.max(best, TC.coverage(toks, spec.say || ""));
          if (TC.matchKeys(toks, spec.keys)) return finish({ ok: true, by: "ai", heard: alts[i] });
        }
        if (isFinal && spec.distractors) {
          for (const d of spec.distractors) {
            if (!wrongSeen.has(d.w) && tokensList.some((toks) => TC.matchKeys(toks, d.keys || [[d.w]]))) {
              wrongSeen.add(d.w); spec.onWrong && spec.onWrong(d.w);
              if (wrongSeen.size >= 2) revealKey();
              break;
            }
          }
        }
      });
      hintT = setTimeout(() => { if (!finished) { $("#okBtn").classList.add("glow"); const hb = $("#hearBtn"); if (hb) hb.classList.add("glow"); } }, (TC.cfg.hintAfter || 9) * 1000 * (spec.hideKey ? 1.4 : 1));
    });
  };
  /** 高年級: the words that may be offered as the WRONG word of a blank — the gate's key words, but never the right word, a word
      of the row's keys, or a word that would ALSO make a right sentence there ("fits" in js/content.js, 2026-12-12: "Okay." is
      as right as "Sure." for "Can you close the door, please?") */
  TC.wrongWords = function (right, keyWords, say) {
    const fits = TC.fitsFor(say), r = String(right || "").toLowerCase(), keys = keyWords || new Set();
    return TC.gateWords().filter((w) => w && w.toLowerCase() !== r && !keys.has(w.toLowerCase()) && fits.indexOf(w.toLowerCase()) < 0);
  };
  /** the "fits" of the row whose sentence this is: the gate on screen first, then every gate (the practice book shows no gate) */
  TC.fitsFor = function (say, gate) {
    const C = window.TC_CONTENT || {}, n = (t) => String(t || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim(), want = n(say);
    if (!want) return [];
    const rows = (g) => { const G = (C.gates || {})[g] || {}; return [].concat(G.scenes || [], G.qa || [], G.finale ? [G.finale] : [], G.actions || [], G.wake ? [G.wake] : [], G.lines || [], G.pages || [], (C.boxes || {})[g] || []); };
    for (const g of [gate != null ? gate : TC.gate].concat(Object.keys(C.gates || {}))) {
      const row = rows(g).find((x) => n(x.say || x.text) === want);
      if (row) return (row.fits || []).map((w) => String(w).toLowerCase());
    }
    return [];
  };
  /** the key words of the gate on screen (the wrong choice for a 高年級 blank comes from here) */
  TC.gateWords = function () {
    const C = window.TC_CONTENT || {}, G = (C.gates || {})[TC.gate] || {};
    const out = [].concat(G.scenes || [], G.qa || [], G.finale ? [G.finale] : [], G.actions || [], G.words || [], G.lines || [], G.pages || [], (C.sentences || {})[TC.gate] || [], (C.boxes || {})[TC.gate] || []).map((x) => x.blank || x.w).filter(Boolean); // "blank": js/content.js
    return [...new Set(out)];
  };
  TC.teacherOK = () => {
    if (turn) return turn.finish({ ok: true, by: "teacher", heard: "" });
    if (TC.pending) { const p = TC.pending; TC.pending = null; p(); }
  };
  /** wait for a tap/swipe (or teacher Enter, or timeout) between turns */
  TC.waitAction = (ms = 6000) => TC.cutOff ? Promise.resolve() : new Promise((res) => { let t; const done = () => { clearTimeout(t); if (TC.pending === done) TC.pending = null; res(); }; TC.pending = done; t = setTimeout(done, ms); });
  /* A step the CHILD does after Ollie (say it after him, do the action…): with a clock it lasts `ms` as before; in 每人 3 題 (no
   * clock — the teacher, 2026-12-18: 「其他關卡也都要改，不要有秒數時間的限制，直到按做得好才會到下一關，這樣小朋友才不會來不及做」)
   * the question bar goes and 做得好 ✓ stands just above 🔊 / ⏭ of #tdock until the teacher presses it (Enter and ⏭ end it too). */
  TC.holdDone = async (ms) => {
    if (!TC.deckOn() || TC.cutOff) return TC.waitAction(ms);
    TC.hideTalk();
    const b = document.createElement("button"); b.type = "button"; b.className = "hold-done zh"; b.textContent = "做得好 ✓"; b.setAttribute("data-toys-clear", "");
    b.onclick = () => { TC.ac(); TC.sfx("pop"); if (TC.pending) { const p = TC.pending; TC.pending = null; p(); } };
    document.body.append(b);
    try { await TC.waitAction(24 * 3600 * 1000); } finally { b.remove(); }
  };
  TC.skipTurn = () => turn && turn.finish({ ok: false, skipped: true });
  /* 🔊 聽示範 works on EVERY screen of a gate (the teacher, 2026-12-07: 「不要只有跳過按鈕，每一個畫面都要有示範按鈕，
     避免學生答不出來的時候可以按下示範鈕過關」). What it does depends on what the child is asked to do there:
       - a step without the question bar (word tiles, gift boxes, gate 4's picture cards, the scratch card, Ollie's action…)
         registers its own demonstration with TC.setDemo(fn): the tiles go into place, a box opens, the right card is fed…;
       - 低年級 letter question: the right letter is pressed for the child (Ollie then says the word and does the action);
       - 高年級 word choice: the right word lights up, the blank fills in and Ollie reads the whole sentence;
       - any other question: Ollie reads the whole sentence (as before);
       - between two questions (an animation is running): the line that was just asked is said once more. */
  TC.demoStep = null;
  // (after a short visit's 0:00 only the scratch card registers its demonstration: it passes force — TC.cutAll)
  TC.setDemo = (fn, force) => { if (TC.cutOff && !force) return () => {}; const prev = TC.demoStep; TC.demoStep = fn; return () => { if (TC.demoStep === fn) TC.demoStep = prev; }; };
  TC.lastAsk = null;
  TC.replayLast = () => {
    const sp = TC.lastAsk; if (!sp || !sp.say || TC.isQuiet()) return; // never two voices at once
    let line = sp.say, word = sp.word || ((sp.keys || [])[0] || [])[0] || "";
    if (TC.kid && TC.kid.level === 1 && !sp.noAbc && (sp.low || word) && TC.lowAction) { word = TC.lowAction(sp.low || word).w; line = word.charAt(0).toUpperCase() + word.slice(1) + "!"; } // 低年級 heard the easy word, not the booklet sentence
    TC.caption(line); TC.model(line, word);
  };
  TC.hearModel = () => {
    if (TC.demoStep) { TC.demoStep(); return; }
    if (!turn) { TC.replayLast(); return; }
    const kl = $("#kLine"), abc = kl.querySelector('.abc-btn[data-ok="1"]');
    if (abc) { if (!abc.classList.contains("ok")) abc.click(); return; }
    const pick = kl.querySelector('.pick-btn[data-ok="1"]');
    if (pick && !pick.classList.contains("ok")) { pick.classList.add("ok"); pick.parentNode.classList.add("done"); TC.sfx("coin"); }
    revealKey(); TC.model(turn.spec.modelSay || turn.spec.say, turn.spec.word); // modelSay: the line Ollie has a clip for (the word puzzle's other right order has none)
  };
  /* 🦉 念題目 (the teacher, 2026-12-07: 「老師可按英語句子代替自己發音，要多一個按鈕讓老師按以自動念句子」): one more teacher button.
     Ollie says HIS line again — the question of the moment (低年級: the letter task), or, between two questions, the last
     line he said. It never gives the answer away: that stays with 🔊 聽示範. A tap on an English sentence does the same job:
       - the Teacher line of the question bar, or Ollie's subtitle bubble: his line once more;
       - the child's sentence in the bar, once it is shown in full (中年級, or 高年級 after the word is picked): Ollie reads it
         (the same as 🔊); while the 高年級 blank is still open a tap does nothing — the word is the child's to find;
       - any element marked data-say="…" (the big sentences of the scenes, the rows of the 📋 list): that sentence.
     Only lines that have a clip are said: never the computer voice. */
  TC.lastSpoken = null;
  TC.sayAgain = () => {
    if (TC.isQuiet()) return false; // he is talking right now: never two voices at once
    if (turn && turn.line) { TC.speak(turn.line); return true; }
    const L = TC.lastSpoken; if (!L || !L.text) return false;
    TC.speak(L.text, L.opt); return true;
  };
  TC.sayLine = (text, who) => {
    const t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t || TC.isQuiet() || !TC.canSayHuman(t)) return false;
    TC.speak(t, who ? { voice: TC.voiceOf(who) } : {}); return true;
  };
  /** can a tap on this sentence be answered with a clip? (the 📋 list marks only such lines) */
  TC.canSayLine = (text) => { const t = String(text || "").replace(/\s+/g, " ").trim(); return !!t && TC.canSayHuman(t) && TC.voicePieces(t).every((x) => x.clip); };
  /** the child's sentence of the open question, read by Ollie (a tap on it; the blank must already be filled) */
  TC.modelLine = () => { if (!turn || TC.isQuiet()) return false; revealKey(); TC.model(turn.spec.modelSay || turn.spec.say, turn.spec.word); return true; };
  document.addEventListener("click", (e) => {
    const t = e.target; if (!t || !t.closest) return;
    const flash = (el) => { el.classList.remove("said"); void el.offsetWidth; el.classList.add("said"); setTimeout(() => el.classList.remove("said"), 700); };
    const d = t.closest("[data-say]");
    if (d) { if (d.querySelector(".blank")) return; TC.ac(); if (TC.sayLine(d.dataset.say, d.dataset.who)) flash(d); return; }
    if (t.closest("button, a, input, select, label")) return; // a real control (word and letter buttons, links): not ours
    const tl = t.closest("#tLine");
    if (tl) { TC.ac(); if (TC.sayAgain()) flash(tl); return; }
    const kl = t.closest("#kLine");
    if (kl) { if (kl.querySelector(".w.blank, .abc-opts")) return; TC.ac(); if (TC.modelLine()) flash(kl); return; }
    const cp = t.closest("#cap.show");
    if (cp) { TC.ac(); if (TC.sayAgain()) flash(cp); }
  });
  /** ⏭ 跳過 on a screen without the question bar: the step that is waiting goes on (the same as Enter there) */
  TC.skipAny = () => {
    const hadTurn = !!turn, p = TC.pending;
    TC.skipTurn();
    if (!hadTurn && p && TC.pending === p) { TC.pending = null; p(); }
  };
  TC.hideTalk = () => $("#talk").classList.remove("show");
  /* A short visit's 0:00 (2026-12-16, the teacher: 「無論如何30秒就出現刮刮卡」; station.js calls it — also for ⏩ 現在收尾): whatever
     the gate is doing stops at once — the open question, Ollie's voice, the pictures and banners over the scene — and until
     the visit is over the engine does nothing more for the gate's own code (TC.cutOff: a question, a line, a model answer, a
     wait, a clap banner end at once, a demonstration is not taken), so the scratch card and the stamp have the screen and the
     voice to themselves.  The gate's code sees api.aborted and ends as it does for Esc. */
  TC.cutOff = false;
  TC.stopVoices = () => { cutSay(); TC.stopModel(); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} TC.caption(""); };
  TC.cutAll = () => {
    TC.cutOff = true;
    TC.skipTurn();
    TC.stopVoices(); TC.quiet(false);
    try { TC.ASR.stop(); } catch (e) {}
    if (TC._abClose) TC._abClose();
    TC.hideTalk();
    document.querySelectorAll(".overlay,.pz,.xr,.actbtn,.lineup,.chorus,.clap-banner,.float-txt,.ai-badge").forEach((o) => o.remove());
    TC.demoStep = null;
    if (TC.pending) { const p = TC.pending; TC.pending = null; p(); }
  };
  TC.stats = { lines: 0, stars: 0, turns: 0 };

  /* ---------------- little visual helpers ---------------- */
  TC.floatText = function (text, xPct = 50, yPct = 45, color = "#ffc83d") {
    const d = h("div", { class: "float-txt", style: `left:${xPct}%;top:${yPct}%;color:${color}` }, text);
    document.body.append(d); setTimeout(() => d.remove(), 1500);
  };
  TC.toast = function (text, ms = 2500) {
    const d = h("div", { class: "toast" }, text); document.body.append(d); setTimeout(() => d.remove(), ms);
  };
  const confCanvas = h("canvas", { id: "confetti" });
  let parts = [], confRun = false;
  TC.confetti = function (n = 160, colors) {
    if (!confCanvas.isConnected) document.body.append(confCanvas);
    const W = (confCanvas.width = innerWidth), H = (confCanvas.height = innerHeight);
    const cols = colors || ["#ffc83d", "#ff5fa2", "#2ee6b6", "#4cc9ff", "#9b6bff", "#ffffff"];
    for (let i = 0; i < n; i++) parts.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.45, vx: (Math.random() - 0.5) * 26, vy: -Math.random() * 26 - 8, r: 6 + Math.random() * 9, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, life: 1, s: (Math.random() * 6) | 0 /* 0–2 paper strip · 3 dot · 4 star · 5 heart */ });
    if (confRun) return; confRun = true;
    const ctx = confCanvas.getContext("2d");
    (function loop() {
      ctx.clearRect(0, 0, W, H);
      parts.forEach((p) => { p.vy += 0.7; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; p.life -= 0.006;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
        if (p.s < 3) ctx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.66);
        else { const R = p.r * 0.8; ctx.beginPath();
          if (p.s === 3) ctx.arc(0, 0, R * 0.7, 0, 7);
          else if (p.s === 4) for (let k = 0; k < 10; k++) { const q = (k * Math.PI) / 5 - Math.PI / 2, d = k % 2 ? R * 0.45 : R; ctx[k ? "lineTo" : "moveTo"](Math.cos(q) * d, Math.sin(q) * d); }
          else { ctx.moveTo(0, R * 0.8); ctx.bezierCurveTo(-R * 1.5, -R * 0.2, -R * 0.7, -R * 1.2, 0, -R * 0.35); ctx.bezierCurveTo(R * 0.7, -R * 1.2, R * 1.5, -R * 0.2, 0, R * 0.8); }
          ctx.fill(); }
        ctx.restore(); });
      parts = parts.filter((p) => p.y < H + 40 && p.life > 0);
      if (parts.length) requestAnimationFrame(loop); else { confRun = false; ctx.clearRect(0, 0, W, H); }
    })();
  };

  /* ---------------- Ollie-Bot (robot owl guide from the passport) ---------------- */
  TC.ollieSVG = function (cls = "") {
    if (TC.art) return `<div class="ollie3d ${cls}"><img src="${TC.art("ollie")}" alt="Ollie-Bot" draggable="false"></div>`;
    return `<svg class="ollie ${cls}" viewBox="0 0 200 230" xmlns="http://www.w3.org/2000/svg" aria-label="Ollie-Bot">
<g class="body">
 <line x1="100" y1="38" x2="100" y2="14" stroke="#c9d6ff" stroke-width="5" stroke-linecap="round"/>
 <path class="antenna-star" style="transform-origin:100px 12px" d="M100 0l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffc83d"/>
 <path class="wingL" d="M38 110 Q8 140 26 186 Q44 160 52 132z" fill="#6f7fd8"/>
 <path class="wingR" d="M162 110 Q192 140 174 186 Q156 160 148 132z" fill="#6f7fd8"/>
 <rect x="34" y="36" width="132" height="170" rx="62" fill="#8fa2ff"/>
 <path d="M44 52 L60 30 L76 50z M156 52 L140 30 L124 50z" fill="#8fa2ff"/>
 <circle cx="72" cy="88" r="27" fill="#fff"/><circle cx="128" cy="88" r="27" fill="#fff"/>
 <circle cx="72" cy="88" r="13" fill="#0a1633"/><circle cx="128" cy="88" r="13" fill="#0a1633"/>
 <circle cx="77" cy="83" r="5" fill="#fff"/><circle cx="133" cy="83" r="5" fill="#fff"/>
 <path class="beak" style="transform-origin:100px 108px" d="M90 106 L110 106 L100 122z" fill="#ffc83d"/>
 <rect x="62" y="132" width="76" height="52" rx="12" fill="#0a1633" stroke="#c9d6ff" stroke-width="4"/>
 <text x="100" y="167" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="26" fill="#2ee6b6">ABC</text>
 <rect x="70" y="204" width="18" height="14" rx="5" fill="#ffc83d"/><rect x="112" y="204" width="18" height="14" rx="5" fill="#ffc83d"/>
</g></svg>`;
  };
  TC.ollie = function (state) {
    document.querySelectorAll("svg.ollie,.ollie3d").forEach((o) => { o.classList.remove("talk", "cheer"); if (state === "talk" || state === "cheer") o.classList.add(state); });
    if (TC.O3) TC.O3.state(state); // the 3D Ollie moves his beak while he speaks
  };

  /* ---------------- keys (passport scanning was removed: the teacher presses START) ---------------- */
  document.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) return;
    if (/^(Shift|Control|Alt|Meta|CapsLock)/.test(e.code || "")) return;
    TC.onKey && TC.onKey(e, false);
  }, true);

  /* ---------------- event log + optional Google Sheet sync ---------------- */
  TC.gate = 0; TC.kid = null;
  TC.log = function (ev) {
    const row = Object.assign({ t: new Date().toISOString(), gate: TC.gate, kid: TC.kid ? TC.kid.id : "", name: TC.kid ? TC.kid.name : "", grade: TC.kid ? TC.kid.grade : "" }, ev);
    try {
      const log = safeJSON(localStorage.getItem("tc_log")) || []; log.push(row);
      localStorage.setItem("tc_log", JSON.stringify(log.slice(-5000)));
      if (TC.cfg.syncUrl) { const q = safeJSON(localStorage.getItem("tc_queue")) || []; q.push(row); localStorage.setItem("tc_queue", JSON.stringify(q)); flush(); }
    } catch (e) {}
  };
  let flushing = false;
  async function flush() {
    if (flushing || !TC.cfg.syncUrl) return; flushing = true;
    try {
      const q = safeJSON(localStorage.getItem("tc_queue")) || [];
      if (q.length) {
        await fetch(TC.cfg.syncUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ events: q }) });
        const now = safeJSON(localStorage.getItem("tc_queue")) || [];
        localStorage.setItem("tc_queue", JSON.stringify(now.slice(q.length)));
      }
    } catch (e) { /* offline: keep queue, retry later */ }
    flushing = false;
  }
  setInterval(flush, 15000);
  /** read the live state from the Google Sheet (null if sync is off or slow) */
  TC.fetchState = async function (ms = 2500) {
    if (!TC.cfg.syncUrl) return null;
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try { const u = TC.cfg.syncUrl + (TC.cfg.syncUrl.includes("?") ? "&" : "?") + "action=state&t=" + Date.now(); const r = await fetch(u, { signal: ctl.signal }); return await r.json(); }
    catch (e) { return null; } finally { clearTimeout(t); }
  };
  TC.flush = flush;
  TC.exportCSV = function () {
    const log = safeJSON(localStorage.getItem("tc_log")) || [];
    const cols = ["t", "gate", "kid", "name", "grade", "type", "say", "heard", "by", "stars", "letter"];
    const csv = "﻿" + [cols.join(",")].concat(log.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))).join("\n");
    const a = h("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `tces-gate${TC.gate}-log.csv` });
    document.body.append(a); a.click(); a.remove();
  };

  /* ---------------- settings panel ---------------- */
  TC.openSettings = function () {
    if (document.querySelector(".settings")) return; // already open
    const vs = TC.voices();
    const card = h("div", { class: "card" });
    const wrap = h("div", { class: "settings" }, card);
    card.innerHTML = `<h2>⚙ 設定 Settings <small>（只存在這台電腦 · stored on this device）</small></h2>
      <label><span>關卡 Gate</span><select id="sGate">${Object.keys(TC_CONTENT.gates).map(Number).map((g) => `<option value="${g}" ${g === TC.gate ? "selected" : ""}>Gate ${g} · ${TC_CONTENT.gates[g].title}</option>`).join("")}</select></label>
      <label><span>麥克風／AI 語音辨識</span><select id="sAsr"><option value="0">關（建議：現場不收音，孩子說完老師按 ✓）</option><option value="1">開（需要麥克風和網路，Chrome / Edge）</option></select></label>
      <label><span>每關時間 Time</span><select id="sTime"><option value="30">30 秒：只玩最精彩的畫面，倒數到 0 就出刮刮卡</option><option value="60">1 分鐘（一樣倒數到 0 就出刮刮卡）</option><option value="360">6 分鐘：題數跟著時間走，問完接複習小遊戲，時間快到自動收尾</option><option value="300">5 分鐘</option><option value="330">5 分 30 秒</option><option value="390">6 分 30 秒</option><option value="420">7 分鐘</option><option value="480">8 分鐘</option><option value="600">10 分鐘</option><option value="0">不計時：每關固定題數，問完就收尾</option></select></label>
      <label><span>回合數</span><select id="sRounds"><option value="0">照每關時間</option><option value="3">每人 3 題（建議）：不計時，三題一張刮刮卡，題目輪流發、不重複</option></select></label>
      <label hidden><span>誰來問問題</span><select id="sOllie"><option value="1">電腦問：歐力用語音唸出問題</option></select></label>
      <label><span>整句怎麼唸</span><select id="sVMode"><option value="auto">整句一次唸完：播放 AI 語音檔（建議）</option><option value="off">只唸單字，整句由老師親口示範</option></select></label>

      <label><span>備用電腦語音（缺音檔時才用）</span><select id="sVoice"><option value="">自動（每一句都有 AI 語音檔，平常用不到）</option>${vs.map((v) => `<option ${v.name === TC.cfg.voice ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select></label>
      <label><span>音量 Volume</span><input id="sVol" type="range" min="0.2" max="1" step="0.05" value="${TC.cfg.volume}"></label>
      <label><span>幾秒後提示（秒）</span><input id="sHint" type="text" value="${TC.cfg.hintAfter}" style="max-width:6rem"></label>
      <label><span>同步網址（可空白）</span><input id="sSync" type="text" placeholder="https://…/exec" value="${esc(TC.cfg.syncUrl)}"></label>
      <p><small>快捷鍵：Enter/空白鍵＝START／老師判定通過 ✓ · R＝念題目 · H＝聽示範 · N＝跳過 · Esc＝回到開始畫面</small></p>
      <div class="row"><button id="sTest">🎤 測試麥克風</button><button id="sCsv">⬇ 匯出紀錄 CSV</button><button id="sClose">取消</button><button class="save" id="sSave">儲存 Save</button></div>`;
    document.body.append(wrap);
    $("#sAsr").value = TC.cfg.listen ? "1" : "0"; $("#sRounds").value = String(TC.cfg.rounds || 0);
    { const st = $("#sTime"), v = String(Math.max(0, +TC.cfg.gateTime || 0)); if (![...st.options].some((o) => o.value === v)) st.append(h("option", { value: v }, v < 60 ? `${v} 秒` : `${(v / 60) | 0} 分 ${v % 60} 秒`)); st.value = v; } $("#sOllie").value = TC.cfg.ollieAsks ? "1" : "0"; $("#sVMode").value = TC.cfg.sentence === "off" ? "off" : "auto";
    $("#sClose").onclick = () => wrap.remove();
    $("#sCsv").onclick = () => TC.exportCSV();
    $("#sTest").onclick = async () => { const ok = await Mic.init(); TC.toast(ok ? "🎤 麥克風 OK，請說話看下方音量條" : "❌ 麥克風無法開啟"); };
    $("#sSave").onclick = () => {
      Object.assign(TC.cfg, { listen: $("#sAsr").value === "1", voice: $("#sVoice").value, volume: +$("#sVol").value, hintAfter: Math.max(3, +$("#sHint").value || 9), rounds: +$("#sRounds").value || 0, gateTime: Math.max(0, +$("#sTime").value || 0), ollieAsks: true, sentence: $("#sVMode").value, syncUrl: $("#sSync").value.trim() });
      TC.saveCfg(); setAIPill(); TC.onCfg && TC.onCfg();
      const g = +$("#sGate").value; wrap.remove();
      if (!window.TC_CLASSROOM && TC_CONTENT.gates[TC.gate] && g !== TC.gate) location.href = "station.html?gate=" + g + "#gate-" + g;
    };
  };
})();
