/* =====================================================================
   Lively little touches on every game screen (the teacher, 2026-12-07: 「要有動畫非常可愛吸引人的」「3D-5D可愛極了的活潑畫面」).
   Our own code, drawn with SVG paths and CSS — no library, no picture file, nothing is spoken.
     1. under every finger: a ring and a small burst of stars, hearts and bubbles (the screen answers every touch)
     2. every right answer: a big star flies up to the star counter at the top, and its number goes up by one   (TC.fx.star)
     3. buttons wobble like jelly when they are pressed
     4. soft lights float in FRONT of the scene and lean with the finger — one more layer of depth
   Decoration only: nothing here can be tapped (pointer-events: none), nothing changes the layout, and with
   "reduce motion" switched on in the system all of it stays away.
   ===================================================================== */
(function () {
  "use strict";
  const TC = (window.TC = window.TC || {});
  const still = () => document.documentElement.classList.contains("calm"); // calm pictures on request only ("?calm=1", js/core.js) — never the computer's own "reduce motion" setting
  const css = `
  #fxLayer{position:fixed;inset:0;z-index:96;pointer-events:none;overflow:hidden;contain:strict}
  #fxLayer i{position:absolute;display:block;pointer-events:none;will-change:transform,opacity}
  #fxLayer .fx-ring{border-radius:50%;border:.35rem solid #fff;box-shadow:0 0 1.2rem rgba(255,255,255,.7),inset 0 0 1rem rgba(255,255,255,.4)}
  #fxLayer .fx-dot{border-radius:50%;box-shadow:inset 0 0 0 .14rem rgba(255,255,255,.85)}
  #fxLayer .fx-big{filter:drop-shadow(0 .5rem .6rem rgba(0,0,0,.35)) drop-shadow(0 0 1.4rem rgba(255,210,61,.9))}
  /* the star counter at the top (its look is in css/core.css): the pop when a star lands */
  .pip-star.got{animation:fxGot .5s cubic-bezier(.2,1.7,.4,1)}
  .pip-n.got{animation:fxNum .45s cubic-bezier(.2,1.7,.4,1)}
  @keyframes fxGot{0%{transform:scale(.2) rotate(-90deg)}60%{transform:scale(1.7) rotate(12deg)}100%{transform:none}}
  @keyframes fxNum{0%{transform:translateY(.7rem) scale(.6)}60%{transform:translateY(-.25rem) scale(1.35)}100%{transform:none}}
  /* the words of a new sentence hop in one after the other */
  .k-line .w{animation:fxWord .5s cubic-bezier(.2,1.5,.4,1) backwards}
  .k-line .w:nth-child(2){animation-delay:.06s}.k-line .w:nth-child(3){animation-delay:.12s}.k-line .w:nth-child(4){animation-delay:.18s}.k-line .w:nth-child(5){animation-delay:.24s}
  .k-line .w:nth-child(6){animation-delay:.3s}.k-line .w:nth-child(7){animation-delay:.36s}.k-line .w:nth-child(8){animation-delay:.42s}.k-line .w:nth-child(n+9){animation-delay:.48s}
  @keyframes fxWord{from{transform:translateY(1.4rem) scale(.6);opacity:0}}
  /* lights in front of the scene (only while a gate is played, never over a dialog) */
  #fxSky{position:fixed;inset:0;z-index:20;pointer-events:none;overflow:hidden;display:none;--px:0;--py:0}
  body.playing #fxSky{display:block}
  body:has(.overlay) #fxSky,body:has(.settings) #fxSky,body:has(.sc-ov) #fxSky{display:none}
  #fxSky i{position:absolute;display:block;border-radius:50%;translate:calc(var(--px) * var(--d) * 1rem) calc(var(--py) * var(--d) * .7rem);transition:translate 1.1s cubic-bezier(.2,.7,.3,1);
    background:radial-gradient(circle at 35% 35%,#fff,var(--c) 45%,transparent 70%);opacity:.5;animation:fxFloat var(--t) ease-in-out infinite;animation-delay:var(--dl)}
  #fxSky i.s{border-radius:0;background:var(--c);clip-path:polygon(50% 0,62% 34%,98% 36%,69% 58%,80% 93%,50% 72%,20% 93%,31% 58%,2% 36%,38% 34%)}
  @keyframes fxFloat{0%,100%{transform:translateY(0) scale(.8);opacity:.18}50%{transform:translateY(-1.6rem) scale(1.15);opacity:.62}}
  html.calm #fxSky,html.calm #fxLayer{display:none!important}html.calm .k-line .w,html.calm .pip-star.got,html.calm .pip-n.got{animation:none}`;
  const st = document.createElement("style"); st.id = "fxcss"; st.textContent = css; document.head.append(st);

  const STAR = "M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7 5.6 21.2 7 14.1 1.7 9.1l7.2-.9z";
  const HEART = "M12 21s-7.5-4.6-9.6-9.3C.9 8.3 2.8 4.6 6.4 4.6c2.2 0 3.8 1.2 5.6 3.4 1.8-2.2 3.4-3.4 5.6-3.4 3.6 0 5.5 3.7 4 7.1C19.5 16.4 12 21 12 21z";
  const COLS = ["#ffd23d", "#ff5fa2", "#4cc9ff", "#2ee6b6", "#ff9a2e", "#b98bff", "#ffffff"];
  const shape = (d, c) => `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="${d}" fill="${c}" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let layer = null, live = 0;
  function host() { if (!layer || !layer.isConnected) { layer = document.createElement("div"); layer.id = "fxLayer"; layer.setAttribute("aria-hidden", "true"); document.body.append(layer); } return layer; }
  function bit(cls, x, y, size, html) {
    const el = document.createElement("i"); el.className = cls; if (html) el.innerHTML = html;
    el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px`;
    host().append(el); live++; return el;
  }
  const gone = (el) => () => { el.remove(); live--; };

  /** a small burst of stars, hearts and bubbles at (x, y) */
  function burst(x, y, n, power) {
    if (still() || live > 70) return;
    const r = rem(), p = power || 1;
    for (let i = 0; i < n; i++) {
      const c = COLS[(Math.random() * COLS.length) | 0], kind = i % 3, size = r * rnd(1.3, 2.6) * (kind === 2 ? 0.55 : 1);
      const el = kind === 2 ? bit("fx-dot", x, y, size) : bit("fx-p", x, y, size, shape(kind ? HEART : STAR, c));
      if (kind === 2) el.style.background = c;
      const a = rnd(0, Math.PI * 2), d = r * rnd(4, 9) * p, dx = Math.cos(a) * d, dy = Math.sin(a) * d - r * 1.5, turn = rnd(-220, 220);
      el.animate([
        { transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px) scale(1) rotate(${turn.toFixed(0)}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${(dx * 1.2).toFixed(0)}px,${(dy * 1.2 + r * 2.4).toFixed(0)}px) scale(.3) rotate(${(turn * 1.4).toFixed(0)}deg)`, opacity: 0 }
      ], { duration: rnd(560, 880), easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" }).onfinish = gone(el);
    }
  }
  function ring(x, y) {
    if (still() || live > 70) return;
    const el = bit("fx-ring", x, y, rem() * 5);
    el.animate([{ transform: "scale(.25)", opacity: 0.9 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 460, easing: "ease-out", fill: "forwards" }).onfinish = gone(el);
  }

  /* 1 · every touch */
  let lastTap = 0;
  document.addEventListener("pointerdown", (e) => {
    const now = Date.now(); if (now - lastTap < 70) return; lastTap = now;
    if (e.target && e.target.closest && e.target.closest("input, select, textarea")) return;
    ring(e.clientX, e.clientY); burst(e.clientX, e.clientY, 6, 0.8);
    lean(e.clientX, e.clientY);
    // 3 · buttons wobble like jelly (added to whatever the button itself does when it is pressed)
    const b = e.target && e.target.closest && e.target.closest("button, .tile, [role=button]");
    if (b && !still() && b.animate && !b.closest("#fxLayer")) {
      try { b.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.09,.9)", offset: 0.3 }, { transform: "scale(.95,1.07)", offset: 0.6 }, { transform: "scale(1.02,.99)", offset: 0.82 }, { transform: "scale(1,1)" }], { duration: 420, easing: "ease-out", composite: "add" }); } catch (err) {}
    }
  }, { capture: true, passive: true });

  /* 2 · a right answer: a big star flies from `from` (an element, or the middle of the screen) up to the star counter at the top */
  function star(from) {
    if (still()) return;
    const tgt = document.querySelector("#pips .pip-star") || document.querySelector("#pips");
    const fr = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    const a = fr && fr.width && fr.top < innerHeight ? { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 } : { x: innerWidth / 2, y: innerHeight * 0.62 };
    const tr = tgt ? tgt.getBoundingClientRect() : null;
    const b = tr && (tr.width || tr.left) ? { x: tr.left + tr.width / 2, y: tr.top + tr.height / 2 } : { x: innerWidth * 0.62, y: rem() * 3.6 };
    const r = rem(), el = bit("fx-big", a.x, a.y, r * 8, shape(STAR, "#ffd23d"));
    const mx = (a.x + b.x) / 2 + rnd(-0.12, 0.12) * innerWidth - a.x, my = Math.min(a.y, b.y) - innerHeight * 0.1 - a.y;
    burst(a.x, a.y, 8, 1.1);
    el.animate([
      { transform: "translate(0,0) scale(.15) rotate(-60deg)", opacity: 0 },
      { transform: "translate(0,-1rem) scale(1.25) rotate(8deg)", opacity: 1, offset: 0.24 },
      { transform: "translate(0,-1rem) scale(1.05) rotate(-6deg)", opacity: 1, offset: 0.36 },
      { transform: `translate(${mx.toFixed(0)}px,${my.toFixed(0)}px) scale(.8) rotate(200deg)`, opacity: 1, offset: 0.72 },
      { transform: `translate(${(b.x - a.x).toFixed(0)}px,${(b.y - a.y).toFixed(0)}px) scale(.26) rotate(360deg)`, opacity: 1 }
    ], { duration: 1050, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" }).onfinish = () => {
      gone(el)();
      if (tgt && tgt.isConnected && tgt.classList.contains("pip-star")) { // the star at the top pops; the number of an open question goes up by one
        const pop = (e) => { e.classList.remove("got"); void e.offsetWidth; e.classList.add("got"); };
        tgt.classList.add("on"); pop(tgt);
        const box = tgt.parentNode, num = box.querySelector(".pip-n");
        if (num && box.classList.contains("open")) { box.classList.remove("open"); num.textContent = String((+num.textContent || 0) + 1); pop(num); }
      }
      burst(b.x, b.y, 6, 0.55);
    };
  }

  /* 4 · lights in front of the scene; they lean towards the finger (and sway slowly by themselves) */
  let sky = null;
  function buildSky() {
    if (still() || !document.body.classList || !document.getElementById("stage")) return;
    sky = document.createElement("div"); sky.id = "fxSky"; sky.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i++) {
      const el = document.createElement("i"), size = rnd(0.9, 2.4), star = i % 4 === 0;
      if (star) el.className = "s";
      // mostly near the edges and the upper part: never a curtain over the sentence in the middle
      const left = i % 2 ? rnd(2, 30) : rnd(70, 98), top = rnd(10, 72);
      el.style.cssText = `left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;width:${size.toFixed(2)}rem;height:${size.toFixed(2)}rem;--c:${COLS[i % COLS.length]};--d:${(star ? 3 : 1 + (i % 3)).toFixed(0)};--t:${rnd(4.5, 9).toFixed(1)}s;--dl:${(-rnd(0, 8)).toFixed(1)}s`;
      sky.append(el);
    }
    document.body.append(sky);
    setInterval(() => { if (!sky.isConnected || Date.now() - lastLean < 5000 || !document.body.classList.contains("playing")) return; const t = Date.now() / 4000; set(Math.sin(t) * 0.5, Math.cos(t * 0.7) * 0.4); }, 1200);
  }
  let lastLean = 0;
  function set(px, py) { if (sky) { sky.style.setProperty("--px", px.toFixed(3)); sky.style.setProperty("--py", py.toFixed(3)); } }
  function lean(x, y) { lastLean = Date.now(); set((x / innerWidth) * 2 - 1, (y / innerHeight) * 2 - 1); }
  if (document.body) buildSky(); else document.addEventListener("DOMContentLoaded", buildSky);

  TC.fx = { burst, ring, star };
})();
