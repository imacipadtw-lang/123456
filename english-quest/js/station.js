/* Station flow: the teacher presses START → welcome → play → scratch card (10/20/30 points) → stamp → back to START.
   (No secret letter: the FRIEND code was removed on 2026-12-04 — on the big screen everybody sees the answer.)
   No passport (children come empty-handed) and no names: one child plays at a time, the teacher hands out a points sticker. */
(function () {
  "use strict";
  const { h, $, sleep } = TC;
  const qs = new URLSearchParams(location.search);
  const hashGate = (location.hash.match(/gate-?(\d)/) || [])[1]; // e.g. station.html#gate-3 (hosts that drop ?query)
  // classroom edition (one self-contained file per classroom, tools/build_classroom.py): the file itself says which gate it is
  const ROOM = window.TC_CLASSROOM || null;
  if (ROOM) document.body.classList.add("room");
  let gate = (ROOM && +ROOM.gate) || +qs.get("gate") || +hashGate || +(() => { try { return localStorage.getItem("tc_gate"); } catch (e) { return 0; } })() || 1;
  if (!TC_CONTENT.gates[gate]) gate = 1;
  try { localStorage.setItem("tc_gate", gate); } catch (e) {}
  TC.gate = gate;
  const G = TC_CONTENT.gates[gate];
  const game = TC.games[G.key];
  document.documentElement.style.setProperty("--gate", G.color);
  document.title = `Gate ${gate} · ${G.title}`;

  /* HUD + attract screen */
  $("#gNum").textContent = gate;
  { const a = $("#gRoom"); if (a) a.textContent = G.room ? `（${G.room}）` : ""; } // the teacher, 2026-12-16: the classroom under the gate number
  $("#gTitle").textContent = G.title;
  $("#gSub").innerHTML = `<span class="zh">${G.zh}</span> · ${G.city}`;
  $("#scanTitle").textContent = G.title;
  $("#scanSub").innerHTML = `Gate ${gate} · ${G.city} ✈ ${G.zh}`;
  $("#scanGenre").textContent = G.genre;
  { const pr = $("#passportRef"); if (pr) pr.remove(); } // 115.11.20: children do not bring passports — no passport clues on screen
  $("#scanOllie").innerHTML = TC.ollieSVG();
  // floating 3D items from this gate's content drift behind the attract screen
  // each game lists its own drifting pictures (game.startArt); these generic ones are the fallback
  const ENGINE_ART = { rescue: ["star", "trophy", "medal"], talk: ["mic", "star", "trophy"], tpr: ["star", "medal", "rainbow"], monster: ["star", "gift", "mystegg"], chant: ["mic", "star", "medal"], story: ["star", "gift", "trophy"] };
  const GATE_ART = { [gate]: ((game && game.startArt) || ENGINE_ART[G.key] || []).filter((n) => TC.ART && TC.ART[n]) };
  const floaty = h("div", { class: "floaty" });
  (GATE_ART[gate] || []).concat(GATE_ART[gate] || []).forEach((n, i) => { const im = TC.artImg(n === "mystegg" ? "mystegg" : n); const left = (i * 37) % 92, top = 8 + ((i * 53) % 78);
    if ((left < 31 && top > 10 && top < 90) || (left > 8 && left < 84 && top > 24 && top < 66) || (left > 30 && left < 62 && top < 30) || (left > 20 && left < 72 && top > 80)) return; im.style.cssText = `left:${left}%;top:${top}%;--d:${6 + (i % 5)}s;animation-delay:${-i}s;width:${10 + (i % 3) * 3}vh;height:${10 + (i % 3) * 3}vh`; floaty.append(im); });
  $("#scan").prepend(floaty);
  floaty.querySelectorAll("img").forEach((im, i) => im.style.setProperty("--z", String(0.4 + ((i * 7) % 10) / 6)));
  // "4D" parallax: the start screen leans with the pointer (and drifts slowly on its own when nobody touches it)
  const scanEl = $("#scan"); let lastMove = 0;
  scanEl.addEventListener("pointermove", (e) => { lastMove = Date.now(); scanEl.style.setProperty("--mx", ((e.clientX / innerWidth) * 2 - 1).toFixed(3)); scanEl.style.setProperty("--my", ((e.clientY / innerHeight) * 2 - 1).toFixed(3)); });
  setInterval(() => { if (Date.now() - lastMove < 4000 || scanEl.classList.contains("hidden")) return; const t = Date.now() / 3000; scanEl.style.setProperty("--mx", (Math.sin(t) * 0.6).toFixed(3)); scanEl.style.setProperty("--my", (Math.cos(t * 0.8) * 0.4).toFixed(3)); }, 400);
  // the big cute 土城 badge of this gate (a different design at every gate) on the scan screen, and a small one in the HUD
  $("#scan").append(TC.badgeEl(gate, "scan-badge bob"));
  if (TC.O3 && TC.O3.supported()) { const o3 = h("div", { class: "scan-o3" }); $("#scan").append(o3); TC.O3.mount(o3, { action: "wave", spin: "auto", every: 6.5, zoom: 1.1 }); }
  const hudEmb = document.querySelector(".gate-badge .emb"); if (hudEmb) hudEmb.remove();
  // a big 3D 土城 emblem stays in the top-left corner the whole time (clear on video)
  document.body.append(TC.badgeEl(gate, "big-emb"));
  // 115.11.20: tap the 土城 badge → home page (while a child is playing, ask first so a stray touch does not end the game)
  function goHome() {
    if (!running) { if (!ROOM) location.href = "index.html"; return; } // classroom edition: there is no home page, the START screen is home
    if (document.querySelector(".home-ask")) return;
    const ask = h("div", { class: "settings home-ask" }, h("div", { class: "card", style: "text-align:center" },
      h("h2", { class: "zh" }, ROOM ? "回到開始畫面？" : "回到首頁？"), h("p", { class: "zh" }, "這位孩子的遊戲會結束。"),
      h("div", { class: "row", style: "justify-content:center;gap:1.6rem" },
        h("button", { class: "save", onclick: () => ask.remove() }, "▶ 繼續玩 Keep playing"), // the safe choice is the bright one
        h("button", { class: "save", style: "background:#2b3f7a", onclick: () => { if (ROOM) location.reload(); else location.href = "index.html"; } }, ROOM ? "⏮ 回開始畫面 Restart" : "🏠 回首頁 Home"))));
    document.body.append(ask);
  }
  // every place that goes back home says so: a "回首頁 HOME" tag sits on the badge (the teacher's wish, 2026-11-21).
  // Classroom edition: the START screen is home, so the badge on the START screen itself is not a link.
  document.querySelectorAll(ROOM ? ".big-emb" : ".big-emb, #scan .scan-badge").forEach((el) => { el.classList.add("home-link"); el.setAttribute("role", "button"); el.setAttribute("aria-label", "回首頁 HOME"); el.title = "回首頁 HOME";
    el.append(h("span", { class: "home-tag zh", "aria-hidden": "true" }, "🏠 回首頁 HOME")); el.addEventListener("click", (e) => { e.stopPropagation(); TC.ac(); TC.sfx("pop"); goHome(); }); });
  TC.setAIPill();

  let running = false, resultOpen = null, startAfter = 0;
  // a short visit (TC.pace.short, 30 s): cutNow() = its 0:00 now (⏩ 現在收尾 in the clock menu) · lastMain = the gate's part of the
  // visit, which may still be ending its own code after the cut · clockStop = the countdown is over (the clock shows 0:00)
  let cutNow = null, lastMain = null, clockStop = false;
  const api = {
    G, gate, stage: $("#stage"), aborted: false,
    get kid() { return TC.kid; },
    get level() { return TC.kid ? TC.kid.level : 2; },
    ask: (spec) => TC.ask(spec),
    /* ⭐ N at the top: the questions that are done (without the clock "N/total"). ONE star and a number, never a row of
       dots: a row of eight or more pushed the school name and the clock out of the header (found 2026-12-08). */
    progress(i, n) {
      const p = $("#pips"); p.innerHTML = ""; p.classList.remove("open"); p.removeAttribute("title");
      if (i < 0 || !(n > 0)) return;
      const timed = TC.pace.on, done = timed ? i : Math.min(i, n);
      p.append(h("div", { class: "pip pip-star" + (done ? " on" : "") }), h("b", { class: "pip-n" }, String(done)));
      if (!timed) p.append(h("small", { class: "pip-of" }, "/" + n));
      if (n > i) p.classList.add("open"); // a question is open: its star lands here and the number goes up by one (js/fx.js)
      p.title = timed ? `答對 ${done} 題` : `答對 ${done} 題，共 ${n} 題`;
    }
  };
  TC.api = api;
  game.mount && game.mount(api);

  // level for the next player (低年級 / 中年級 / 高年級), remembered on this screen
  // 115.11.20: only "電腦問" — Ollie always reads the questions (the 老師問 choice was removed)
  TC.cfg.ollieAsks = true;
  let nextLevel = TC.cfg.level;
  // 115.11.21: the level is chosen on the home page only (?lv= in the gate's address); here it is just shown
  function showLevel() {
    const L = TC.LEVELS[nextLevel], box = $("#lvlPick");
    if (!ROOM) { box.innerHTML = `題目：<b>${L.zh}</b>（${L.tip}）<small>要換年級，按畫面上方的 低年級／中年級／高年級</small>`; if (typeof paintLvSwitch === "function") paintLvSwitch(); return; }
    // classroom edition: no home page, so the three levels are chosen right here on the START screen
    box.classList.add("lvl-room"); box.innerHTML = "";
    box.append(h("span", { class: "lr-t" }, "選年級："), ...[1, 2, 3].map((n) => h("button", { type: "button", class: "lr-b" + (n === nextLevel ? " on" : ""), "aria-pressed": String(n === nextLevel),
      onclick: (e) => { e.stopPropagation(); TC.ac(); TC.sfx("pop"); setLevel(n); } }, h("b", {}, TC.LEVELS[n].zh), h("i", {}, TC.LEVELS[n].tip))));
  }
  showLevel();
  let players = 0;
  function newPlayer() { players++; return { id: "p" + Date.now().toString(36), name: "", level: nextLevel, grade: [0, 2, 4, 6][nextLevel], color: ["#ffc83d", "#2ee6b6", "#4cc9ff", "#ff5fa2", "#9b6bff", "#ff9a2e"][players % 6] }; }

  function setKidChip(kid) {
    // (the 低／中／高年級 switch next to it shows the level)
    $("#kAv").textContent = "★"; $("#kAv").style.background = kid.color;
    $("#kName").textContent = "PLAYER";
    paintLvSwitch();
  }
  /* 低／中／高年級: three buttons at the top of every gate screen (the teacher, 2026-11-21) — they can be changed at any time,
     even while a child is playing: the next question already uses the new level. */
  function setLevel(n) {
    nextLevel = n; TC.cfg.level = n; TC.saveCfg();
    if (TC.kid) { TC.kid.level = n; TC.kid.grade = [0, 2, 4, 6][n]; }
    paintLvSwitch(); showLevel(); TC.toast("已換成 " + TC.LEVELS[n].zh + "（下一題開始）", 1800);
  }
  function paintLvSwitch() {
    const cur = TC.kid ? TC.kid.level : nextLevel;
    document.querySelectorAll("#lvSwitch button").forEach((b) => { const on = +b.dataset.l === cur; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  }
  { const box = $("#lvlBtns"); box.innerHTML = ""; box.id = "lvSwitch"; box.classList.add("lv-switch"); box.setAttribute("role", "group"); box.setAttribute("aria-label", "年級");
    [1, 2, 3].forEach((n) => box.append(h("button", { type: "button", "data-l": n, class: "zh", title: TC.LEVELS[n].tip, onclick: (e) => { e.stopPropagation(); TC.ac(); TC.sfx("pop"); setLevel(n); } }, TC.LEVELS[n].zh)));
    setTimeout(paintLvSwitch, 0); }

  async function start() {
    if (running || Date.now() < startAfter) return;
    TC.ac(); running = true; TC.sfx("whoosh");
    $("#startBtn").classList.add("pressed");
    if (TC.cfg.listen) await TC.Mic.init(); // the microphone is only opened when the teacher switched listening on
    $("#scan").classList.add("hidden"); $("#startBtn").classList.remove("pressed");
    document.body.classList.add("playing");
    await playKid(newPlayer());
    if (lastMain) await Promise.race([lastMain.catch(() => {}), sleep(1500)]); // a gate cut off at 0:00 has ended its own code by now
    lastMain = null; cutNow = null; TC.cutOff = false; clockStop = false;
    TC.pace.end(); closeClockMenu();
    api.aborted = false; running = false; TC.kid = null; TC.demoStep = null; TC.lastAsk = null;
    paintClock(); // (after running = false: until then the clock would show the time the visit took, "⏱ 0:34", until its next tick)
    $("#kidChip").classList.add("hidden"); $("#pips").innerHTML = "";
    $("#scan").classList.remove("hidden"); document.body.classList.remove("playing");
    game.idle && game.idle(api);
  }

  /* ⏱ the clock of this visit (the teacher, 2026-12-16: 每關 30 秒; from 2026-12-08 to 12-15 每一關 6 分鐘, the day before 6 分 30 秒).
     With the clock on it counts DOWN and the bar behind the numbers empties.  A 30-second visit: mint → amber in the last 10
     seconds → red and pulsing in the last 5 → 0:00, and the scratch card comes; a tap opens a menu with ⏩ 現在收尾 only.  A long
     clock (⚙, e.g. 6 分鐘): mint → amber in the last 90 seconds → red in the last 30 (the scratch card and the stamp) → "+0:12"
     when the time is over; its menu: 現在收尾 (straight to the scratch card) · one minute more · one minute less.  Without the
     clock (⚙ 不計時, quick mode) it shows the time played, as before. */
  let kidStart = 0;
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, "0")}`; };
  const timeZh = (s) => (s < 60 ? `${s} 秒` : s % 60 ? `${(s / 60) | 0} 分 ${s % 60} 秒` : `${s / 60} 分鐘`);
  function paintClock() {
    const c = $("#clock"); if (!c) return;
    const t = c.querySelector(".cl-t"), f = c.querySelector(".cl-fill"), P = TC.pace;
    // three questions per visit (2026-12-18: 「把時間限制去除」): no time on the clock at all — it says what a visit is
    if (TC.cfg.rounds && !P.on) { if (t.textContent !== "⭐ 每人 3 題") t.textContent = "⭐ 每人 3 題"; c.className = "ai-pill clock"; f.style.width = "0%"; return; }
    if (!running || !kidStart) { t.textContent = "⏱ 0:00"; c.className = "ai-pill clock"; f.style.width = "0%"; return; }
    if (!P.on) { const s = (Date.now() - kidStart) / 1000; t.textContent = "⏱ " + mmss(s); c.className = "ai-pill clock up" + (P.wrap ? " wrap" : ""); f.style.width = "0%"; return; }
    const left = P.left();
    if (P.short) {
      // a short visit (30 s): mint → amber in the last SWARN seconds → red and pulsing in the last SRED → 0:00 (never "+0:01":
      // at 0:00 the scratch card comes)
      const l = clockStop ? 0 : Math.max(0, left), A = TC.PACE;
      t.textContent = "⏱ " + mmss(Math.ceil(l));
      f.style.width = Math.max(0, Math.min(100, (l / P.total) * 100)).toFixed(1) + "%";
      c.className = "ai-pill clock down short" + (l <= A.SRED ? " late" + (l > 0 ? " final" : "") : l <= A.SWARN ? " warn" : "");
      return;
    }
    t.textContent = left >= 0 ? "⏱ " + mmss(Math.ceil(left)) : "⏱ +" + mmss(-left);
    f.style.width = Math.max(0, Math.min(100, (left / P.total) * 100)).toFixed(1) + "%";
    c.className = "ai-pill clock down" + (left < 0 ? " over" : left <= TC.PACE.RED ? " late" : left <= 90 ? " warn" : "") + (P.wrap ? " wrap" : "");
  }
  setInterval(paintClock, 250); // (a short visit counts whole seconds: a quarter of a second late at most)
  function closeClockMenu() { document.querySelectorAll(".clock-menu").forEach((m) => m.remove()); }
  function clockMenu() {
    if (document.querySelector(".clock-menu")) { closeClockMenu(); return; }
    if (!running) return;
    const P = TC.pace, info = h("div", { class: "cm-info zh" });
    const paint = () => { info.textContent = (P.on ? `已用 ${mmss(P.elapsed())} · 還剩 ${P.left() >= 0 ? mmss(P.left()) : "0:00（超過 " + mmss(-P.left()) + "）"}` : `已玩 ${mmss((Date.now() - kidStart) / 1000)}（不計時）`) + (P.wrap ? " · 收尾中" : ""); };
    const btn = (txt, sub, cls, fn) => h("button", { type: "button", class: "cm-b " + cls, onclick: (e) => { e.stopPropagation(); TC.ac(); TC.sfx("pop"); fn(); paint(); paintClock(); } }, h("b", {}, txt), h("i", { class: "zh" }, sub));
    // a short visit (30 s): only ⏩ — the scratch card comes now (no ＋／－1 分鐘: the card comes at 0:00 whatever happens)
    const short = P.on && P.short;
    const menu = h("div", { class: "clock-menu", role: "dialog", "aria-label": "時間", "data-toys-clear": "" }, info,
      btn("⏩ 現在收尾", short ? "現在就出刮刮卡、蓋章" : "不再出題，直接刮刮卡、蓋章", "wrap", () => {
        closeClockMenu();
        if (short && cutNow) { cutNow(); TC.toast("⏩ 收尾：刮刮卡來了", 1800); return; }
        P.wrapUp(); TC.skipAny(); TC.toast("⏩ 收尾：接著是刮刮卡和蓋章", 2200);
      }),
      ...(P.on && !short ? [btn("＋1 分鐘", "多玩一分鐘", "plus", () => P.add(60)), btn("－1 分鐘", "少玩一分鐘", "minus", () => P.add(-60))] : []));
    document.body.append(menu); paint();
    const iv = setInterval(() => { if (!menu.isConnected) { clearInterval(iv); return; } paint(); }, 500);
    setTimeout(() => { const off = (e) => { if (!menu.isConnected) { document.removeEventListener("pointerdown", off, true); return; } if (menu.contains(e.target) || (e.target.closest && e.target.closest("#clock"))) return; closeClockMenu(); document.removeEventListener("pointerdown", off, true); }; document.addEventListener("pointerdown", off, true); }, 0);
  }
  { const c = $("#clock"); if (c) { c.innerHTML = ""; c.append(h("span", { class: "cl-fill" }), h("b", { class: "cl-t" }, "⏱ 0:00")); c.setAttribute("role", "button"); c.setAttribute("tabindex", "0"); c.title = "這一關的時間（點一下：現在收尾／加一分鐘／減一分鐘）"; c.addEventListener("click", (e) => { e.stopPropagation(); TC.ac(); clockMenu(); }); } }
  // the START button says how long this gate takes: 開始遊戲 ⏱ 6:00 (⚙ changes it)
  function showTime() {
    const sub = document.querySelector("#startBtn .tx i"); if (!sub) return;
    let t = sub.querySelector(".st-time"); if (!t) { t = h("span", { class: "st-time" }); sub.append(" ", t); }
    const s = TC.gateSeconds();
    t.textContent = s ? "⏱ " + mmss(s) : TC.cfg.rounds ? "⭐ 每人 3 題" : "⏱ 不計時";
    const short = s > 0 && s <= TC.PACE.SHORT;
    $("#startBtn").title = short ? `這一關 ${timeZh(s)}：只玩這一關最精彩的畫面；倒數到 0，不管做到哪裡都出刮刮卡（⚙ 設定可以改）`
      : s ? `這一關 ${timeZh(s)}：題數跟著時間走；題目問完還有時間，會接著玩這一關的複習小遊戲（聽一聽、拼句子、做動作、找字母），時間快到才收尾（⚙ 設定可以改）` : TC.cfg.rounds ? "每人 3 題（不計時）：三題一張刮刮卡，下一位的題目不一樣（⚙ 設定可以改）" : "不計時：固定題數，問完就收尾（⚙ 設定可以改）";
    const c = $("#clock"); if (c) c.title = short ? "這一關的時間（倒數到 0 就出刮刮卡；點一下：現在收尾）" : "這一關的時間（點一下：現在收尾／加一分鐘／減一分鐘）";
  }
  showTime(); TC.onCfg = showTime;
  /* a short visit whose gate is done before 0:00: the last seconds count down big in the middle (the teacher, 2026-12-16:
     「30秒倒數的版面」「無論如何30秒就出現刮刮卡」) — the number hops, a tick every second, stars in the last three; nothing on it
     can be tapped.  Enter, ⏭ 跳過 and 🔊 聽示範 bring the scratch card at once (go) — not in its first 1.2 seconds: a second
     press of the ✓ that ended the gate must not skip the countdown by mistake (START ignores taps as long after the stamp). */
  function finalCountdown(over, go) {
    return new Promise((resolve) => {
      const P = TC.pace, n = h("b", { class: "fc-n" }),
        el = h("div", { class: "final-count", "aria-hidden": "true" }, h("div", { class: "fc-ring" }, n), h("div", { class: "fc-t zh" }, "刮刮卡要來囉！"));
      document.body.append(el); TC.ollie("cheer");
      const t0 = performance.now();
      const skip = () => { if (performance.now() - t0 < 1200) { if (!TC.pending) TC.pending = skip; return; } go(); };
      TC.pending = skip; const undoDemo = TC.setDemo(skip);
      let shown = -1;
      const iv = setInterval(() => {
        if (over()) { clearInterval(iv); undoDemo(); if (TC.pending === skip) TC.pending = null; el.remove(); TC.ollie("idle"); resolve(); return; }
        const sec = Math.max(1, Math.ceil(P.left()));
        if (sec !== shown) { shown = sec; n.textContent = String(sec); n.classList.remove("hop"); void n.offsetWidth; n.classList.add("hop"); TC.sfx("tick"); if (sec <= 3) TC.confetti(36); }
      }, 100);
    });
  }
  async function playKid(kid) {
    TC.kid = kid; api.aborted = false; TC.cutOff = false; clockStop = false; kidStart = Date.now();
    TC.pace.begin(TC.gateSeconds()); paintClock();
    const P = TC.pace, short = P.short, c = (k) => P.cost(k);
    TC.stats = { lines: 0, stars: 0, turns: 0 }; TC.lastSay = ""; TC.demoStep = null; TC.lastAsk = null;
    setKidChip(kid);
    /* The gate's own code gets its own view of api (gapi): its api.aborted is true after Esc AND after a short visit's 0:00.
       At 0:00 (or ⏩ 現在收尾) the short visit is CUT (the teacher, 2026-12-16: 「無論如何30秒就出現刮刮卡」): TC.cutAll stops the
       question, the voice and the pictures over the scene, the gate's code ends as it does for Esc — and this flow goes on to
       the scratch card.  A long clock (6 分鐘) is never cut: its ending follows the clock as before. */
    let cut = false, cutDone = null, extra = 0;
    const cutP = new Promise((r) => { cutDone = r; });
    const gapi = Object.create(api, { aborted: { get: () => api.aborted || cut } });
    const doCut = () => { if (cut || api.aborted) return; cut = true; P.wrap = true; closeClockMenu(); TC.cutAll(); cutDone(); };
    cutNow = short ? doCut : null;
    const watch = short ? setInterval(() => { if (P.left() <= 0) doCut(); }, 100) : 0;
    const main = (async () => {
      const ov = h("div", { class: "overlay welcome" },
        h("div", { class: "bpass" },
          h("div", { class: "av", style: `background:radial-gradient(circle at 35% 30%,#fff,${kid.color} 55%)` }, "★"),
          h("div", {}, h("div", { class: "k" }, "BOARDING PASS · TUCHENG ENGLISH DAY"), h("div", { class: "nm" }, "Welcome!"),
            h("div", { class: "rt" }, `TPE ✈ ${G.city.toUpperCase()} · GATE ${gate}`), h("div", { class: "zh", style: "font-size:2rem;color:#5a6aa8" }, TC.LEVELS[kid.level].zh + " · " + G.zh)),
          TC.badgeEl(gate, "bp-badge bob")));
      document.body.append(ov); TC.sfx("fanfare"); TC.confetti(80);
      // with sync on: show how many gates this traveller has already stamped
      TC.fetchState().then((st) => {
        const k = st && st.kids && (st.kids[kid.id] || st.kids[String(+kid.id)]);
        if (!k || !ov.isConnected) return;
        const n = (k.gates || []).filter((g) => g !== gate).length;
        ov.querySelector(".bpass > div:nth-child(2)").append(h("div", { style: "font-size:2.2rem;font-weight:700;color:#e8a21a;margin-top:.4rem" }, `★ ${n} / 6 stamps · 已收集 ${n} 個印章`));
      });
      await TC.speak("Welcome!");
      await sleep(short ? 250 : 600); ov.remove();
      if (gapi.aborted) return null;
      TC.log({ type: "start" });
      // 👋 Ollie's opening line, booklet (1)-5 "Hi, everyone!" (standard mode).  It is NOT a question any more (the teacher,
      // 2026-12-08: 「題目不能重複」 — the same "Hi, everyone! → Hi, Ollie!" was asked at the start of all six gates): Ollie says
      // it, the children may wave or answer as they like, and the gate starts.  Nothing to press, no ✓.
      // (A short visit goes straight to the gate: its 30 seconds are for the gate's own best part.)
      if (!TC.cfg.rounds && !short) {
        const O = TC_CONTENT.opener;
        api.progress(-1, 0);
        await TC.speak(O.say);
        await sleep(350);
        TC.lastSay = ""; TC.lastAsk = null; // (🦉 念題目 pressed right now says "Hi, everyone!" once more: it is Ollie's own line)
        if (gapi.aborted) return null;
      }
      // three questions per visit (the principal, 2026-12-18 — TC.deal in js/core.js): this group's three cards of the gate's deck
      gapi.deal = TC.deckOn() ? TC.deal(gate, kid.level) : null;
      let res = null;
      try { res = await game.play(gapi); } catch (e) { if (!gapi.aborted) { console.error(e); TC.toast("遊戲發生錯誤，老師可按 Esc 重來"); } }
      if (gapi.aborted) return res;
      TC.hideTalk();
      if (short) return res; // a short visit: no word puzzle, no gift box, no review game — only the gate's own best part
      // (115.11.20) the "everybody say it — the louder, the more fireworks" step was removed: the classrooms have no microphone
      /* The rest of the visit follows the clock (TC.pace, 2026-12-07) and USES the time (the teacher, 2026-12-13: 「每一個關卡都要到
         操作到六分鐘才可以停止…六分鐘還沒到，整個畫面就不要停，不需要提早結束」): the word puzzle and every gift box of the gate while
         they fit, then the EXTRA GAMES (TC.extraRound, js/puzzles.js: listening, word-order and action games with this gate's own
         lines) until the scratch card is due — it starts about TC.PACE.SCRATCH + STAMP seconds before the time is up, so the stamp
         is on the screen about TC.PACE.STAMP seconds before the end.  Short of time → first the word puzzle is left out, then the
         gift box.  The scratch card and the stamp always come.  Without the clock: puzzle + one box, as before. */
      const used = []; let boxes = 0, puzzled = false;
      if (gapi.deal) {
        // three questions per visit: the word puzzle and the gift boxes that were DEALT (each box opens to its own sentence:
        // all the gate's other box sentences count as used), then straight to the scratch card — no review game
        const d = gapi.deal, pz1 = (TC_CONTENT.sentences[gate] || [])[0], all = (TC_CONTENT.boxes[gate] || []).map((x) => x.text);
        if (!P.wrap && d.pz && pz1 && kid.level >= 2) { await TC.sentencePuzzle(pz1.s, pz1.zh, pz1.keys, gapi, pz1.w, { alt: pz1.alt }); if (gapi.aborted) return res; }
        for (const b of d.boxes) { if (P.wrap) break; await TC.mysteryBox(gate, gapi, { used: all.filter((t) => t !== b) }); if (gapi.aborted) return res; }
        return res;
      }
      // the gate's OWN puzzle sentence (js/content.js): it is no question of any gate and in no gift box (2026-12-08)
      const pz = (TC_CONTENT.sentences[gate] || [])[0];
      const puzzle = async () => { puzzled = true; used.push(pz.s); await TC.sentencePuzzle(pz.s, pz.zh, pz.keys, gapi, pz.w, { alt: pz.alt }); };
      const boxLeft = () => TC.boxPool(gate, kid.level).some((x) => used.indexOf(x.text) < 0);
      // 🧩 Sentence Builder with one sentence of this gate (skipped in quick mode, and — at this place — for a group that needs
      // long for every question).  Something is started only when all of it fits but for a few seconds (TC.pace.part): the
      // stamp comes only TC.PACE.STAMP seconds before the end now, and the extra games fill whatever time is left over.
      if (!TC.cfg.rounds && pz && P.puzzle(kid.level) && P.fits(P.part(c("PUZZLE")) + (boxLeft() ? c("BOX") : 0) + P.rest())) { await puzzle(); if (gapi.aborted) return res; }
      // 🎁 Mystery Box: tap a gift box, it opens to a sentence, say it (children do not bring passports)
      // (2026-12-12: a gate has one to three box sentences — 低年級 none in gate 6 — and a box is opened only while one of them
      //  is still new in this visit; 2026-12-13: with the clock EVERY box of the gate while it fits)
      if (boxLeft() && P.fits(P.part(c("BOX")) + P.rest())) { await TC.mysteryBox(gate, gapi, { used }); boxes++; if (gapi.aborted) return res; }
      while (P.on && boxes && boxLeft() && P.fits(P.part(c("BOX")) + P.rest())) { await TC.mysteryBox(gate, gapi, { used, again: true }); boxes++; if (gapi.aborted) return res; }
      // the word puzzle after all, for a group that was too slow for it above (中／高年級): when the WHOLE puzzle still fits
      if (P.on && !TC.cfg.rounds && pz && !puzzled && kid.level >= 2 && P.fits(c("PUZZLE") + P.rest())) { await puzzle(); if (gapi.aborted) return res; }
      // ⏳ time left: the extra games, one after the other, until the scratch card is due
      extra = await TC.extraRound(gate, gapi);
      return res;
    })();
    lastMain = main;
    const CUT = {};
    let res = await Promise.race([main, cutP.then(() => CUT)]);
    if (res === CUT) { await Promise.race([main.catch(() => {}), sleep(400)]); res = null; } // the gate's code notices the cut and ends (as for Esc)
    else if (short && !api.aborted && !cut) await finalCountdown(() => cut || api.aborted, doCut); // done before 0:00: count down to the card
    clearInterval(watch); cutNow = null;
    if (api.aborted) return;
    if (short) { doCut(); clockStop = true; paintClock(); } // (doCut: nothing of the gate may speak over the card — it is over anyway)
    // 🎟 scratch card: points to trade for prizes
    // the sticker card has six places (the teacher, 2026-11-22): each of the six gates gives one points sticker
    const pts = TC.pointsFor(kid.id, gate), left = P.left(), card = { id: kid.id, name: "", gate, city: G.city, points: pts };
    const playSec = Math.round(Math.min(P.total || Infinity, P.elapsed()));
    // a short visit: the card scratches itself after SCARD seconds and shows its points SSTAY seconds — then the stamp
    if (short) { card.auto = TC.PACE.SCARD * 1000; card.stay = TC.PACE.SSTAY * 1000; }
    else if (TC.deckOn()) { card.auto = 0; card.finger = true; } // 每人 3 題: only the child's finger scratches it — never by itself, not Enter / ⏭ / 🔊 (they only wiggle it; 2026-12-18)
    // a card that starts with little time left waits less long for a finger and shows its points less long, so that the stamp
    // is still up before the time ends (the card by itself: up to 14 s until it scratches itself + 9 s of points)
    else if (P.on && left < 34) { const stay = left < 26 ? 5 : 7; card.stay = stay * 1000; card.auto = Math.max(5, Math.min(14, left - stay - 9)) * 1000; }
    await TC.scratchCard(card);
    if (api.aborted) return;
    TC.log({ type: "points", points: pts });
    const usedSec = Math.round((Date.now() - kidStart) / 1000);
    TC.log({ type: "time", seconds: usedSec, asked: P.asked, extra, plan: P.on ? P.total : 0 });
    // (a short visit: "⏱ 這一關用了" is the time of the gate itself — the countdown — not the card and the stamp after it)
    await showResult(kid, Object.assign(res || {}, { points: pts, seconds: short ? playSec : usedSec }));
  }

  async function showResult(kid, res) {
    const turns = Math.max(1, TC.stats.turns);
    const stars = Math.max(1, Math.min(3, Math.round(TC.stats.stars / turns)));
    const today = new Date();
    const date = `${today.getFullYear()}.${today.getMonth() + 1}.${today.getDate()}`;
    const next = h("button", { class: "big-btn go" }, "DONE ✓");
    // ONE press is enough at any moment (2026-12-08): DONE ✓ (or Enter, or Esc) pressed while the stamp is still coming down and
    // Ollie says "Great!" used to do nothing — the press is remembered now (the button stays down) and the screen leaves as soon
    // as he has said it
    let early = false; const noted = () => { early = true; next.classList.add("pressed"); };
    next.onclick = noted; resultOpen = noted;
    const ov = h("div", { class: "overlay" },
      h("div", { class: "stamp-wrap" }, h("div", { class: "stamp" }, h("div", { class: "holo" }), h("div", { class: "s1" }, "TUCHENG"), TC.badgeEl(gate, "art st-badge"), h("div", { class: "s2" }, G.city.toUpperCase()), h("div", { class: "s3" }, `GATE ${gate} · ${date}`))),
      h("div", { class: "stars" }, ...[0, 1, 2].map((i) => TC.artImg("star", i < stars ? "" : "off"))),
      h("div", { class: "pts-chip" }, TC.artImg("star"), h("b", {}, "+" + (res.points || 0)), h("span", { class: "zh" }, "點 points")),
      h("div", { class: "zh", style: "font-size:2.6rem;font-weight:700" }, `第 ${gate} 關完成！把 ${res.points || 0} 點貼紙貼在闖關小卡上！`),
      h("div", { class: "zh res-time" }, `⏱ 這一關用了 ${mmss(res.seconds || 0)}`),
      h("div", { class: "res-actions" }, next));
    ov.append(TC.badgeEl(gate, "res-badge bob")); // this gate's big 土城 badge beside the stamp
    document.body.append(ov);
    TC.sfx("stamp"); TC.ollie("cheer");
    await sleep(600);
    TC.sfx("levelup"); TC.confetti(200);
    TC.log({ type: "complete", stars, lines: TC.stats.lines });
    await sleep(500);
    await TC.speak("Great!", { ending: true }); // (after a short visit's 0:00 only the card and the stamp speak: TC.cutOff)
    await sleep(300);
    if (!early) await new Promise((r) => { resultOpen = r; next.onclick = r; });
    resultOpen = null; ov.remove(); TC.ollie("idle");
    startAfter = Date.now() + 1200; // a second, impatient tap on DONE must not land on START behind it and begin the next visit
  }

  /* buttons + keys */
  $("#startBtn").onclick = start;
  $("#setBtn").onclick = () => TC.openSettings();
  // 📋 teacher script for this gate, generated from the same content the game uses
  $("#helpBtn").onclick = () => {
    if (document.querySelector(".settings")) return; // one teacher dialog at a time
    const ICON = { hello: "👋 ", q: "", extra: "", last: "★ " }; // (the 🧩 / 🎁 of the ending rows is in their Chinese)
    const rows = TC_SCRIPT(gate).map((r) => [ICON[r.kind] + r.t, r.say, r.word, r.low || "", r.zh]);
    // ONE page (2026-12-08: with the endings' rows the list had grown past the screen and its close button was out of
    // sight below): a wide card, tight rows, and the close button in the head, where it is always in sight — only the rows
    // could scroll, on a screen that is too small for them
    const card = h("div", { class: "card tlist" },
      h("div", { class: "tl-head" }, h("h2", {}, `📋 Gate ${gate} ${G.title} · 老師台詞`), h("button", { class: "save", onclick: () => wrap.remove() }, "✕ 關閉 Close")),
      h("p", { class: "zh tl-tip" }, "主持人問左欄（歐力會唸），孩子只要說出「答案字」就過關（低年級只要說字母、做動作；中年級畫面顯示整句；高年級是填空）。🔈 點任何一句英文，歐力就會念（老師不用自己發音）。🦉 念題目＝歐力再問一次；🔊 聽示範＝歐力念答案（每個畫面右下角都有，孩子答不出來就按它）。⏱ 題目問完還有時間，會接著玩這一關的複習小遊戲；點右上角的時間：⏩ 現在收尾、＋1／－1 分鐘。Enter＝說得好 · R＝念題目 · H＝示範 · N＝跳過 · Esc＝回到開始畫面"),
      h("div", { class: "tl-rows" }, h("table", {},
        h("tr", {}, ...["主持人問／指令", "畫面上的句子", "答案字（高年級空格）", "低年級單字", "中文"].map((t) => h("th", {}, t))),
        // 老師可按英語句子代替自己發音 (2026-12-07): a line that has a clip carries 🔈 and is said when it is tapped
        ...rows.map((r) => h("tr", {}, ...r.map((t, i) => { const en = t.replace(/^[^A-Za-z]+/, "").replace(/[（(][^）)]*[）)]/g, "").trim(), can = i < 2 && TC.canSayLine(en);
          return h("td", can ? { "data-say": en, "data-who": i === 1 ? "model" : "", class: "say-row" } : {}, can ? "🔈 " + t : t); }))))));
    const wrap = h("div", { class: "settings", onclick: (e) => { if (e.target === wrap) wrap.remove(); } }, card);
    document.body.append(wrap);
  };
  $("#okBtn").onclick = () => TC.teacherOK();
  $("#hearBtn").onclick = () => TC.hearModel();
  { const sb = $("#sayBtn"); if (sb) sb.onclick = () => { TC.ac(); TC.sayAgain(); }; } // 🦉 念題目: Ollie says his question again (2026-12-07)
  $("#skipBtn").onclick = () => TC.skipTurn();
  // the same two buttons on every screen without the question bar (the teacher, 2026-12-07: 每一個畫面都要有示範按鈕)
  { const tap = (id, fn) => { const b = $(id); if (b) b.onclick = (e) => { e.stopPropagation(); TC.ac(); fn(); }; };
    tap("#dockHear", () => TC.hearModel()); tap("#dockSkip", () => TC.skipAny());
    // the question bar slides in from below: the two buttons keep their corner until the bar's own 🔊 is really on the screen
    // (#talk.in), so there is never a moment without a 🔊 聽示範 — also on a slow computer, where the slide takes longer
    const bar = $("#talk"), hb = $("#hearBtn"); let raf = 0;
    // (classList.add / .remove write the class attribute even when nothing changes, which would call the observer again: so only on a real change)
    const setIn = (on) => { if (bar.classList.contains("in") !== on) bar.classList.toggle("in", on); };
    const arrived = () => { raf = 0; if (!bar.classList.contains("show")) { setIn(false); return; }
      const r = hb.getBoundingClientRect(); if (r.height && r.top + r.height * 0.7 <= innerHeight) setIn(true); else raf = requestAnimationFrame(arrived); };
    if (bar && hb && window.MutationObserver) new MutationObserver(() => { if (!bar.classList.contains("show")) setIn(false); else if (!bar.classList.contains("in") && !raf) raf = requestAnimationFrame(arrived); }).observe(bar, { attributes: true, attributeFilter: ["class"] });
    else if (bar) bar.classList.add("in"); }
  document.addEventListener("pointerdown", () => TC.ac(), { once: true });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  TC.onKey = (e, burst) => {
    if (burst || e.repeat) return;
    const k = e.key;
    // Esc first closes a teacher dialog (settings, script card, name picker) if one is open
    if (k === "Escape") { const dlg = document.querySelectorAll(".settings,.picker"); if (dlg.length) { dlg.forEach((d) => d.remove()); return; } }
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (resultOpen) resultOpen();
      else if (!running) start();
      else TC.teacherOK();
    } else if (k === "h" || k === "H") TC.hearModel();
    else if (k === "r" || k === "R") TC.sayAgain(); // 🦉 念題目
    else if (k === "n" || k === "N" || k === "ArrowRight") TC.skipAny(); // the same as ⏭ on the screen: a question, or the step without the bar
    else if (k === "Escape") { if (running) { api.aborted = true; TC.skipTurn(); TC.ASR.stop(); document.querySelectorAll(".overlay,.pz,.xr,.actbtn,.lineup,.chorus").forEach((o) => o.remove()); if (TC.pending) { const p = TC.pending; TC.pending = null; p(); } if (resultOpen) resultOpen(); } }
    else if ((k === "s" || k === "S") && !running) TC.openSettings();
  };
  game.idle && game.idle(api);
})();
