/* =====================================================================
   Scratch card (刮刮卡): after each gate the child scratches a silver panel
   on the big screen with a finger and finds points to trade for prizes.

   Each card shows 10, 20 or 30 points, and they come EVENLY (the teacher, 2026-12-11: 「10 點 20點
   30點 出現的機率平均一點」): the cards of a gate go in rounds of three — one 10, one 20 and one 30 in
   a new random order every round, never the same card twice in a row — so at every gate the three
   values are given out equally often (counted from the first card, no value is ever more than one
   card ahead of another). Until that day each card was a free pick among the two values the card
   before did not show: a third each too, but one screen could give 10, 20, 10, 20, 10 … (in nine
   groups up to five cards apart). The round is kept in the browser (localStorage "tc_points"), so a
   reload of the page does not start it again. Since 2026-12-16 (the teacher: 「刮刮卡要平均分配 不要每次都一樣」)
   ONE round serves every gate on a computer — until then each gate had its own ("tc_points_<gate>"), so a
   teacher trying gate 1, gate 2, gate 3 … on one computer drew each gate's first card on its own and could
   see 30, 30, 30. On the day each classroom computer shows one gate, so there nothing changes: every three
   groups get one 10, one 20 and one 30.
   The teacher hands the child a sticker with those points (it goes on the child's sticker card).
   A child plays only the six gates of their own level: six stickers → 60 to 180 points.
   Prizes (the teacher, 2026-12-11: 「1-6關過關： 零食+飲料  如果80點以上加一份零食」): gates 1–6
   cleared = a snack (零食) and a drink; a total of 80 points or more = one more snack. Six cards of a
   third each: 722 of the 729 equally likely sets reach 80 (only 60 and 70 points miss it).
   ===================================================================== */
(function () {
  "use strict";
  const { h, sleep } = TC;
  const VALUES = [10, 20, 30];
  /** the prize line on every card (the teacher's words, 2026-12-11) */
  TC.PRIZE_RULE = ["1–6 關過關：零食＋飲料", "如果 80 點以上，加一份零食"];
  TC.PRIZE_BONUS = 80; // a total of this many points or more = one more snack
  const KEY = () => "tc_points"; // one round for every gate on this computer (the old per-gate rounds "tc_points_<gate>" are left alone)
  let mem = {}; // the rounds when the browser keeps nothing
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function load(gate) {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY(gate)) || "null"); } catch (e) {}
    const ok = s && Array.isArray(s.bag) && s.bag.length < 3 && new Set(s.bag).size === s.bag.length &&
      s.bag.every((v) => VALUES.includes(v)) && (s.last === 0 || VALUES.includes(s.last)) && !s.bag.includes(s.last);
    return ok ? s : mem[KEY(gate)] || { bag: [], last: 0 };
  }
  /** points on the next scratch card: 10, 20 or 30 — one of each in every round of three on this computer (whatever gate), never the same twice in a row */
  TC.pointsFor = function (id, gate) {
    const s = load(gate);
    if (!s.bag.length) { let b; do { b = shuffle(VALUES.slice()); } while (b[0] === s.last); s.bag = b; }
    s.last = s.bag.shift();
    mem[KEY(gate)] = s;
    try { localStorage.setItem(KEY(gate), JSON.stringify(s)); } catch (e) {}
    return s.last;
  };
  TC.POINT_VALUES = VALUES;

  const css = `
  .sc-ov{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(90% 80% at 50% 40%,rgba(20,34,90,.86),rgba(4,8,24,.96));animation:scIn .35s}
  @keyframes scIn{from{opacity:0}}
  .sc-rays{position:absolute;inset:-40%;background:repeating-conic-gradient(from 0deg,rgba(255,229,138,.10) 0 9deg,transparent 9deg 18deg);animation:scSpin 40s linear infinite;pointer-events:none}
  @keyframes scSpin{to{transform:rotate(360deg)}}
  .sc-card{position:relative;width:min(74rem,92vw);border-radius:3rem;padding:2rem 2.6rem 2.2rem;color:#14213d;text-align:center;
    background:linear-gradient(160deg,#fffdf2 0%,#fff3c4 55%,#ffd96b 100%);
    box-shadow:0 0 0 .5rem #fff,0 0 0 1rem #f0bd3a,0 2.6rem 6rem rgba(0,0,0,.55),inset 0 -1.2rem 2.4rem rgba(200,144,26,.25);
    transform:perspective(120rem) rotateX(8deg);animation:scDrop .7s cubic-bezier(.2,1.5,.4,1)}
  @keyframes scDrop{from{transform:perspective(120rem) rotateX(50deg) translateY(-60vh) scale(.6)}}
  .sc-card::before,.sc-card::after{content:"";position:absolute;top:50%;width:4.4rem;height:4.4rem;border-radius:50%;background:#0b1433;transform:translateY(-50%);box-shadow:inset 0 0 0 .5rem #f0bd3a}
  .sc-card::before{left:-2.7rem}.sc-card::after{right:-2.7rem}
  .sc-head{display:flex;align-items:center;justify-content:center;gap:1.4rem}
  .sc-head img{width:7rem;height:7rem;filter:drop-shadow(0 .3rem .5rem rgba(0,0,0,.35))}
  .sc-head b{display:block;font-size:2.3rem;letter-spacing:.08em}
  .sc-head span{display:block;font-size:1.4rem;font-weight:700;color:#a8650a;letter-spacing:.14em}
  .sc-title{font-size:4.6rem;font-weight:700;line-height:1;margin:1.2rem 0 .4rem;background:linear-gradient(180deg,#ff5fa2,#d6337a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .25rem 0 rgba(0,0,0,.12))}
  .sc-sub{font-size:1.8rem;color:#5b4a1a;font-weight:600}
  .sc-win{position:relative;margin:1.4rem auto 1.2rem;width:min(52rem,84%);height:19rem;border-radius:2rem;overflow:hidden;
    background:radial-gradient(120% 100% at 50% 0%,#2a3f9e,#101a4a);box-shadow:inset 0 .6rem 1.6rem rgba(0,0,0,.6),0 0 0 .4rem #c8901a}
  .sc-prize{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:1.6rem;color:#fff}
  .sc-prize .n{font-size:13rem;font-weight:700;line-height:1;background:linear-gradient(180deg,#fff8c9 20%,#ffd23d 60%,#ff9a2e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .5rem 0 rgba(0,0,0,.35))}
  .sc-prize .u{font-size:3rem;font-weight:700;text-align:left;line-height:1.15}
  .sc-prize .u i{display:block;font-style:normal;font-size:2rem;color:#ffe58a}
  .sc-prize img{width:8rem;height:8rem}
  .sc-win canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:pointer;transition:opacity .6s}
  .sc-win.done canvas{opacity:0;pointer-events:none}
  .sc-win.done .sc-prize{animation:scPop .6s cubic-bezier(.2,1.6,.4,1)}
  @keyframes scPop{from{transform:scale(.6)}}
  .sc-foot{display:flex;align-items:center;justify-content:space-between;font-size:1.7rem;font-weight:700;color:#5b4a1a}
  .sc-rule{margin-top:.8rem;text-align:center;font-size:1.55rem;font-weight:700;color:#7a5a10;background:rgba(255,255,255,.55);border-radius:1.4rem;padding:.4rem 1rem}
  .sc-foot .tot{background:#14213d;color:#ffe58a;border-radius:2rem;padding:.5rem 1.6rem}
  .sc-next{display:block;margin:1.4rem auto 0}
  .sc-finger{position:absolute;left:50%;top:50%;font-size:6rem;pointer-events:none;animation:scFinger 1.6s ease-in-out infinite}
  @keyframes scFinger{0%{transform:translate(-9rem,-1rem) rotate(-10deg)}50%{transform:translate(5rem,1rem) rotate(8deg)}100%{transform:translate(-9rem,-1rem) rotate(-10deg)}}
  .sc-win.nudge{animation:scNudge .5s ease-in-out}
  @keyframes scNudge{20%{transform:rotate(-2deg) scale(1.03)}40%{transform:rotate(2deg) scale(1.03)}60%{transform:rotate(-1.5deg)}80%{transform:rotate(1deg)}}
  `;
  document.head.append(h("style", {}, css));

  /**
   * Shows the scratch card and resolves with the points once the child has scratched it.
   * opt: { id, name, gate, city, points, total (points so far incl. this card, optional), auto (ms before it scratches itself) }
   */
  TC.scratchCard = function (opt) {
    return new Promise((resolve) => {
      const S = window.TC_SCHOOL || { zh: "", emblem: "" };
      const pts = opt.points != null ? opt.points : TC.pointsFor(opt.id, opt.gate);
      const cv = h("canvas", { width: 1040, height: 380 });
      const finger = h("div", { class: "sc-finger" }, "👆");
      const win = h("div", { class: "sc-win" },
        h("div", { class: "sc-prize" }, TC.artImg ? TC.artImg("star") : "", h("div", { class: "n" }, String(pts)), h("div", { class: "u" }, "points", h("i", { class: "zh" }, "點"))),
        cv, finger);
      const next = h("button", { class: "big-btn go sc-next", style: "visibility:hidden" }, "OK ▶");
      const card = h("div", { class: "sc-card" },
        h("div", { class: "sc-head" }, TC.badgeEl ? TC.badgeEl(opt.gate, "sc-badge") : h("img", { src: S.emblem, alt: "" }), h("div", {}, h("b", { class: "zh" }, S.zh), h("span", {}, "ENGLISH DAY · SCRATCH CARD"))),
        h("div", { class: "sc-title" }, "Scratch & Win!"),
        h("div", { class: "sc-sub zh" }, `${opt.name ? opt.name + "，" : ""}用手指把銀色的地方刮開！ Scratch it!`),
        win,
        h("div", { class: "sc-foot" }, h("span", {}, `GATE ${opt.gate}${opt.city ? " · " + opt.city.toUpperCase() : ""}`), h("span", { class: "tot zh", style: "visibility:hidden" }, "")),
        h("div", { class: "sc-rule zh" }, `🍪＋🥤 ${TC.PRIZE_RULE[0]}　·　＋🍪 ${TC.PRIZE_RULE[1]}`),
        next);
      const ov = h("div", { class: "sc-ov overlay-like" }, h("div", { class: "sc-rays" }), card);
      document.body.append(ov);
      TC.sfx && TC.sfx("whoosh");

      /* silver foil */
      const g = cv.getContext("2d"), W = cv.width, H = cv.height;
      const lg = g.createLinearGradient(0, 0, W, H);
      [[0, "#f4f6fb"], [0.25, "#aeb6c8"], [0.5, "#eef1f8"], [0.75, "#8f98ad"], [1, "#dfe4ee"]].forEach(([o, c]) => lg.addColorStop(o, c));
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      g.globalAlpha = 0.12; g.fillStyle = "#14213d";
      for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2.5, 0, 7); g.fill(); }
      g.globalAlpha = 0.5; g.font = "700 30px Fredoka, sans-serif"; g.textAlign = "center";
      for (let y = 46; y < H; y += 74) for (let x = (y / 74) % 2 ? 110 : 20; x < W + 100; x += 190) g.fillText("★ 土城 ★", x, y);
      g.globalAlpha = 1; g.fillStyle = "#14213d"; g.font = "700 64px Fredoka, 'Microsoft JhengHei', sans-serif";
      g.fillText("SCRATCH HERE  刮這裡", W / 2, H / 2 + 22);
      g.globalCompositeOperation = "destination-out";

      let done = false, last = null, lastSfx = 0;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
      function rub(x, y) {
        g.lineWidth = 120; g.lineCap = "round"; g.lineJoin = "round";
        g.beginPath(); if (last) { g.moveTo(last[0], last[1]); g.lineTo(x, y); g.stroke(); } else { g.arc(x, y, 60, 0, 7); g.fill(); }
        last = [x, y];
        const now = Date.now(); if (now - lastSfx > 90) { lastSfx = now; TC.sfx && TC.sfx("hat"); }
      }
      function cleared() { const d = g.getImageData(0, 0, W, H).data; let c = 0, n = 0; for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] < 40) c++; } return c / n; }
      cv.addEventListener("pointerdown", (e) => { if (done) return; finger.remove(); try { cv.setPointerCapture(e.pointerId); } catch (err) {} last = null; rub(...pos(e)); e.preventDefault(); });
      cv.addEventListener("pointermove", (e) => { if (done || (e.buttons === 0 && e.pointerType === "mouse")) return; if (!last) return; rub(...pos(e)); if (cleared() > 0.42) finish(); });
      cv.addEventListener("pointerup", () => { last = null; if (!done && cleared() > 0.42) finish(); });

      async function autoScratch() { // the card scratches itself (teacher pressed Enter, or nobody touched it)
        if (done) return; finger.remove();
        for (let i = 0; i <= 26 && !done; i++) { const t = i / 26; last = i ? last : null; rub(60 + t * (W - 120), H / 2 + Math.sin(t * 16) * (H * 0.36)); await sleep(22); }
        finish();
      }
      const autoT = opt.auto === 0 ? 0 : setTimeout(autoScratch, opt.auto || 14000); // 0: never by itself (每人 3 題, 2026-12-18)
      // the teacher's two buttons (station page): 🔊 聽示範 scratches the card for the child (afterwards: the points once more),
      // ⏭ 跳過 scratches it too and, once it is open, goes on
      // opt.finger (每人 3 題, the teacher 2026-12-18: 「要等小孩用手指頭在大屏幕上刮開」): only a finger (or the mouse) scratches it —
      // Enter, ⏭ and 🔊 only point at the silver until it is open; afterwards they go on as before
      const nudge = () => { TC.sfx && TC.sfx("boing"); win.classList.remove("nudge"); void win.offsetWidth; win.classList.add("nudge"); };
      const byTeacher = () => opt.finger ? nudge() : autoScratch();
      const undoDemo = TC.setDemo ? TC.setDemo(() => { if (!done) byTeacher(); else if (!(TC.isQuiet && TC.isQuiet())) TC.sayPoints && TC.sayPoints(pts); }, true) : () => {}; // (true: also after a short visit's 0:00, TC.cutOff)
      const goOn = () => { if (done) close(); else { TC.pending = goOn; byTeacher(); } };
      TC.pending = goOn;
      function key(e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); done ? close() : byTeacher(); } else if (e.key === "Escape") close(); }
      document.addEventListener("keydown", key, true);

      async function finish() {
        if (done) return; done = true; clearTimeout(autoT);
        win.classList.add("done");
        TC.sfx && TC.sfx("fanfare"); TC.confetti && TC.confetti(220);
        const tot = card.querySelector(".tot");
        if (opt.total != null) { tot.textContent = `累計 Total：${opt.total} 點`; tot.style.visibility = "visible"; }
        TC.sayPoints && TC.sayPoints(pts);
        next.style.visibility = "visible"; next.onclick = close;
        setTimeout(close, opt.stay || 9000);
      }
      let closed = false;
      function close() { if (closed) return; closed = true; clearTimeout(autoT); undoDemo(); if (TC.pending === goOn) TC.pending = null; document.removeEventListener("keydown", key, true); ov.remove(); resolve(pts); }
      TC._scratchClose = close;
    });
  };
})();
