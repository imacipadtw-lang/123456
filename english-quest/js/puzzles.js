/* =====================================================================
   Touch puzzles (touch + speaking), shared by every gate
   1. TC.mysteryBox(gate)     → tap one of three gift boxes, it opens to a sentence → child says it
   2. TC.sentencePuzzle(s, zh)   → tap word tiles into order, then read it aloud
   ===================================================================== */
(function () {
  "use strict";
  const { h, sleep } = TC;
  const css = `
  .pz{position:fixed;left:50%;top:8.4rem;transform:translateX(-50%);z-index:30;width:min(110rem,94vw);background:rgba(10,22,51,.9);backdrop-filter:blur(10px);
      border:3px solid var(--gate);border-radius:2.2rem;padding:1.6rem 2rem 2rem;text-align:center;box-shadow:0 1.6rem 4rem rgba(0,0,0,.5);animation:pzIn .5s cubic-bezier(.2,1.4,.4,1)}
  @keyframes pzIn{from{transform:translate(-50%,-30%) scale(.8);opacity:0}}
  .pz h3{margin:0;font-size:3rem;display:flex;align-items:center;justify-content:center;gap:1rem}
  .pz .sub{font-size:1.7rem;color:var(--ink2);margin:.3rem 0 1rem}
  .pz .num{display:inline-flex;align-items:center;gap:1.4rem;font-size:3rem;font-weight:700;background:#fff;color:#0a1633;border-radius:1.6rem;padding:.6rem 2.2rem;box-shadow:0 .5rem 0 #c9d6ff}
  .pz .num b{font-size:7rem;line-height:1;color:#d6337a}
  .pz .book{width:9rem;height:7rem;position:relative;perspective:40rem}
  .pz .book i{position:absolute;inset:0;border-radius:.8rem;background:linear-gradient(135deg,#3d8bff,#152a63);box-shadow:inset 0 0 0 .4rem #ffc83d}
  .pz .book i:nth-child(2){background:#fff;transform-origin:0 50%;animation:flip 1.2s ease-in-out infinite;box-shadow:none;inset:.5rem .5rem .5rem 50%}
  @keyframes flip{50%{transform:rotateY(-160deg)}}
  .pz .ans{margin-top:1.2rem;font-size:3.4rem;font-weight:700;min-height:4rem}
  .pz .ans .first{display:inline-grid;place-items:center;width:6rem;height:7rem;background:var(--sun);color:#0a1633;border-radius:1rem;font-size:5.4rem;margin-right:.4rem;animation:pop .5s}
  .pz .slots{display:flex;flex-wrap:wrap;justify-content:center;gap:1rem;min-height:7rem;padding:1rem;border-radius:1.4rem;background:rgba(255,255,255,.06);border:2px dashed rgba(255,255,255,.25)}
  .pz .bank{display:flex;flex-wrap:wrap;justify-content:center;gap:1.1rem;margin-top:1.4rem;min-height:7rem}
  .pz .tile{font-size:3.2rem;font-weight:700;padding:.7rem 1.6rem;border-radius:1.2rem;color:#0a1633;cursor:pointer;touch-action:manipulation;
      background:linear-gradient(180deg,#fff,#dfe7ff);box-shadow:0 .55rem 0 #8fa2ff,0 .9rem 1.4rem rgba(0,0,0,.35);transition:transform .12s}
  .pz .tile:active{transform:translateY(.4rem);box-shadow:0 .15rem 0 #8fa2ff}
  .pz .slots .tile{background:linear-gradient(180deg,#fff7d6,#ffd96b);box-shadow:0 .55rem 0 #e0a21a,0 .9rem 1.4rem rgba(0,0,0,.35)}
  .pz.ok .slots .tile{background:linear-gradient(180deg,#d6fff0,#2ee6b6);box-shadow:0 .55rem 0 #17a884}
  .pz .slots.bad{animation:shake .45s}
  .pz .slots .pz-end{font-size:3.6rem;font-weight:700;color:#ffd96b;align-self:flex-end;margin-left:-.6rem;line-height:1}
  .pz .zh2{font-size:1.8rem;color:var(--ink2);margin-top:.8rem}
  .pz .mb-row{display:flex;justify-content:center;gap:4rem;margin:1.6rem 0 .6rem}
  .pz .mb-box{position:relative;width:18rem;height:18rem;border:0;border-radius:2.4rem;cursor:pointer;touch-action:manipulation;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--c) 45%,transparent),rgba(255,255,255,.04) 70%);
      box-shadow:inset 0 0 0 .4rem var(--c);animation:mbWob 1.6s ease-in-out infinite}
  .pz .mb-box .mb-gift{width:84%;height:84%;object-fit:contain;pointer-events:none}
  .pz .mb-box b{position:absolute;right:.8rem;top:.6rem;font-size:2.6rem;color:#fff;background:var(--c);border-radius:50%;width:4rem;height:4rem;display:grid;place-items:center}
  .pz .mb-box:active{transform:scale(.94)}
  .pz .mb-box.open{animation:mbOpen .6s forwards}.pz .mb-box.away{animation:mbAway .5s forwards}
  @keyframes mbWob{0%,100%{rotate:-4deg}50%{rotate:4deg}}
  @keyframes mbOpen{40%{transform:scale(1.25)}100%{transform:scale(1.6) translateY(-2rem);opacity:0}}
  @keyframes mbAway{to{transform:scale(.6);opacity:.2}}
  .pz .mb-pop{font-size:7rem;animation:pop .5s}
  .pz .ans img{display:inline-block;width:1.15em;height:1.15em;object-fit:contain;vertical-align:-.22em}
  html.calm .pz .mb-box{animation:none}`;
  document.head.append(h("style", {}, css));

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const cap = (w) => w[0].toUpperCase() + w.slice(1);

  /** Mystery Box 神秘禮物盒 (no passport needed): three wobbling gift boxes — the child taps one, it bursts open
      and shows a sentence; the child says it (the key word) for a bonus. Touch only, no timing.
      The sentences are the gate's OWN three box sentences (TC_CONTENT.boxes, 2026-12-08: 題目不能重複): none of them is a
      question of any gate or a puzzle sentence, so a box never holds a line the child has just said. */
  TC.mysteryBox = async function (gate, api, opt) {
    opt = opt || {};
    if (TC.cutOff) return; // a 30-second visit is over (TC.cutAll in js/core.js)
    // 低年級 opens only the boxes that have an easy word (`low` in js/content.js, 2026-12-12: not every box sentence has one)
    const pool = TC.boxPool(gate); if (!pool.length) return;
    // opt.used (station.js, when the clock leaves time for another box): a sentence opened in this visit is never put in again —
    // with fewer than three left, the three boxes share the ones that are left (and with none left there is no box at all)
    const used = opt.used || [], fresh = shuffle(pool.filter((x) => used.indexOf(x.text) < 0)); if (!fresh.length) return;
    const picks = [0, 1, 2].map((k) => fresh[k % fresh.length]);
    const COL = ["#ff5fa2", "#4cc9ff", "#2ee6b6"];
    const ans = h("div", { class: "ans" }, "");
    const row = h("div", { class: "mb-row" });
    const box = h("div", { class: "pz" },
      opt.again ? h("h3", {}, "🎁 One more box!", h("span", { class: "zh" }, "還有時間，再開一個！")) : h("h3", {}, "🎁 Mystery Box", h("span", { class: "zh" }, "神秘禮物盒")),
      h("div", { class: "sub zh" }, TC.kid && TC.kid.level === 1 ? "選一個禮物盒，點一下打開！裡面藏著一個英文字" : "選一個禮物盒，點一下打開！裡面藏著一句英文"), row, ans);
    let chosen, picked = false; const open = new Promise((r) => (chosen = r));
    picks.forEach((p, k) => {
      const b = h("button", { class: "mb-box", style: `--c:${COL[k]};animation-delay:${-k * 0.4}s`, "aria-label": "禮物盒 " + (k + 1), onclick: () => { if (picked) return; picked = true; TC.ac(); chosen(k); } },
        TC.artImg("gift", "mb-gift"), h("b", {}, String(k + 1)));
      row.append(b);
    });
    document.body.append(box); TC.sfx("levelup");
    const openOne = () => { if (!picked) { picked = true; chosen((Math.random() * 3) | 0); } };
    TC.pending = openOne; // teacher Enter / ⏭ = open one for the child
    const undoDemo = TC.setDemo(openOne); // 🔊 聽示範: a box opens by itself, then Ollie can model its sentence
    await TC.speak("Open a box!");
    const k = await Promise.race([open, new Promise((r) => { const t = setInterval(() => { if (api && api.aborted) { clearInterval(t); r(-1); } }, 300); open.then(() => clearInterval(t)); })]);
    TC.pending = null; undoDemo();
    if (k < 0 || (api && api.aborted)) { box.remove(); return; }
    const e = picks[k]; used.push(e.text);
    row.querySelectorAll(".mb-box").forEach((b, i) => b.classList.add(i === k ? "open" : "away"));
    TC.sfx("pop"); TC.confetti(120); await sleep(650);
    row.remove();
    // 低年級: the box holds one easy word (with its picture), not a booklet sentence
    const low = TC.kid && TC.kid.level === 1 && TC.lowAction ? TC.lowAction(e.low || e.w) : null;
    ans.append(h("div", { class: "mb-pop" }, "🎁✨"), h("div", Object.assign({ style: "font-size:4.4rem" }, low ? {} : { "data-say": e.text, "data-who": "model" }), ...(low ? (low.props ? [TC.propNode(low.props[0]), " " + low.w] : [low.w]) : [e.text]))); // a tap on the sentence: Ollie reads it
    const r = await TC.ask({ teacher: "What's in the box?", tzh: "盒子裡是哪一句？說說看！", say: e.text, zh: e.zh, keys: e.keys, word: e.w, low: e.low, hideKey: true, guideKid: "把盒子裡的句子念出來", guideTeacher: "說對 → ✓（Enter）· 不會 → 🔊 聽示範" });
    if (api && api.aborted) { box.remove(); return; }
    TC.hideTalk();
    if (low) { TC.sfx("coin"); await sleep(300); } // the word was just said and acted out with Ollie
    else {
      ans.innerHTML = ""; ans.append(h("span", { class: "zh", style: "font-size:2.2rem;display:block;margin-bottom:.4rem" }, e.zh), e.text);
      TC.sfx("coin"); await TC.speak(e.text, { human: e.w });
    }
    await sleep(700); box.remove();
    TC.log({ type: "code", say: e.w, heard: r.heard || "", by: r.by || "" });
  };
  TC.bookletHunt = TC.mysteryBox; // old name kept for any caller
  /** the gift-box sentences this child can get in a gate: 低年級 only those with an easy word (`low`) */
  TC.boxPool = function (gate, level) {
    const lv = level || (TC.kid && TC.kid.level) || 2, all = (TC_CONTENT.boxes || {})[gate] || [];
    return lv === 1 ? all.filter((x) => x.low) : all;
  };

  /** Sentence Builder: tap tiles in order, then read the sentence aloud.
      opt.extra (the extra games, 2026-12-13): a line of this gate that the children have already said — when the cards are in
      order Ollie reads it (everybody may read along) and the game goes on; there is no "Say it!" question and no ✓ to wait for. */
  TC.sentencePuzzle = async function (sentence, zh, keys, api, word, opt) {
    opt = opt || {};
    if (TC.cutOff) return; // a 30-second visit is over (TC.cutAll in js/core.js)
    // with other right orders the end mark is no tile of its own word: it stands after the finished sentence
    const end = opt.alt && opt.alt.length && /[.!?]$/.test(sentence) ? sentence.slice(-1) : "", bare = (x) => (end ? String(x).replace(/[.!?]$/, "") : String(x));
    const words = bare(sentence).split(/\s+/);
    // opt.alt (the teacher, 2026-12-18: "Take out your textbooks." and "Take your textbooks out." are both right): other orders of
    // the SAME words that are right as well; 🔊 shows the first order, and Ollie's model is always the booklet sentence (its clip)
    const orders = [words].concat((opt.alt || []).map((a) => bare(a).split(/\s+/)).filter((a) => a.length === words.length && a.slice().sort().join(" ") === words.slice().sort().join(" ")));
    let built = sentence;
    let order = shuffle(words.map((w, i) => ({ w, i })));
    if (order.every((t, k) => t.i === k)) order.reverse();
    const slots = h("div", { class: "slots" }), bank = h("div", { class: "bank" });
    const box = h("div", { class: "pz" },
      h("h3", {}, "🧩 Sentence Builder", h("span", { class: "zh" }, "句子拼拼看")),
      h("div", { class: "sub zh" }, "依順序點單字，排出這一句英文！"), slots, bank, h("div", { class: "zh2 zh" }, zh || ""));
    document.body.append(box);
    let done;
    const finished = new Promise((r) => (done = r));
    const placed = []; let demoing = false, touched = performance.now(); // while Ollie shows the order, a finger cannot move the tiles
    function render() {
      slots.innerHTML = ""; bank.innerHTML = "";
      placed.forEach((t, k) => slots.append(h("div", { class: "tile", onclick: () => { if (demoing) return; touched = performance.now(); placed.splice(k, 1); TC.sfx("click"); render(); } }, t.w)));
      order.filter((t) => !placed.includes(t)).forEach((t) => bank.append(h("div", { class: "tile", onclick: () => { if (demoing) return; touched = performance.now(); placed.push(t); TC.sfx("pop"); render(); check(); } }, t.w)));
    }
    function check() {
      if (placed.length !== words.length) return;
      const hit = orders.find((o) => placed.every((t, k) => t.w === o[k]));
      if (hit) { built = hit.join(" ") + end; if (end) slots.append(h("b", { class: "pz-end" }, end)); box.classList.add("ok"); TC.sfx("levelup"); TC.confetti(80); setTimeout(done, 700); }
      else {
        slots.classList.remove("bad"); void slots.offsetWidth; slots.classList.add("bad"); TC.sfx("wrong");
        setTimeout(() => { let k = 0; for (const o of orders) { let j = 0; while (j < placed.length && placed[j].w === o[j]) j++; k = Math.max(k, j); } placed.splice(k); render(); }, 600);
      }
    }
    render();
    const next = (w) => order.find((t) => t.w === w && !placed.includes(t));
    TC.pending = () => { if (box.classList.contains("ok")) return; placed.length = 0; words.forEach((w) => placed.push(next(w))); render(); check(); }; // teacher Enter / ⏭ = solve at once
    // 🔊 聽示範: the tiles walk into place one after the other, so the child sees the order; then "Say it!" comes as usual
    const demo = async () => {
      if (demoing || box.classList.contains("ok")) return; demoing = true;
      placed.length = 0; render();
      for (const w of words) {
        await sleep(430); if (!box.isConnected || box.classList.contains("ok") || (api && api.aborted)) return;
        placed.push(next(w)); TC.sfx("pop"); render();
      }
      check();
    };
    const undoDemo = TC.setDemo(demo);
    // the extra games: when the visit's time is up and nobody has touched a card for 15 s — or the cards have been on the screen
    // for 25 s (a group that taps one card now and then) — the cards walk into place by themselves
    const shown = performance.now();
    const wd = opt.extra ? setInterval(() => { if (!box.isConnected || box.classList.contains("ok")) { clearInterval(wd); return; } const now = performance.now();
      if (!demoing && TC.extraTimeUp && TC.extraTimeUp() && (now - touched > 15000 || now - shown > 25000)) demo(); }, 500) : 0;
    finished.then(() => clearInterval(wd));
    await TC.speak("Go!");
    await Promise.race([finished, new Promise((r) => { const t = setInterval(() => { if (api && api.aborted) { clearInterval(t); r(); } }, 300); finished.then(() => clearInterval(t)); })]);
    TC.pending = null; undoDemo(); clearInterval(wd);
    if (api && api.aborted) { box.remove(); return; }
    if (opt.extra) {
      demoing = true; // the cards stay where they are now
      // 🔊 聽示範 now: Ollie reads the sentence once more
      const say = () => TC.speak(sentence, { voice: TC.voiceOf("model") }), undo = TC.setDemo(() => { if (!TC.isQuiet()) say(); });
      bank.remove(); box.querySelector(".sub").textContent = "排好了！跟歐力念一次！";
      slots.setAttribute("data-say", sentence); slots.setAttribute("data-who", "model"); // a tap on the finished sentence: Ollie reads it
      if (TC.fx) TC.fx.star(slots);
      TC.countTurn(3);
      await say(); undo();
      if (api && api.aborted) { box.remove(); return; }
      await sleep(450); box.remove();
      return { ok: true, by: "tiles" };
    }
    const r = await TC.ask({ teacher: "Say it!", tzh: "把句子唸出來！", say: built, modelSay: sentence, zh: zh || "", keys, word: word || (keys && keys[0] && keys[0][0]) || "" });
    box.remove(); TC.hideTalk();
    return r;
  };
})();

/* =====================================================================
   Action Buddy (115.11.21, 低年級): after the child taps the right letter, a big cute 3D Ollie spins
   all the way round (360°) and does the action of the word — the child copies it. Touch only, no timing:
   it closes by itself after a few seconds, or when the child / teacher taps "做好了".
   Ollie is the original drawing from art.js, extruded into a thick 3D figure with stacked layers.
   ===================================================================== */
(function () {
  "use strict";
  const { h, sleep } = TC;
  const css = `
  .ab{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(70% 60% at 50% 45%,#2a5bb8,#0a1633 75%);animation:abIn .35s ease-out}
  @keyframes abIn{from{opacity:0}}
  .ab .stage{position:relative;width:min(46vh,40vw);height:min(52vh,46vw);perspective:120vh;margin-top:-6vh}
  .ab .stage.s3d{width:min(62vh,54vw);height:min(64vh,56vw);margin-top:-14vh}
  .ab .o3box{position:absolute;inset:0}
  .ab .s3d .props{inset:-4% -14%}
  .ab .floor{position:absolute;left:10%;right:10%;bottom:-3%;height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),transparent);animation:abShadow var(--sp,1s) ease-in-out infinite}
  .ab .spin{position:absolute;inset:0;transform-style:preserve-3d;animation:abSpin 6.4s cubic-bezier(.45,0,.2,1) both}
  .ab .act{position:absolute;inset:0;transform-style:preserve-3d;animation:var(--anim) var(--sp,1s) ease-in-out infinite}
  .ab .lay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;clip-path:inset(0 0 5% 0);backface-visibility:visible;pointer-events:none}
  @keyframes abSpin{0%{transform:rotateY(-360deg) scale(.4) translateY(30%)}26%{transform:rotateY(-40deg) scale(1.05)}36%{transform:rotateY(12deg) scale(1)}42%,62%{transform:rotateY(0) scale(1)}86%{transform:rotateY(360deg) scale(1.06)}92%,100%{transform:rotateY(360deg) scale(1)}}
  @keyframes abShadow{50%{transform:scale(.8);opacity:.6}}
  /* the actions */
  @keyframes abScrub{0%,100%{transform:rotateZ(-7deg) rotateY(-22deg)}50%{transform:rotateZ(7deg) rotateY(22deg)}}
  @keyframes abHop{0%,100%{transform:translateY(0) scaleY(1)}12%{transform:translateY(2%) scaleY(.9)}45%{transform:translateY(-18%) scaleY(1.05) rotateY(25deg)}80%{transform:translateY(0) scaleY(.94)}}
  @keyframes abStretch{0%,100%{transform:scaleY(.92) scaleX(1.05)}50%{transform:scaleY(1.12) scaleX(.94) translateY(-6%)}}
  @keyframes abClap{0%,100%{transform:scale(1) rotateY(0)}25%{transform:scale(1.08) rotateY(-30deg)}50%{transform:scale(.96)}75%{transform:scale(1.08) rotateY(30deg)}}
  @keyframes abNod{0%,100%{transform:rotateX(0) rotateY(-15deg)}50%{transform:rotateX(18deg) rotateY(15deg) translateY(4%)}}
  @keyframes abTwirl{0%{transform:rotateY(0)}100%{transform:rotateY(360deg)}}
  @keyframes abWipe{0%,100%{transform:translateX(-9%) rotateZ(-5deg) rotateX(14deg)}50%{transform:translateX(9%) rotateZ(5deg) rotateX(14deg)}}
  @keyframes abBrush{0%,100%{transform:translateX(-4%) rotateY(-12deg)}25%{transform:translateX(4%) rotateY(12deg)}50%{transform:translateX(-4%) rotateY(-12deg) translateY(-2%)}75%{transform:translateX(4%) rotateY(12deg)}}
  @keyframes abKnock{0%,40%,100%{transform:rotateX(0) translateZ(0)}12%,28%{transform:rotateX(-14deg) translateZ(6vh)}20%{transform:rotateX(0) translateZ(0)}}
  @keyframes abWalkIn{0%{transform:translateZ(-14vh) scale(.8) translateY(2%)}25%{transform:translateZ(-8vh) scale(.86) translateY(-3%)}50%{transform:translateZ(-2vh) scale(.94) translateY(2%)}75%{transform:translateZ(3vh) scale(1) translateY(-3%)}100%{transform:translateZ(6vh) scale(1.04)}}
  @keyframes abRun{0%,100%{transform:translateY(0) rotateZ(-6deg) rotateX(10deg)}25%{transform:translateY(-9%) rotateZ(0) rotateX(10deg)}50%{transform:translateY(0) rotateZ(6deg) rotateX(10deg)}75%{transform:translateY(-9%) rotateZ(0) rotateX(10deg)}}
  @keyframes abWalk{0%,100%{transform:translateX(-6%) rotateZ(-4deg) rotateY(-20deg)}50%{transform:translateX(6%) rotateZ(4deg) rotateY(20deg) translateY(-3%)}}
  @keyframes abDrink{0%,100%{transform:rotateX(0) translateY(0)}40%,70%{transform:rotateX(-24deg) translateY(-4%) rotateZ(-6deg)}}
  @keyframes abEat{0%,100%{transform:scaleY(1) scaleX(1)}20%{transform:scaleY(.86) scaleX(1.08)}40%{transform:scaleY(1.04) scaleX(.97)}60%{transform:scaleY(.86) scaleX(1.08)}80%{transform:scaleY(1.02)}}
  @keyframes abOuch{0%,100%{transform:rotateZ(0) translateY(0)}10%{transform:rotateZ(-9deg) translateY(-6%)}20%{transform:rotateZ(9deg)}30%{transform:rotateZ(-6deg)}40%,80%{transform:rotateZ(0) rotateX(20deg) translateY(5%) scaleY(.92)}}
  @keyframes abOpen{0%,100%{transform:scaleX(.9) rotateY(0)}50%{transform:scaleX(1.16) rotateY(0) translateY(-3%)}}
  @keyframes abFlick{0%,60%,100%{transform:rotateZ(0) translateY(0);filter:brightness(1)}20%{transform:rotateZ(12deg) translateY(-6%)}35%{transform:rotateZ(0);filter:brightness(1.6)}}
  @keyframes abRead{0%,100%{transform:rotateX(16deg) rotateY(-14deg) translateY(3%)}50%{transform:rotateX(16deg) rotateY(14deg) translateY(3%)}}
  @keyframes abIdea{0%,55%,100%{transform:translateY(0) scale(1)}20%{transform:translateY(-14%) scale(1.08) rotateZ(-6deg)}35%{transform:translateY(-14%) scale(1.1) rotateZ(6deg)}}
  @keyframes abListen{0%,100%{transform:rotateZ(0) rotateY(0)}30%,70%{transform:rotateZ(-14deg) rotateY(-30deg) translateX(-4%)}}
  @keyframes abThumb{0%,100%{transform:scale(1) rotateY(0)}30%{transform:scale(1.14) rotateY(-20deg) translateY(-5%)}60%{transform:scale(1.14) rotateY(20deg) translateY(-5%)}}
  @keyframes abBow{0%,100%{transform:rotateX(0) translateY(0)}35%,65%{transform:rotateX(34deg) translateY(8%)}}
  @keyframes abHug{0%,100%{transform:scaleX(1) scaleY(1)}40%{transform:scaleX(1.18) scaleY(.94) translateY(2%)}70%{transform:scaleX(.92) scaleY(1.04)}}
  @keyframes abWave{0%,100%{transform:rotateZ(-10deg) rotateY(-10deg)}50%{transform:rotateZ(10deg) rotateY(10deg)}}
  @keyframes abSleep{0%,100%{transform:rotateZ(-10deg) translateY(4%)}50%{transform:rotateZ(10deg) translateY(4%)}}
  .ab .hold{position:absolute;left:63%;top:47%;font-style:normal;font-size:min(10vh,8.5vw);line-height:1;pointer-events:none;filter:drop-shadow(0 .5rem .5rem rgba(0,0,0,.4))}
  .ab .hold span{display:inline-block;animation:abHold .9s ease-in-out infinite;transform-origin:30% 90%}
  @keyframes abHold{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg) translateY(-8%)}}
  .ab .props{position:absolute;inset:-10%;pointer-events:none}
  .ab .props i{position:absolute;font-style:normal;font-size:min(9vh,8vw);animation:abFloat 2.4s ease-in-out infinite;filter:drop-shadow(0 .6rem .6rem rgba(0,0,0,.35))}
  .ab .props i img,.ab .hold span img{display:block;width:1.15em;height:1.15em;object-fit:contain}
  @keyframes abFloat{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-14%) rotate(8deg)}}
  .ab .txt{position:absolute;left:0;right:0;bottom:7vh;text-align:center}
  .ab .w{font-size:min(11vh,9vw);font-weight:700;color:#fff;text-shadow:0 .5rem 0 #0a1633,0 0 3rem rgba(76,201,255,.8)}
  .ab .w b{color:var(--sun)}
  .ab .w.long{font-size:min(8.4vh,6.4vw)}
  .ab .txt.narrow{left:27rem;right:27rem}
  .ab .txt.narrow .w{white-space:nowrap}
  .ab .zh{font-size:min(4.4vh,3.6vw);color:var(--mint);font-weight:700;margin-top:.4rem}
  .ab .done{position:absolute;right:1.4rem;bottom:8.4rem;width:25rem;font-size:min(4.4vh,3.6vw);padding:1rem .6rem;border-radius:2rem;border:0;cursor:pointer;touch-action:manipulation;color:#063a2c;font-weight:700;
     background:linear-gradient(180deg,#7dffd8,#2ee6b6 55%,#14b88d);box-shadow:0 .6rem 0 #0b7a5c}
  .ab .done:active{transform:translateY(.4rem);box-shadow:0 .2rem 0 #0b7a5c}
  html.calm .ab .spin,html.calm .ab .act,html.calm .ab .props i,html.calm .ab .floor,html.calm .ab .hold span{animation:none}`;
  document.head.append(h("style", {}, css));

  // which action Ollie does for a word (the child copies it), and a few floating props.
  // A prop is an emoji, or "@name" = one of OUR OWN drawings (TC.ART, js/art.js). The teacher, 2026-12-10 (「有疑慮的自動都換」):
  // an emoji is drawn by each computer's own emoji font, and one newer than that font is an empty box — the bubbles, the
  // toothbrush and the window (Emoji 13–14) on EVERY Windows 10; the bandage, the standing person and the chair (12.0) before
  // Windows 10 1903 and on Android 9; the soap, the sponge and the tooth (11.0) on Android 8. So the pictures of these words
  // are our own drawings, and every emoji left here is from Emoji 5.0 (2017) or older (tools/audit_assets.py checks it; the
  // emoji themselves are not even written in this comment, so that the check can stay simple).
  // 115.11.21 (管理者要求): 低年級 actions must show the word itself, and the word must be easy.
  // answer word → [easy word shown to the child, Ollie's move, props, what to do (中文)]
  const ACT = {
    wash: ["wash", "abScrub", ["@tpr-soap", "@p-hands", "@tpr-soap"], "搓搓手，洗洗手！"], // (2026-12-12: the hands first are gate 4's "hands")
    hands: ["hands", "abScrub", ["@p-hands", "🙌", "@p-hands"], "伸出雙手，搓一搓！"],
    soap: ["wash", "abScrub", ["@p-hands", "@tpr-soap", "@p-hands"], "搓搓手，洗洗手！"],
    clean: ["clean", "abWipe", ["@tpr-cloth", "✨", "@tpr-cloth"], "拿抹布，擦擦桌子！"],
    table: ["table", "abWipe", ["@p-table", "@tpr-cloth", "✨"], "手放平，擦擦桌子！"], // (2026-12-12: the cloth first is gate 6's "clean"; gate 4's own card)
    brush: ["brush", "abBrush", ["@p-brush", "@p-teeth", "✨"], "拿牙刷，刷刷牙！"],
    teeth: ["teeth", "abBrush", ["@p-teeth", "@p-brush", "✨"], "張開嘴，刷刷牙齒！"],
    mask: ["mask", "abNod", ["😷", "✨", "😷"], "雙手遮住嘴巴，戴口罩！"],
    door: ["door", "abKnock", ["@p-door", "✊", "@p-door"], "叩叩叩，敲敲門！"], // (2026-12-12: 🚪 is gate 1's "come"; gate 4's own card)
    // (no "close" in this table: no question uses it, and a lone "Close." can be read as the adjective, "near", with an s —
    //  the measurement of 2026-12-08 could not show the two clips had the verb's z, so they were removed; see credits.html)
    in: ["in", "abWalkIn", ["🚪", "👣", "🏫"], "敲敲門，走進來！"],
    come: ["come", "abWalkIn", ["🚪", "👣", "🏫"], "招招手：進來吧！走進來！"],
    late: ["late", "abRun", ["⏰", "💨", "🏃"], "看手錶，原地快跑！"],
    hurry: ["hurry", "abRun", ["💨", "🏃", "💨"], "原地快快跑！"],
    run: ["run", "abRun", ["💨", "🏃", "💨"], "原地快快跑！"],
    walk: ["walk", "abWalk", ["👣", "🚶", "👣"], "慢慢走，不要跑！"],
    go: ["go", "abWalk", ["🚻", "👣", "✋"], "舉手，再慢慢走出去！"],
    restroom: ["go", "abWalk", ["🚻", "👣", "✋"], "舉手，再慢慢走出去！"],
    water: ["water", "abDrink", ["💧", "🥤", "💧"], "拿杯子，咕嚕咕嚕喝水！"],
    drink: ["drink", "abDrink", ["🥤", "💧", "🥤"], "拿杯子，咕嚕咕嚕喝！"],
    lunchbox: ["lunch", "abEat", ["🍱", "🥢", "🍱"], "打開便當，大口吃飯！"],
    lunch: ["lunch", "abEat", ["🍱", "🥢", "🍱"], "打開便當，大口吃飯！"],
    eat: ["eat", "abEat", ["🍱", "🥢", "🍙"], "大口吃，嚼嚼嚼！"],
    hurt: ["hurt", "abOuch", ["@rq-bandage", "💥", "@rq-bandage"], "摸摸膝蓋：好痛喔！"],
    nurse: ["nurse", "abOuch", ["@p-nurse", "@rq-bandage", "@p-nurse"], "貼 OK 繃，護理師幫你！"], // (2026-12-12: the bandage first is gate 1's "hurt")
    rest: ["rest", "abSleep", ["💤", "🌙", "💤"], "趴下來，閉上眼睛休息！"],
    break: ["break", "abStretch", ["☕", "✨", "☕"], "伸伸懶腰，休息一下！"], // (2026-12-12: no longer the sleep of "rest")
    sleep: ["sleep", "abSleep", ["💤", "🌙", "💤"], "雙手合起放臉旁，睡覺！"],
    quiet: ["quiet", "abNod", ["🤫", "✨", "🤫"], "手指放嘴巴前：噓——安靜！"],
    wake: ["wake", "abStretch", ["☀️", "⏰", "☀️"], "張開眼睛，伸個大懶腰！"],
    everyone: ["everyone", "abHug", ["🤗", "👫", "🤗"], "張開雙手，抱抱大家！"],
    window: ["window", "abOpen", ["@p-window", "🌤️", "@p-window"], "雙手往旁邊推，打開窗戶！"],
    open: ["open", "abOpen", ["@p-window", "✨", "🚪"], "雙手往旁邊推開！"],
    light: ["light", "abFlick", ["@p-light", "✨", "@p-light"], "伸手按開關，開燈！"], // (2026-12-12: 💡 is gate 1's "idea"; gate 4's own card)
    fan: ["fan", "abTwirl", ["🌀", "💨", "🌀"], "手臂轉圈圈，像電風扇！"],
    book: ["book", "abRead", ["📖", "✨", "📚"], "雙手打開書本，看書！"],
    idea: ["idea", "abIdea", ["💡", "✨", "💡"], "手指頭頂，叮！想到了！"],
    look: ["look", "abListen", ["👀", "🖼️", "👀"], "手指著圖片，仔細看！"],
    picture: ["picture", "abListen", ["🖼️", "👀", "🖼️"], "手指著圖片，仔細看！"],
    great: ["great", "abThumb", ["🏆", "👍", "🏆"], "比個讚：做得太棒了！"], // (2026-12-12: not the same picture row as "good")
    listen: ["listen", "abListen", ["👂", "🎵", "👂"], "手放耳朵旁，仔細聽！"],
    listening: ["listen", "abListen", ["👂", "🎵", "👂"], "手放耳朵旁，仔細聽！"],
    done: ["done", "abThumb", ["🎉", "👍", "🎉"], "比一個讚：我做好了！"],
    okay: ["okay", "abThumb", ["👌", "✨", "👌"], "比 OK 的手勢！"],
    sure: ["sure", "abNod", ["🙆", "😊", "🙆"], "點點頭，雙手在頭上比個圈：好呀！"], // (2026-12-12: not the same as "yes")
    good: ["good", "abThumb", ["👍", "🌟", "👍"], "比兩個讚：好棒！"],
    please: ["please", "abBow", ["😊", "🙏", "😊"], "雙手合十：拜託～"], // (2026-12-12: not the same picture row as "thank you")
    welcome: ["welcome", "abHug", ["🤗", "💖", "🤗"], "張開雙手，歡迎你！"],
    goodbye: ["goodbye", "abWave", ["👋", "💖", "👋"], "揮揮手，說再見！"],
    bye: ["bye", "abWave", ["👋", "😊", "👋"], "揮揮手：Bye！"],
    hello: ["hello", "abWave", ["👋", "😊", "👋"], "揮揮手，打招呼！"],
    hi: ["hi", "abWave", ["😃", "👋", "😃"], "揮揮手，打招呼！"], // (2026-12-12: not the same picture row as "bye")
    sorry: ["sorry", "abBow", ["🙇", "💖", "🙇"], "鞠個躬：對不起！"],
    thank: ["thank you", "abBow", ["🙏", "💖", "🙏"], "鞠個躬：謝謝！"],
    help: ["help", "abHug", ["🤕", "🤝", "🤕"], "伸出手，幫幫忙！"], // (2026-12-12: 🤝💖🤝 is the Final Gate's "friend"; gate 6: a friend is hurt)
    course: ["sure", "abNod", ["👍", "😊", "👍"], "用力點點頭：好呀！"],
    class: ["goodbye", "abWave", ["👋", "🔔", "👋"], "下課了！揮揮手說再見！"],
    see: ["goodbye", "abWave", ["👋", "💖", "👋"], "揮揮手，下次見！"],
    nice: ["happy", "abClap", ["😊", "☀️", "😊"], "笑一個，拍拍手！"],
    happy: ["happy", "abClap", ["😊", "👏", "😊"], "笑一個，拍拍手！"],
    job: ["good", "abThumb", ["👍", "🌟", "👍"], "比兩個讚：好棒！"],
    thanks: ["thank you", "abBow", ["🙏", "💖", "🙏"], "鞠個躬：謝謝！"],
    // booklet units (1)–(3): greetings and the commands of every lesson
    morning: ["morning", "abWave", ["🌅", "👋", "🌅"], "揮揮手說早安！"], // (2026-12-12: the sun of "day" was beside two letters)
    yes: ["yes", "abNod", ["⭕", "😊", "⭕"], "用力點點頭：Yes！"], // (2026-12-12: gate 2 showed 👍 beside three letters)
    fun: ["fun", "abHop", ["🏀", "🎉", "🏀"], "開心地跳一跳！"],
    stand: ["stand", "abStretch", ["@pose-stand", "⬆️", "@pose-stand"], "起立，站得直直的！"],
    attention: ["attention", "abStretch", ["@pose-stand", "✨", "@pose-stand"], "立正，雙手貼好，站直！"],
    sit: ["sit", "abNod", ["@pose-sit", "⬇️", "@pose-sit"], "坐下，坐得好好的！"],
    bow: ["bow", "abBow", ["🙇", "✨", "🙇"], "敬禮，彎彎腰！"],
    clap: ["clap", "abClap", ["👏", "✨", "👏"], "拍拍手！"],
    raise: ["raise", "abStretch", ["✋", "⬆️", "✋"], "把手舉高高！"],
    down: ["down", "abNod", ["⬇️", "🙌", "⬇️"], "把手放下來！"],
    // 2026-12-08 (題目不能重複): the easy words that js/content.js names with "low" — no letter twice in a gate, no word twice in the game
    me: ["me", "abStretch", ["🙋", "💖", "🙋"], "舉起手：我來幫忙！"],
    friend: ["friend", "abHug", ["🤝", "💖", "🤝"], "和旁邊的好朋友握握手！"], // the Final Gate: "We are friends!"
    no: ["no", "abWave", ["🙅", "✋", "🙅"], "搖搖手：No！"],
    ready: ["ready", "abHop", ["🏁", "💪", "🏁"], "握拳準備：Ready！"],
    two: ["two", "abStretch", ["✌️", "2️⃣", "✌️"], "舉起手，比出兩根手指：2！"],
    afternoon: ["afternoon", "abWave", ["🌤️", "👋", "🌤️"], "揮揮手說午安！"],
    spoon: ["spoon", "abEat", ["🥄", "🍚", "🥄"], "拿湯匙，舀一口吃！"],
    eyes: ["eyes", "abListen", ["😉", "👀", "😉"], "指指眼睛，眨一眨！"],
    today: ["today", "abBow", ["📅", "☀️", "📅"], "指指地上：就是今天！"],
    one: ["one", "abIdea", ["☝️", "1️⃣", "☝️"], "比出一根手指：1！"],
    check: ["check", "abIdea", ["✅", "📝", "✅"], "用手指在空中打個勾！"],
    yeah: ["yeah", "abHop", ["🙌", "🎉", "🙌"], "雙手舉高：Yeah！"],
    awesome: ["awesome", "abHop", ["🌟", "🎉", "🌟"], "跳起來：太厲害了！"],
    // 2026-12-12 (題目不能一樣、只能用小冊子的字): "excellent" — booklet (5)-1..3, a gift-box word of gate 3
    excellent: ["excellent", "abThumb", ["💯", "✨", "💯"], "比個讚：太優秀了！"],
    up: ["up", "abHop", ["⬆️", "🙌", "⬆️"], "雙手往上舉高高！"],
    play: ["play", "abHop", ["⚽", "🎉", "⚽"], "開心跳一跳，去玩囉！"],
    story: ["story", "abRead", ["📖", "✨", "📖"], "雙手打開，像翻開故事書！"],
    day: ["day", "abStretch", ["☀️", "🌈", "☀️"], "雙手畫個大太陽！"],
    you: ["you", "abListen", ["👉", "😊", "👈"], "伸出手，比比旁邊的好朋友：You！"] // gate 6's last page: "See YOU next time."
  };
  const DEF = ["happy", "abClap", ["👏", "⭐", "👏"], "拍拍手！"];
  /** 低年級: the easy word + action for an answer word (unknown words fall back to the word + clapping) */
  TC.lowAction = function (word) {
    const k = String(word || "").toLowerCase().trim();
    const a = ACT[k] || ACT[k.replace(/s$/, "")] || null;
    return a ? { w: a[0], anim: a[1], props: a[2], zh: a[3] } : { w: k, anim: DEF[1], props: DEF[2], zh: DEF[3] };
  };
  TC.lowActionKnown = (word) => !!ACT[String(word || "").toLowerCase().trim()];
  TC.lowActionWords = () => Object.keys(ACT); // for the tests
  /** a prop as a node: one of our own drawings ("@name") as a picture of the size of an emoji (1.15em, the style of its
      place), or the emoji as text. TC.propHTML: the same as HTML (the question bar writes its line as HTML). */
  const ownPic = (p) => typeof p === "string" && p.charAt(0) === "@";
  TC.propNode = (p) => { if (!ownPic(p)) return document.createTextNode(String(p)); const i = new Image(); i.src = TC.art(p.slice(1)); i.className = "own-pic"; i.alt = ""; i.draggable = false; return i; };
  TC.propHTML = (p) => ownPic(p) ? `<img class="own-pic" src="${TC.art(p.slice(1))}" alt="" draggable="false">` : String(p).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* opt (the extra games, 2026-12-13 — gate 3's commands are whole lines, not easy words): say = the line Ollie says
     ("Stand up!"; without it the easy word, "Sorry!") · title = what is shown big · zh · action = his 3D action
     (js/ollie3d.js) · props = the three pictures round him · ms = how long the screen stays */
  TC.actionBuddy = function (word, opt = {}) {
    return new Promise((resolve) => {
      if (!TC.art || TC.cutOff) { resolve(); return; } // (TC.cutOff: a 30-second visit is over — js/core.js TC.cutAll)
      const A = TC.lowAction(word), anim = A.anim, props = opt.props || A.props; word = A.w;
      const use3d = !!(TC.O3 && TC.O3.supported()); // the real 3D Ollie (js/ollie3d.js); the stacked picture below is only the fallback
      const src = TC.art("ollie"), N = use3d ? 0 : 26, act = h("div", { class: "act", style: `--anim:${anim};--sp:${anim === "abTwirl" ? "2.4s" : anim === "abSleep" || anim === "abWalkIn" ? "1.8s" : anim === "abRun" || anim === "abBrush" ? ".7s" : anim === "abKnock" || anim === "abBow" || anim === "abOuch" ? "1.6s" : "1.1s"}` });
      // a thick, solid-looking 3D Ollie: layers stacked in depth, the inner ones darker (the sides)
      for (let i = 0; i < N; i++) {
        const z = (i - (N - 1) / 2) * 0.32, edge = i === 0 || i === N - 1;
        const im = h("img", { class: "lay", src, alt: edge ? "Ollie" : "", draggable: "false" });
        im.style.transform = `translateZ(${z}vh)` + (i === 0 ? " rotateY(180deg)" : "");
        if (!edge) im.style.filter = `brightness(${0.55 + 0.25 * Math.sin((i / N) * Math.PI)}) saturate(1.2)`;
        act.append(im);
      }
      // the thing Ollie holds for this word (cup, toothbrush, waving hand…), in front of him so it turns with him
      if (!use3d) act.append(h("i", { class: "hold", "aria-hidden": "true", style: "transform:translateZ(4.6vh)" }, h("span", {}, TC.propNode(props[0]))));
      const spin = use3d ? h("div", { class: "o3box" }) : h("div", { class: "spin" }, act);
      const P = h("div", { class: "props" }, ...props.map((p, i) => h("i", { style: `left:${[2, 44, 86][i]}%;top:${[12, -6, 18][i]}%;animation-delay:${-i * 0.6}s` }, TC.propNode(p))));
      const W = String(word || ""), T = String(opt.title || "");
      const done = h("button", { class: "done zh", type: "button" }, "做好了 ✓");
      const ov = h("div", { class: "ab", role: "dialog", "aria-label": "跟著歐力做動作" },
        h("div", { class: "stage" + (use3d ? " s3d" : "") }, use3d ? null : h("div", { class: "floor" }), spin, P),
        h("div", { class: "txt" }, h("div", { class: "w" + (T.length > 14 ? " long" : "") }, h("b", {}, (T || W).slice(0, 1).toUpperCase()), T ? T.slice(1) : W.slice(1) + "!"), h("div", { class: "zh" }, "🙌 " + (opt.zh || A.zh))),
        done);
      let closed = false, t = 0; const timed = () => !(TC.deckOn && TC.deckOn()); // 每人 3 題: no time limit
      const key = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
      let o3c = null;
      const sayIt = () => (!TC.speak ? null : opt.say ? TC.speak(opt.say).catch(() => {}) : TC.speak(W.charAt(0).toUpperCase() + W.slice(1) + "!", { human: W.toLowerCase() }).catch(() => {}));
      // 🔊 聽示範 on this screen: Ollie says the word once more (he keeps doing the action) and the screen stays a little longer
      const undoDemo = TC.setDemo ? TC.setDemo(() => { if (closed || (TC.isQuiet && TC.isQuiet())) return; clearTimeout(t); if (timed()) t = setTimeout(close, opt.ms || 8000); sayIt(); }) : () => {};
      const close = () => { if (closed) return; closed = true; clearTimeout(t); undoDemo(); if (TC._abClose === close) TC._abClose = null; window.removeEventListener("keydown", key, true); if (o3c) o3c.destroy(); ov.remove(); resolve(); };
      TC._abClose = close; // ⏭ 跳過 ends the question and closes this screen with it
      window.addEventListener("keydown", key, true); // Enter / Space = 做好了 (the game underneath waits)
      done.onclick = () => { TC.ac(); TC.sfx && TC.sfx("pop"); close(); };
      ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
      document.body.append(ov);
      // a whole command ("Please listen carefully.") stays on one line, clear of 做好了 ✓ and 🔊 / ⏭ in the corner: it is
      // written between them and gets smaller until it fits
      if (T) { const tx = ov.querySelector(".txt"), wEl = ov.querySelector(".w"); tx.classList.add("narrow");
        let f = parseFloat(getComputedStyle(wEl).fontSize); const min = f * 0.4;
        while (wEl.scrollWidth > tx.clientWidth + 1 && f > min) { f *= 0.94; wEl.style.fontSize = f.toFixed(1) + "px"; } }
      // Ollie turns a full 360° when he comes in and again every few seconds; a finger can spin him too
      if (use3d) o3c = TC.O3.mount(spin, { action: opt.action || TC.O3.forWord(word), spin: "auto", every: 3.4 });
      TC.sfx && TC.sfx("levelup"); TC.confetti && TC.confetti(90);
      sayIt();
      if (timed()) t = setTimeout(close, opt.ms || 8000); // 每人 3 題 (no clock): stays until 做好了 ✓ (the teacher, 2026-12-18)
    });
  };
})();

/* =====================================================================
   Extra games — 六分鐘還沒到，畫面不停 (the teacher, 2026-12-13)
   (Since 2026-12-16 a visit is 30 seconds by default — 「每關30秒」 — and a 30-second visit has NO review games; they come with
   a long clock of ⚙ 每關時間, such as 6 分鐘.)
   「想辦法設計到每一個關卡都要到操作到六分鐘才可以停止。如果六分鐘還沒有到，就繼續出題目…整個畫面就不要停，不需要提早結束。」
   「遊戲方式可以變化…其他的題目可以再想想怎麼設計加進來，讓它達到六分鐘。但是原則就是要非常簡單，不要現場練不出來。就算他練不出來，
     也要有一個機制來處理…現場有家長才不會尷尬…題目的範圍不能超過手冊的範圍。」

   The booklet has no further line that is new to the whole game (see "Nothing is asked twice" in CLAUDE.md), and a question
   is never asked a second time. So when the gate's own list, its word puzzle and its gift boxes are done and the clock still
   has time, the visit goes on with other GAMES on this gate's OWN lines and words — never a line of another gate, never a
   new clip, and nothing a child can get stuck in:

     tap    🎧 Listen & Tap 聽一聽，點一點   Ollie says a line (no subtitle); three cards with a picture and the words; the
                                            children tap the one they heard. A wrong card shakes and drops out; after 8 s one
                                            wrong card leaves by itself, after 15 s the other, and the right one waves.
                                            低年級: the easy word and its picture · 中／高年級: the whole sentence.
     build  🧩 Sentence Builder 句子拼拼看   中／高年級: a line of this gate with three to five words; when the cards are in
                                            order Ollie reads it (no "Say it!" question).
     act    🙌 Do it with Ollie 跟歐力做動作  中／高年級: Ollie says the easy word of a line (gate 3: the whole command) and does
                                            the action; everybody copies him. Nobody can be wrong.
     abc    the letter question of 低年級     a big ↔ small letter this gate has NOT asked — only the letter, no word.

   They come in turns (three listening games, then the others), the lines the children have just met first; every game adds
   a star. TC.extraRound starts a game only while it still fits before the scratch card, so the stamp is up about
   TC.PACE.STAMP seconds before the time ends. When a very fast group has played every game of the gate, they start again in
   a new order — the screen never stands still before the time is up.
   Every screen has the teacher's way out: Enter / ⏭ 跳過 solves it, 🔊 聽示範 shows it (TC.pending, TC.setDemo).
   Not without the clock (⚙ 不計時, quick mode) and not after ⏩ 現在收尾.  ?xr=<n> plays n of them without the clock (tests).
   ===================================================================== */
(function () {
  "use strict";
  const { h, sleep } = TC;
  const css = `
  .xr{position:fixed;left:50%;top:8.4rem;transform:translateX(-50%);z-index:30;width:min(106rem,94vw);background:rgba(10,22,51,.92);backdrop-filter:blur(10px);
      border:3px solid var(--gate);border-radius:2.2rem;padding:1.1rem 1.8rem 1.4rem;text-align:center;box-shadow:0 1.6rem 4rem rgba(0,0,0,.5);animation:xrIn .45s cubic-bezier(.2,1.4,.4,1)}
  @keyframes xrIn{from{transform:translate(-50%,-30%) scale(.8);opacity:0}}
  .xr h3{margin:0;font-size:3rem;line-height:1.2;display:flex;align-items:center;justify-content:center;gap:1rem}
  .xr .xr-sub{font-size:1.9rem;line-height:1.3;color:var(--ink2);margin:.2rem 0 .8rem}
  .xr .xr-again{font:inherit;font-size:2rem;font-weight:700;line-height:1.2;border:0;border-radius:99px;padding:.45rem 1.5rem;margin-left:1rem;cursor:pointer;touch-action:manipulation;color:#0a1633;
      background:linear-gradient(180deg,#fff7d6,#ffd96b);box-shadow:0 .4rem 0 #e0a21a}
  .xr .xr-again:active{transform:translateY(.3rem);box-shadow:0 .1rem 0 #e0a21a}
  .xr .xr-again[disabled]{visibility:hidden}
  .xr .xr-row{display:flex;justify-content:center;align-items:stretch;gap:2.2rem}
  .xr .xr-card{position:relative;flex:1 1 0;max-width:31rem;min-width:0;display:flex;flex-direction:column;align-items:center;gap:.4rem;border:0;border-radius:2rem;padding:1rem 1rem 1.1rem;
      cursor:pointer;touch-action:manipulation;font:inherit;color:#0a1633;background:linear-gradient(180deg,#fff,#e3eaff);box-shadow:0 .7rem 0 #8fa2ff,0 1.2rem 2rem rgba(0,0,0,.4);
      transition:opacity .35s,filter .35s}
  .xr .xr-pic{height:16rem;width:100%;display:grid;place-items:center;font-size:10.5rem;line-height:1}
  .xr .xr-pic img{display:block;max-width:100%;height:16rem;object-fit:contain;pointer-events:none}
  .xr .xr-txt{flex:1;width:100%;display:grid;place-items:center;font-size:2.7rem;font-weight:700;line-height:1.15;min-height:2.35em}
  .xr.low .xr-txt{font-size:4.4rem;min-height:1.2em}
  .xr .xr-card.bad{animation:xrShake .45s}
  .xr .xr-card.gone{opacity:.16;filter:grayscale(1);pointer-events:none;box-shadow:none}
  .xr .xr-card.hint{animation:xrHint 1.1s ease-in-out infinite}
  .xr .xr-card.ok{background:linear-gradient(180deg,#f1fff9,#a9f3d8);box-shadow:0 .7rem 0 #17a884,0 0 0 .5rem #2ee6b6,0 1.2rem 2rem rgba(0,0,0,.4)}
  .xr .xr-hand{position:absolute;right:-.4rem;bottom:-1.4rem;font-size:5rem;line-height:1;pointer-events:none;animation:xrHand .9s ease-in-out infinite}
  @keyframes xrShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-1rem) rotate(-2deg)}50%{transform:translateX(.9rem) rotate(2deg)}80%{transform:translateX(-.5rem)}}
  @keyframes xrHint{0%,100%{filter:brightness(1) drop-shadow(0 0 0 #ffd23d);transform:scale(1)}50%{filter:brightness(1.1) drop-shadow(0 0 1.6rem #ffd23d);transform:scale(1.05)}}
  @keyframes xrHand{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-1.1rem) rotate(4deg)}}
  .xr .xr-res{min-height:6.6rem;margin-top:1rem;font-size:3.6rem;font-weight:700;line-height:1.1;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .xr .xr-res .xr-zh{font-size:2rem;color:var(--mint);font-weight:700;margin-top:.3rem}
  .xr .xr-res.in>*{animation:xrPop .45s cubic-bezier(.2,1.5,.4,1)}
  @keyframes xrPop{from{transform:scale(.5);opacity:0}}
  html.calm .xr,html.calm .xr .xr-card.hint,html.calm .xr .xr-hand,html.calm .xr .xr-card.bad,html.calm .xr .xr-res.in>*{animation:none}
  html.calm .xr .xr-card.hint{outline:.6rem solid #ffd23d}`;
  document.head.append(h("style", {}, css));

  const shuffle = TC.shuffle, P = TC.pace;
  /** the visit's time is up: the scratch card and the stamp are due (only with the clock) */
  const timeUp = () => P.on && P.left() < P.rest();
  TC.extraTimeUp = timeUp;
  const capW = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  const firstWord = (t) => (String(t || "").toLowerCase().replace(/[’‘]/g, "'").match(/[a-z']+/) || [""])[0];
  const content = () => window.TC_CONTENT || {};
  const gateOf = (gate) => (content().gates || {})[gate] || {};
  /* a picture: one of our own drawings ("@name", js/art.js and the gate's own script) or an emoji as text */
  const hasArt = (n) => !!(n && TC.ART && TC.ART[n]);
  const picNode = (p) => {
    if (typeof p === "string" && p.charAt(0) === "@") { const n = p.slice(1); if (!hasArt(n)) return document.createTextNode(""); const i = new Image(); i.src = TC.art(n); i.alt = ""; i.draggable = false; return i; }
    return document.createTextNode(String(p || ""));
  };
  /* gate 3 has no picture of its own for a command: the child figures of js/art.js, or an emoji of Emoji 1.0
     ("Attention!" would show the same figure as "Stand up!", and hands that go DOWN are hard to see in one still picture:
     these two commands have no listening card — they are in the action game) */
  const TPR_PIC = { stand: "@pose-stand", sit: "@pose-sit", clap: "@pose-clap", raise: "@pose-raise", bow: "🙇", look: "👀", listen: "👂", walk: "🚶", open: "📖", close: "📕" };
  /* gate 4: the sentence its game shows for a word ("They're hands.", "It's a window.") — the same rule as js/games/g4-monster.js */
  const itIs = (w) => (/^(teeth|hands)$/.test(w) ? "They're " + w + "." : "It's " + (/^(water)$/.test(w) ? "" : /^[aeiou]/.test(w) ? "an " : "a ") + w + ".");
  /* gate 4 asks ONE picture of each monster (`ask`) and the bonus pictures (the only word of their letter); the other
     pictures are words of other gates (water, teeth, lunchbox, drink, brush) and are never asked here */
  const askedWords = (G) => (G.words || []).filter((x) => x.ask || G.words.filter((y) => y.L === x.L).length < 2);
  /* the rows of a gate that carry a sentence the child says */
  const rowsOf = (G) => (G.key === "rescue" ? G.scenes : G.key === "talk" ? (G.qa || []).concat(G.finale ? [G.finale] : []) : G.key === "chant" ? G.lines : G.key === "story" ? G.pages : []) || [];

  /** the listening cards of a gate: what Ollie says (`say`), what the card shows (`text`, `pic`), the line of the gate it
      belongs to (`src`: was it asked in this visit?) and whose voice says it (`who`) */
  function cardsOf(gate, lv) {
    const C = content(), G = gateOf(gate), out = [];
    const art = (n) => (hasArt(n) ? "@" + n : "");
    const lowCard = (k, src) => { const a = TC.lowAction(k); return { key: a.w, say: capW(a.w) + "!", human: a.w, text: a.w, zh: "🙌 " + a.zh, pic: a.props[0], who: "host", src }; };
    if (G.key === "tpr") {
      // 低年級: Ollie says the command, the children find its picture. 中／高年級 have no listening cards in gate 3: there Ollie
      // says the command and everybody DOES it (the action game) — the other way round from their own game, "You say"
      if (lv === 1) (G.actions || []).forEach((x) => { if (TPR_PIC[x.id]) out.push({ key: x.say, say: x.say, text: x.w, zh: x.zh, pic: TPR_PIC[x.id], who: "host", src: x.say }); });
      return out;
    }
    if (G.key === "monster") {
      askedWords(G).forEach((x) => { const s = itIs(x.w);
        out.push(lv === 1 ? { key: x.w, say: capW(x.w) + "!", human: x.w, text: x.w, zh: x.zh, pic: art(x.img), who: "host", src: s } : { key: s, say: s, text: x.w, zh: x.zh, pic: art(x.img), who: "model", src: s }); });
      return out;
    }
    rowsOf(G).forEach((x) => {
      if (lv === 1) { if (x.low) out.push(lowCard(x.low, x.say)); }
      else out.push({ key: x.say, say: x.say, text: x.say, zh: x.zh || "", pic: art(G.key === "chant" ? "chant-" + x.move : x.img), who: "model", src: x.say });
    });
    if (lv === 1) ((C.boxes || {})[gate] || []).forEach((b) => { if (b.low) out.push(lowCard(b.low, b.text)); });
    return out;
  }
  /** 中／高年級: the lines of a gate that make a good word-order game — three to five words */
  function buildLines(gate) {
    const G = gateOf(gate);
    const rows = G.key === "tpr" ? (G.actions || []).concat(G.wake ? [G.wake] : []) : G.key === "story" ? rowsOf(G).concat(G.ending ? [G.ending] : []) : G.key === "monster" ? [] : rowsOf(G);
    return rows.filter((x) => { const n = String(x.say || "").trim().split(/\s+/).length; return n >= 3 && n <= 5; }).map((x) => ({ say: x.say, zh: x.zh || "" }));
  }
  /** 中／高年級: what Ollie says and does in the action game */
  function actItems(gate) {
    const G = gateOf(gate), out = [];
    if (G.key === "tpr") return (G.actions || []).map((x) => ({ key: x.say, word: x.w, src: x.say, say: x.say,
      opt: Object.assign({ say: x.say, title: x.say, zh: x.zh, action: x.id }, TPR_PIC[x.id] ? { props: [TPR_PIC[x.id], "✨", TPR_PIC[x.id]] } : {}) }));
    if (G.key === "monster") return askedWords(G).map((x) => ({ key: x.w, word: x.w, src: itIs(x.w), say: capW(x.w) + "!" }));
    rowsOf(G).forEach((x) => { if (!x.low) return; const w = TC.lowAction(x.low).w; if (!out.some((y) => y.key === w)) out.push({ key: w, word: x.low, src: x.say, say: capW(w) + "!" }); });
    return out;
  }
  /** 低年級: the letters this gate has not asked (rule D of js/content.js: inside a gate no letter twice) */
  function freeLetters(gate) {
    const C = content(), G = gateOf(gate), used = new Set();
    rowsOf(G).concat((C.boxes || {})[gate] || []).forEach((x) => { if (x.low) used.add(TC.lowAction(x.low).w.charAt(0).toUpperCase()); });
    if (G.key === "monster") (G.words || []).forEach((x) => used.add(x.w.charAt(0).toUpperCase()));
    return "ABCDEFGHIJKLMNOPRSTUVWY".split("").filter((c) => !used.has(c)); // the letters of TC.ask (js/core.js)
  }
  /** the games of a gate for this level, in the order they are played: three listening games, then the others, and so on.
      In every kind the lines the children have just been asked come first (TC.pace.said). */
  function makeDeck(gate, lv) {
    const G = gateOf(gate), said = P.said || [];
    const seen = (src, low) => said.some((s) => (src && s.say === src) || (low && s.low === low));
    const first = (list, f) => { const A = shuffle(list); return A.filter(f).concat(A.filter((x) => !f(x))); };
    const cards = cardsOf(gate, lv), F = {};
    F.tap = first(cards, (c) => seen(c.src, lv === 1 ? c.key : "")).map((c) => ({ form: "tap", key: c.key, say: c.say, card: c, cards }));
    let plan;
    if (lv === 1) {
      F.abc = shuffle(freeLetters(gate)).map((L) => ({ form: "abc", key: L, say: "", letter: L }));
      plan = [["tap", 3], ["abc", 2]];
    } else {
      F.build = first(buildLines(gate), (x) => seen(x.say)).map((x) => ({ form: "build", key: x.say, say: x.say, zh: x.zh }));
      F.act = first(actItems(gate), (x) => seen(x.src)).map((x) => Object.assign({ form: "act" }, x));
      plan = G.key === "tpr" ? [["act", 3], ["build", 1]] : [["tap", 3], ["build", 1], ["act", 2]];
    }
    // the games take turns; of each kind the next one is a line that no game of this deck has used yet (so "May I come in?"
    // is not a listening card and then at once the word-order game) — only when every line is used do lines come back
    const deck = [], usedSrc = new Set(), srcOf = (it) => (it.card ? it.card.src : it.src || (it.form === "build" ? it.key : ""));
    const take = (L) => { if (!L || !L.length) return null; let k = L.findIndex((it) => !srcOf(it) || !usedSrc.has(srcOf(it))); if (k < 0) k = 0; const it = L.splice(k, 1)[0]; if (srcOf(it)) usedSrc.add(srcOf(it)); return it; };
    for (let any = true; any;) { any = false; plan.forEach(([f, n]) => { for (let k = 0; k < n; k++) { const it = take(F[f]); if (it) { deck.push(it); any = true; } } }); }
    return deck;
  }
  TC.extraDeck = makeDeck; // for the tests

  /** the two other cards beside the right one: other pictures, other words — and, where the gate has enough of them, not
      the same first word (低年級: first letter) as the right card, so the ear can tell them apart at once */
  function pick3(card, all, lv) {
    const fw = firstWord(card.text), other = (c) => c !== card && c.key !== card.key && c.text !== card.text && (!c.pic || c.pic !== card.pic);
    let pool = shuffle(all.filter(other));
    const far = pool.filter((c) => (lv === 1 ? firstWord(c.text).charAt(0) !== fw.charAt(0) : firstWord(c.text) !== fw));
    if (far.length >= 2) pool = far;
    const picks = [];
    pool.forEach((c) => { if (picks.length < 2 && !picks.some((q) => q.text === c.text || (q.pic && q.pic === c.pic))) picks.push(c); });
    return shuffle([card].concat(picks));
  }

  /** 🎧 Listen & Tap: Ollie says a line, the children tap its card. Resolves when the card is found (or shown). */
  function listenTap(it, api, lv) {
    return new Promise((resolve) => {
      const card = it.card, opts = pick3(card, it.cards, lv), els = new Map();
      const row = h("div", { class: "xr-row" }), res = h("div", { class: "xr-res" }), sub = h("div", { class: "xr-sub zh" }, lv === 1 ? "歐力說的是哪一個？用手指點一點！" : "歐力說的是哪一句？用手指點一點！");
      const again = h("button", { class: "xr-again zh", type: "button" }, "🔁 再聽一次");
      const box = h("div", { class: "xr" + (lv === 1 ? " low" : ""), role: "group", "aria-label": "聽一聽，點一點", "data-toys-clear": "" },
        h("h3", {}, "🎧 Listen & Tap", h("span", { class: "zh" }, "聽一聽，點一點"), again), sub, row, res);
      // the line is only heard (no subtitle): in the voice that says it in the gate's own game
      const voice = card.who === "model" ? { voice: TC.voiceOf("model") } : {}, human = card.human ? { human: card.human } : {};
      const say = () => TC.speak(card.say, Object.assign({ noCap: true }, human, voice));
      let solved = false, showing = false, wrong = 0, t1 = 0, t2 = 0, poll = 0, undoDemo = () => {};
      const drop = (c) => { const b = els.get(c); if (b && !b.classList.contains("gone")) { b.classList.remove("bad"); b.classList.add("gone"); b.disabled = true; } };
      const wave = () => { const b = els.get(card); if (b && !b.classList.contains("hint")) { b.classList.add("hint"); b.append(h("span", { class: "xr-hand", "aria-hidden": "true" }, "👆")); } };
      const byTeacher = () => solve("teacher"); // Enter / ⏭ 跳過
      const stop = () => { clearTimeout(t1); clearTimeout(t2); clearInterval(poll); undoDemo(); if (TC.pending === byTeacher) TC.pending = null; };
      const leave = (r) => { stop(); box.remove(); resolve(r); };
      async function solve(by) {
        if (solved) return; solved = true; stop();
        if (api && api.aborted) return leave({ ok: false });
        const b = els.get(card);
        opts.forEach((c) => { if (c !== card) drop(c); });
        b.classList.remove("hint"); b.classList.add("ok"); { const hd = b.querySelector(".xr-hand"); if (hd) hd.remove(); }
        again.disabled = true;
        TC.sfx("ding"); if (TC.fx) TC.fx.star(b);
        TC.countTurn(by === "kid" && !wrong ? 3 : 2);
        // the line once more, now to read: big, with the Chinese — and Ollie says it again (everybody may say it with him)
        res.append(h("div", { "data-say": card.say, "data-who": card.who === "model" ? "model" : "" }, card.say), h("div", { class: "xr-zh zh" }, card.zh || "")); res.classList.add("in");
        sub.textContent = lv === 1 ? "答對了！跟歐力說一次！" : "答對了！跟歐力念一次！";
        const undo = TC.setDemo(() => { if (!TC.isQuiet()) TC.speak(card.say, Object.assign({}, human, voice)); }); // 🔊 聽示範 now: the line once more
        await TC.speak(card.say, Object.assign({}, human, voice));
        if (!(api && api.aborted)) await TC.praise();
        undo();
        await sleep(350);
        leave({ ok: true, by });
      }
      opts.forEach((c) => {
        const b = h("button", { class: "xr-card", type: "button" }, h("span", { class: "xr-pic" }, picNode(c.pic)), h("span", { class: "xr-txt" }, c.text));
        if (c === card) b.dataset.ok = "1";
        b.onclick = () => {
          if (solved || showing || b.classList.contains("gone")) return; TC.ac();
          if (c === card) { solve("kid"); return; }
          wrong++; b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad"); TC.sfx("wrong"); // a soft "uh-oh", the card shakes and drops out
          setTimeout(() => { drop(c); if (!solved && opts.every((o) => o === card || els.get(o).classList.contains("gone"))) wave(); }, 430);
        };
        els.set(c, b); row.append(b);
      });
      again.onclick = () => { TC.ac(); if (!solved && !TC.isQuiet()) say(); };
      document.body.append(box); TC.sfx("pop");
      TC.pending = byTeacher;
      // 🔊 聽示範: Ollie says the line once more, the two wrong cards leave, the right one waves and is chosen
      undoDemo = TC.setDemo(async () => {
        if (solved || showing) return; showing = true; clearTimeout(t1); clearTimeout(t2);
        opts.forEach((c) => { if (c !== card) drop(c); }); wave();
        await say(); if (solved) return;
        await sleep(500); solve("demo");
      });
      const t0 = performance.now();
      poll = setInterval(() => {
        if (api && api.aborted && !solved) { solved = true; leave({ ok: false }); return; }
        // the time of the visit is up (the scratch card is due) and nobody has tapped for 18 s: the card is chosen for them
        if (!solved && !showing && timeUp() && performance.now() - t0 > 18000) solve("time");
      }, 300);
      // nobody taps: one wrong card leaves by itself, then the other — and the right one waves (the children are never stuck)
      say().then(() => {
        if (solved || showing) return;
        const left = () => opts.filter((c) => c !== card && !els.get(c).classList.contains("gone"));
        t1 = setTimeout(() => { const L = left(); if (L.length > 1) drop(L[0]); }, 8000);
        t2 = setTimeout(() => { left().forEach(drop); wave(); if (!solved && !showing && !TC.isQuiet()) say(); }, 15000);
      });
    });
  }
  TC.listenTap = listenTap; // for the tests

  /** plays one game; true when it ended with a star (every game does, but a letter the teacher skipped with ⏭) */
  async function run(it, api, lv) {
    if (it.form === "tap") { const r = await listenTap(it, api, lv); return !!(r && r.ok); }
    if (it.form === "abc") {
      // the time is up and nobody has tapped for 18 s: the right letter is pressed for them (as 🔊 聽示範 does)
      const t0 = performance.now(), wd = setInterval(() => { if (timeUp() && performance.now() - t0 > 18000) { clearInterval(wd); const b = document.querySelector('#kLine .abc-btn[data-ok="1"]'); if (b && !b.classList.contains("ok")) b.click(); } }, 500);
      const r = await TC.ask({ letter: it.letter, extra: true, teacher: "", say: "", keys: [], word: "" }).finally(() => clearInterval(wd));
      TC.hideTalk();
      if (!api.aborted && r && r.ok) await TC.praise();
      return !!(r && r.ok);
    }
    if (it.form === "build") { const r = await TC.sentencePuzzle(it.say, it.zh, [], api, "", { extra: true }); return !!(r && r.ok); }
    if (it.form === "act") {
      const shut = () => { if (TC._abClose) TC._abClose(); };
      TC.pending = shut; // ⏭ 跳過 (and Enter) closes the action screen
      await TC.actionBuddy(it.word, Object.assign({ ms: 7500 }, it.opt || {}));
      if (TC.pending === shut) TC.pending = null;
      if (api.aborted) return false;
      TC.countTurn(3); TC.sfx("ding"); if (TC.fx) TC.fx.star(null);
      await TC.praise();
      return true;
    }
    return false;
  }

  /** the extra games of a visit: one after the other while the clock has time for them. Resolves with their number. */
  TC.extraRound = async function (gate, api) {
    const force = P.on ? 0 : TC.extraQuery || 0; // without the clock: only the tests' ?xr=<n>
    if ((!P.on && !force) || P.wrap || P.short || TC.cutOff || TC.cfg.rounds || !api) return 0; // (P.short: a 30-second visit has no review games)
    // the seconds one game takes: first a guess for this group (P.f: how fast it answered the gate's questions), then what
    // the group really needed for the games of that kind
    const f0 = Math.max(0.7, Math.min(1.6, P.f || 1)), est = { tap: 12 * f0, abc: 9 * f0, build: 20 * f0, act: 11 * f0 }, played = {};
    const fitsNow = (it) => !P.on || P.left() - P.rest() >= P.part(est[it.form]);
    const same = (a, b) => !!a && !!b && a.form === b.form && a.key === b.key;
    // the star counter goes on from the number the gate's questions reached; the round counts its own stars (a flying star
    // lands only after a second — when the next game has begun, its counter is new — and with ?calm=1 no star flies at all)
    let lv = api.level, deck = [], last = null, n = 0, got = 0, base = -1;
    while (!api.aborted && !P.wrap) {
      if (!P.on && n >= force) break;
      if (lv !== api.level) { lv = api.level; deck = []; } // the teacher changed the level: the games of the new level
      if (!deck.length) { // (again, after every game of the gate was played: in a new order, and not the same game twice in a row)
        deck = makeDeck(gate, lv); if (!deck.length) break;
        if (same(deck[0], last) && deck.length > 1) deck.push(deck.shift());
      }
      const k = deck.findIndex(fitsNow); // the next game that still fits (a word-order game may not, a short one after it may)
      if (k < 0) break;
      if (base < 0) { await sleep(1100); const n0 = document.querySelector("#pips .pip-n"); base = n0 ? +n0.textContent || 0 : 0; } // the star of the last gift box has landed
      if (api.aborted || P.wrap) break;
      const it = deck.splice(k, 1)[0], t0 = performance.now();
      api.progress(base + got, base + got + 1); // the star counter is open: the star of this game lands there and the number goes up
      P.extras.push({ form: it.form, key: it.key, say: it.say || "" });
      if (await run(it, api, lv)) got++;
      if (api.aborted) break;
      const took = (performance.now() - t0) / 1000;
      est[it.form] = Math.max(4, Math.min(60, played[it.form] ? (est[it.form] + took) / 2 : took)); played[it.form] = 1;
      last = it; n++;
    }
    TC.hideTalk();
    if (n && !api.aborted) api.progress(base + got, base + got); // the number of the last game (also when no star flew)
    return n;
  };
})();
