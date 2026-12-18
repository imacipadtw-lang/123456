/* Gate 4 · Sound Monsters 音節怪獸 — phonics (letters & first sounds)
   A hungry, glossy 3D monster with a giant letter on its belly eats ONLY the pictures whose word starts with that letter sound.
   Tap the cards (a wrong tap is never punished), then "What is it?" with one of the two pictures eaten (the one marked `ask`), then the monster burps a rainbow.
   Finale: every monster lines up, grows and dances while the letters rain down.  (passport (4)-(7) words) */
(function () {
  "use strict";
  const TC = window.TC;
  TC.games = TC.games || {};
  const h = TC.h;

  /* =====================================================================
     1 · the fourteen passport things (p-water, p-window, p-table, … p-nurse) are drawn in js/art.js — moved there
     unchanged on 2026-12-10: the 低年級 action words of every gate show some of them in place of emoji that older
     computers cannot draw, and a classroom file carries only its own gate's script (tools/build_classroom.py).
     ===================================================================== */
  const mark = TC.seal; // the monsters wear the school's mark on their gear

  /* =====================================================================
     2 · the monsters
     ===================================================================== */
  const hex2 = (x) => { const n = parseInt(x.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const lighten = (x, f) => { const [r, g, b] = hex2(x); return toHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); };
  const darken = (x, f) => { const [r, g, b] = hex2(x); return toHex(r * (1 - f), g * (1 - f), b * (1 - f)); };
  // one personality per letter: colour, head gear, voice pitch — and its own way of wearing the school's mark (gear):
  //   cap = a yellow school cap between the horns (cap badge) · lamp = the antenna's lamp · flag = a pennant in its hand
  //   bow = a hair bow between the ears (brooch) · collar = a red collar with a pet tag above the letter plate
  const MON = {
    w: { col: "#9b6bff", belly: "#eadfff", deco: "horns", gear: "cap", pitch: 1.0 },
    t: { col: "#2ec27e", belly: "#d9ffea", deco: "antenna", gear: "lamp", pitch: 1.28 },
    l: { col: "#ff9a2e", belly: "#fff1d6", deco: "cyclops", gear: "flag", pitch: 0.78 },
    d: { col: "#ff5fa2", belly: "#ffe3ef", deco: "ears", gear: "bow", pitch: 1.42 },
    b: { col: "#3d9bff", belly: "#e0f0ff", deco: "fins", gear: "collar", pitch: 0.9 }
  };
  const SPARE = ["w", "t", "l", "d", "b"];
  const monOf = (L) => MON[L] || MON[SPARE[(L.charCodeAt(0) || 0) % SPARE.length]];
  const BODY = "M62 318 C14 252 24 120 88 66 C130 30 170 30 212 66 C276 120 286 252 238 318 C220 344 80 344 62 318Z";

  /** the monster as inline SVG (300 x 356); every id is made unique so several monsters can stand side by side */
  function monsterSVG(L, uid) {
    const M = monOf(L), col = M.col, dk = darken(col, 0.35), c = TC.ArtCtx(); let s = c.shadow(150, 347, 110, 12);
    s += c.ell(106, 338, 32, 14, darken(col, 0.2), 0, 0.3) + c.ell(194, 338, 32, 14, darken(col, 0.2), 0, 0.3);
    // head gear behind the body
    if (M.deco === "horns") s += c.path("M82 84 Q42 54 54 6 Q98 22 120 68Z", "#ffe58a") + c.path("M218 84 Q258 54 246 6 Q202 22 180 68Z", "#ffe58a");
    if (M.deco === "antenna") {
      s += c.sphere(56, 104, 24, col) + c.sphere(244, 104, 24, col) + `<circle cx="56" cy="104" r="12" fill="${lighten(col, 0.55)}"/><circle cx="244" cy="104" r="12" fill="${lighten(col, 0.55)}"/>`;
      // the lamp at the tip of the antenna is the school's mark
      s += `<g class="ant"><path d="M150 56 Q141 22 166 6" stroke="${dk}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
        `<defs><radialGradient id="lg0"><stop offset=".5" stop-color="#fff59a" stop-opacity=".9"/><stop offset="1" stop-color="#fff59a" stop-opacity="0"/></radialGradient></defs><circle class="lampglow" cx="177" cy="-8" r="31" fill="url(#lg0)"/>` + mark(177, -8, 14, 8, "pin") + `</g>`;
    }
    if (M.deco === "cyclops") s += c.path("M92 60 L104 12 L124 46 L138 4 L152 44 L172 8 L182 48 L204 18 L208 64Z", "#e8481c");
    if (M.deco === "ears") s += c.path("M64 98 L56 14 L124 56Z", col) + c.flat("M74 82 L72 38 L106 58Z", "#ffc2d9") + c.path("M236 98 L244 14 L176 56Z", col) + c.flat("M226 82 L228 38 L194 58Z", "#ffc2d9");
    if (M.deco === "fins") s += c.path("M122 56 Q136 0 172 -2 Q160 26 180 56Z", dk) + c.path("M84 76 Q66 36 92 22 Q94 50 112 64Z", dk) + c.path("M216 76 Q234 36 208 22 Q206 50 188 64Z", dk) + c.path("M42 176 Q4 168 8 214 Q30 212 46 222Z", dk) + c.path("M258 176 Q296 168 292 214 Q270 212 254 222Z", dk);
    // body
    s += c.path(BODY, col) + `<g fill="#fff" opacity=".22"><circle cx="92" cy="118" r="10"/><circle cx="214" cy="104" r="8"/><circle cx="56" cy="222" r="12"/><circle cx="246" cy="212" r="9"/><circle cx="76" cy="164" r="6"/><circle cx="226" cy="156" r="6"/></g>` + c.hl(104, 90, 54, 26, -28, 0.8);
    // belly + giant letter
    s += `<ellipse class="bglow" cx="150" cy="284" rx="98" ry="62" fill="#fff36b" opacity="0"/>` + c.ell(150, 284, 90, 54, M.belly, 0, 0.55);
    const f = `font-family="Fredoka,'Baloo 2','Arial Rounded MT Bold','Trebuchet MS',Arial,sans-serif" font-weight="700" font-size="84" text-anchor="middle"`;
    s += `<g class="bellyL"><text x="153" y="313" ${f} fill="${darken(col, 0.55)}">${L.toUpperCase()} ${L}</text><text x="150" y="308" ${f} fill="${col}" stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round">${L.toUpperCase()} ${L}</text></g>`;
    if (M.gear === "collar") { // a red collar round the neck; the school's mark is the pet tag that hangs from it, just above the letter plate
      const band = "M35 176 Q150 236 265 176";
      s += `<defs><clipPath id="bc0"><path d="${BODY}"/></clipPath></defs><g clip-path="url(#bc0)" fill="none"><path d="${band}" stroke="#a51422" stroke-width="13"/><path d="${band}" stroke="#ff4b55" stroke-width="10"/><path d="M35 172.6 Q150 232.6 265 172.6" stroke="#ffb1b5" stroke-width="2" opacity=".8"/>` +
        `<g fill="#ffd23d" stroke="#b9820f" stroke-width="1"><circle cx="81" cy="195.2" r="3.2"/><circle cx="108.6" cy="202.1" r="3.2"/><circle cx="191.4" cy="202.1" r="3.2"/><circle cx="219" cy="195.2" r="3.2"/></g></g>` +
        `<g class="tagsw">${mark(150, 229.5, 13, 0, "tag")}</g>`;
    }
    // tiny arms (the cyclops holds a little school pennant: it waves when the arm waves)
    let flag = "";
    if (M.gear === "flag") flag = `<path d="M43 276 L21 148" stroke="#c99a4e" stroke-width="5.6" stroke-linecap="round"/><path d="M41.6 268 L21.6 151" stroke="#f6e2b6" stroke-width="2" stroke-linecap="round"/>` +
      `<g class="flag"><path d="M22.5 149 C10 143 -2 155 -14 150 C-20 147.5 -24 148 -28 150 L-22 186 C-18 184 -14 184 -8 187 C4 192 16 180 28.4 185Z" fill="${c.v("#ffffff", "#e6ecfb")}" stroke="#1c9a5a" stroke-width="2.6" stroke-linejoin="round"/>${mark(0, 168, 12, -3, "print")}</g>` + c.sphere(21, 146, 5, "#ffd23d");
    s += `<g class="arm armL">${c.ell(50, 232, 15, 27, darken(col, 0.06), 16, 0.4)}${flag}${c.sphere(40, 256, 11, lighten(col, 0.15), 0.5)}</g><g class="arm armR">${c.ell(250, 232, 15, 27, darken(col, 0.06), -16, 0.4)}${c.sphere(260, 256, 11, lighten(col, 0.15), 0.5)}</g>`;
    // face
    s += `<g class="face"><ellipse cx="64" cy="152" rx="15" ry="10" fill="#ff7aa8" opacity=".5"/><ellipse cx="236" cy="152" rx="15" ry="10" fill="#ff7aa8" opacity=".5"/>`;
    const pupil = (x, y, r) => `<g class="pupil"><circle cx="${x}" cy="${y}" r="${r}" fill="#241a4a"/><circle cx="${x - r * 0.36}" cy="${y - r * 0.4}" r="${r * 0.38}" fill="#fff"/><circle cx="${x + r * 0.38}" cy="${y + r * 0.42}" r="${r * 0.18}" fill="#fff" opacity=".8"/></g>`;
    if (M.deco === "cyclops") s += `<g class="eyes">${c.sphere(150, 104, 46, "#ffffff", 0.5)}${pupil(150, 108, 22)}</g><path class="brow" d="M108 56 Q150 38 192 56" stroke="#241a4a" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    else s += `<g class="eyes">${c.sphere(112, 108, 30, "#ffffff", 0.5)}${c.sphere(188, 108, 30, "#ffffff", 0.5)}${pupil(112, 112, 14)}${pupil(188, 112, 14)}</g><path class="brow" d="M84 72 Q108 62 134 76 M166 76 Q192 62 216 72" stroke="#241a4a" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    s += `<path class="smile" d="M90 168 Q150 214 210 168" stroke="#2b1448" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    s += `<defs><clipPath id="mc0"><ellipse cx="150" cy="178" rx="68" ry="44"/></clipPath></defs><g class="mouthg" clip-path="url(#mc0)"><ellipse cx="150" cy="178" rx="68" ry="44" fill="${c.v("#6a1236", "#2e0719")}"/>`;
    s += `<g class="tongue"><ellipse cx="150" cy="212" rx="42" ry="19" fill="#ff7a9a"/><path d="M150 200 V216" stroke="#e0587c" stroke-width="3" stroke-linecap="round"/></g>`;
    [110, 130, 150, 170, 190].forEach((x) => { const t = 178 - 44 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 150) / 68, 2))); s += `<path d="M${x - 10} ${t - 2} L${x + 10} ${t - 2} L${x} ${t + 24}Z" fill="#fffdf4" stroke="#d9d2bd" stroke-width="1.6" stroke-linejoin="round"/>`; });
    s += `<path d="M118 228 L134 228 L126 204Z M166 228 L182 228 L174 204Z" fill="#fffdf4" stroke="#d9d2bd" stroke-width="1.6" stroke-linejoin="round"/></g>`;
    s += `<circle class="mcenter" cx="150" cy="182" r="3" fill="none"/></g>`;
    // head gear in front of the body
    if (M.gear === "cap") { // a yellow school cap sits between the horns; the school's mark is its cap badge
      s += `<g class="hat"><g transform="translate(0 -3) rotate(-5 150 50)">` + c.path("M103 56 C99 20 124 -6 150 -6 C176 -6 201 20 197 56 Q150 40 103 56Z", "#ffcf33") +
        `<path d="M150 -5 Q127 12 121 50 M150 -5 Q173 12 179 50" stroke="#d99a00" stroke-width="1.8" fill="none" opacity=".55"/>` +
        c.path("M100 55 Q150 37 200 55 Q204 62 193 63 Q150 50 107 63 Q96 62 100 55Z", "#ff9d1c") +
        `<circle cx="150" cy="-6" r="4.6" fill="#ff9d1c"/>` + c.hl(124, 10, 13, 7, -30, 0.6) + mark(150, 22, 13, 0, "patch") + `</g></g>`;
    }
    if (M.gear === "bow") { // a mint hair bow between the ears; the school's mark is the brooch on its knot
      const loop = "M150 40 C138 16 112 6 102 16 C94 26 98 50 110 56 C126 58 142 50 150 40Z";
      s += `<g class="hat"><g transform="rotate(-6 150 40)">` + c.path(loop, "#2fe0b5") + `<g transform="translate(300 0) scale(-1 1)">${c.path(loop, "#2fe0b5")}</g>` +
        `<path d="M144 37 Q126 30 108 26 M144 44 Q128 47 113 51 M156 37 Q174 30 192 26 M156 44 Q172 47 187 51" stroke="#0f9c79" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".5"/>` +
        c.hl(116, 22, 11, 6, -25, 0.7) + c.hl(184, 22, 11, 6, 25, 0.6) + mark(150, 38, 14, 0, "pin") + `</g></g>`;
    }
    let svg = c.out(s, "0 0 300 356").replace("<svg ", `<svg class="msvg" overflow="visible" `);
    return svg.replace(/(id="|url\(#)([a-z]+\d+)/g, `$1m${uid}_$2`);
  }
  let monUid = 0;
  function makeMonster(L) {
    const el = h("div", { class: "mon", "data-l": L, html: `<div class="mgrow"><div class="mfig">${monsterSVG(L, ++monUid)}</div></div>` });
    el.style.setProperty("--bl", (-Math.random() * 4).toFixed(2) + "s");
    return el;
  }
  const mouth = (mon, st) => { mon.classList.remove("half", "open", "wide"); if (st) mon.classList.add(st); };
  const pt = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const mouthPt = (mon) => pt(mon.querySelector(".mcenter"));
  /** pupils follow a point on the screen */
  function look(mon, x, y) {
    const e = mon.querySelector(".eyes"); if (!e) return;
    const p = pt(e), vx = x - p.x, vy = y - p.y, d = Math.hypot(vx, vy) || 1, k = Math.min(1, d / 260);
    mon.querySelectorAll(".pupil").forEach((q) => { q.style.transform = `translate(${(vx / d * 9 * k).toFixed(1)}px,${(vy / d * 8 * k).toFixed(1)}px)`; });
  }
  /** crumbs fly out of the mouth, in the colours of the card that is being eaten */
  function crumbs(layer, p, cols, n) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.1 + 0.8 * Math.random()), v = 4 + Math.random() * 6, dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      const e = h("i", { class: "crumb", style: `left:${p.x}px;top:${p.y}px;background:${cols[i % cols.length]}` });
      layer.append(e);
      anim(e, [{ transform: "translate(-50%,-50%) scale(.3)", opacity: 1 }, { transform: `translate(calc(-50% + ${dx.toFixed(1)}rem),calc(-50% + ${dy.toFixed(1)}rem)) rotate(${(Math.random() * 300) | 0}deg) scale(1)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${(dx * 1.5).toFixed(1)}rem),calc(-50% + ${(dy * 0.5 + 6).toFixed(1)}rem)) rotate(${(Math.random() * 700) | 0}deg) scale(.6)`, opacity: 0 }], { duration: 620 + Math.random() * 260, easing: "ease-out", fill: "forwards" }).then(() => e.remove());
    }
  }

  /* =====================================================================
     3 · little helpers: timers that can be cancelled, sounds
     ===================================================================== */
  let sleepers = new Set(), timers = new Set(), live = new Set(), gen = 0, curApi = null, finishTap = null, tapSkip = null, myPending = null, origSkip = null;
  const dead = (my) => !curApi || curApi.aborted || (my != null && my !== gen);
  const wait = (ms) => new Promise((res) => { const s = { res }; s.t = setTimeout(() => { sleepers.delete(s); res(); }, ms); sleepers.add(s); });
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };
  function anim(el, kf, opt) {
    if (!el || !el.animate) return Promise.resolve();
    const a = el.animate(kf, opt); live.add(a);
    return a.finished.catch(() => {}).then(() => { live.delete(a); });
  }
  function killAll() {
    sleepers.forEach((s) => { clearTimeout(s.t); s.res(); }); sleepers.clear();
    timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers.clear();
    live.forEach((a) => { try { a.cancel(); } catch (e) {} }); live.clear();
    if (finishTap) finishTap();
  }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

  function tone(f, t0, dur, type, vol, f2) {
    const c = TC.ac(); if (!c) return;
    const t = c.currentTime + t0, v = Math.max(0.0003, vol * (TC.cfg.volume == null ? 0.9 : TC.cfg.volume));
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const SND = {
    chomp(p) { TC.sfx("kick"); tone(280 * p, 0, 0.07, "square", 0.14, 110); tone(210 * p, 0.14, 0.07, "square", 0.12, 90); },
    giggle(p) { [1, 1.26, 1.06, 1.33, 1.12, 1.4].forEach((k, i) => tone(500 * p * k, i * 0.085, 0.07, "triangle", 0.22)); },
    yuck(p) { tone(300 * p, 0, 0.38, "sawtooth", 0.13, 120 * p); tone(190 * p, 0.1, 0.3, "square", 0.07, 90 * p); },
    burp(p) { tone(130 * p, 0, 0.6, "sawtooth", 0.2, 55 * p); tone(136 * p, 0, 0.6, "square", 0.07, 58 * p); TC.sfx("sparkle"); },
    grow(p) { tone(260 * p, 0, 0.32, "sine", 0.2, 700 * p); }
  };

  /* =====================================================================
     4 · the stage
     ===================================================================== */
  const css = `
  .g4{position:absolute;inset:0;overflow:hidden;color:#fff;touch-action:manipulation;
    background:radial-gradient(110% 80% at 30% 0%,#8d6bff 0%,#5538c8 42%,#2a1c7a 100%)}
  .g4 .halo{position:absolute;left:6%;top:4%;width:62%;height:72%;background:radial-gradient(closest-side,rgba(255,255,255,.2),transparent);pointer-events:none}
  .g4 .bgl{position:absolute;font-weight:700;line-height:1;color:rgba(255,255,255,.085);pointer-events:none;animation:g4drift var(--d,9s) ease-in-out infinite alternate}
  .g4 .floor{position:absolute;left:0;right:0;top:58%;bottom:0;overflow:hidden;
    background:linear-gradient(180deg,#6d4ee6,#45299f 55%,#341f84);box-shadow:inset 0 .5rem 0 rgba(255,255,255,.25),0 -1.6rem 3rem rgba(20,10,70,.45)}
  .g4 .floor:before{content:"";position:absolute;left:-40%;right:-40%;top:0;bottom:-90%;opacity:.85;transform:perspective(46rem) rotateX(64deg);transform-origin:50% 0;
    background:repeating-conic-gradient(rgba(255,255,255,.11) 0 25%,rgba(255,255,255,0) 0 50%) 0 0/13rem 13rem}
  .g4 .spot{position:absolute;left:calc(31% - 17rem);top:55%;width:34rem;height:9rem;border-radius:50%;background:radial-gradient(closest-side,rgba(255,230,120,.5),transparent);pointer-events:none}
  .g4 .layer{position:absolute;inset:0;pointer-events:none}

  /* the monster: .mon places it, .mgrow grows it, .mfig breathes */
  .g4 .mon{position:absolute;left:calc(31% - 11rem);top:9.9rem;width:22rem;height:26.1rem;z-index:6;pointer-events:none}
  .g4 .mgrow{position:absolute;inset:0;transform:scale(var(--s,1));transform-origin:50% 100%;transition:transform .6s cubic-bezier(.3,1.9,.5,1)}
  .g4 .mfig{position:absolute;inset:0;transform-origin:50% 100%;animation:g4breath 2.6s ease-in-out infinite}
  .g4 .mon svg{width:100%;height:100%;display:block;overflow:visible;filter:drop-shadow(0 .8rem 1rem rgba(10,0,50,.35))}
  .g4 .msvg .eyes{transform-origin:150px 106px;animation:g4blink 4.6s infinite;animation-delay:var(--bl,0s)}
  .g4 .msvg .pupil{transition:transform .16s ease-out}
  .g4 .msvg .smile{transition:opacity .08s}
  .g4 .msvg .mouthg{transform-origin:150px 134px;transform:scaleY(.2);opacity:0;transition:transform .13s ease-out,opacity .08s}
  .g4 .mon.half .mouthg{transform:scaleY(.62);opacity:1}
  .g4 .mon.open .mouthg{transform:scaleY(1);opacity:1}
  .g4 .mon.wide .mouthg{transform:scale(1.12,1.2);opacity:1}
  .g4 .mon.half .smile,.g4 .mon.open .smile,.g4 .mon.wide .smile{opacity:0}
  .g4 .msvg .tongue{animation:g4tongue .9s ease-in-out infinite}
  .g4 .msvg .arm{transition:transform .2s}
  .g4 .msvg .armL{transform-origin:62px 208px}
  .g4 .msvg .armR{transform-origin:238px 208px}
  .g4 .msvg .face{transform-origin:150px 170px}
  .g4 .msvg .bellyL{transform-origin:150px 286px}
  .g4 .msvg .bglow{transition:opacity .3s}
  /* the things that carry the school's mark move a little: the antenna lamp sways, the pennant flutters, the pet tag swings, the cap hops */
  .g4 .msvg .ant{transform-origin:150px 56px;animation:g4ant 3.4s ease-in-out infinite}
  .g4 .msvg .lampglow{animation:g4glow 1.5s ease-in-out infinite alternate}
  .g4 .msvg .flag{transform-origin:25px 167px;animation:g4flag 1.7s ease-in-out infinite}
  .g4 .msvg .tagsw{transform-origin:150px 210px;animation:g4tag 2.6s ease-in-out infinite}
  .g4 .msvg .hat{transform-origin:150px 48px}
  .g4 .mon.giggle .hat{animation:g4hat .75s}
  .g4 .mon.giggle .tagsw{animation:g4tag .25s ease-in-out 3}
  .g4 .mon.hint .bglow{opacity:.95;animation:g4glow .7s ease-in-out infinite alternate}
  .g4 .mon.hint .bellyL{animation:g4pulse .7s ease-in-out infinite alternate}
  .g4 .mon.giggle .mfig{animation:g4giggle .75s}
  .g4 .mon.giggle .armL{animation:g4wave .16s ease-in-out 6 alternate}
  .g4 .mon.giggle .armR{animation:g4wave .16s ease-in-out 6 alternate-reverse}
  .g4 .mon.no .face{animation:g4no .7s}
  .g4 .mon.sing .mouthg{opacity:1;animation:g4sing .42s ease-in-out infinite alternate}
  .g4 .mon.sing .smile{opacity:0}
  .g4 .mon.dance0 .mfig{animation:g4dance0 .84s ease-in-out infinite}
  .g4 .mon.dance1 .mfig{animation:g4dance1 .84s ease-in-out infinite}
  .g4 .mon.dance0 .armL,.g4 .mon.dance1 .armR{animation:g4wave .28s ease-in-out infinite alternate}
  .g4 .mon.dance0 .armR,.g4 .mon.dance1 .armL{animation:g4wave .28s ease-in-out infinite alternate-reverse}

  /* the thought bubble, the two plates, the "Yum!" badge and the cards are one family:
     white-to-lilac surfaces with a rim, a hard "thickness" shadow underneath, indigo ink */
  .g4 .bubble{position:absolute;left:62%;right:2.4%;top:8.8rem;padding:1rem 1.2rem 1.1rem;border-radius:3.4rem;border:.5rem solid color-mix(in srgb,var(--mc) 45%,#fff);text-align:center;color:#2a1d77;z-index:4;
    background:linear-gradient(180deg,#fff,#ece6ff);box-shadow:0 .7rem 0 rgba(20,10,70,.28),0 1.6rem 2.6rem rgba(10,0,60,.38),inset 0 -.8rem 1.4rem rgba(155,107,255,.18)}
  .g4 .bubble .b1{font-size:2.25rem;font-weight:700;line-height:1.15;white-space:nowrap}
  .g4 .bubble .b2{font-size:6rem;font-weight:700;line-height:1.02;color:var(--mc);-webkit-text-stroke:.3rem #fff;paint-order:stroke fill;text-shadow:0 .38rem 0 rgba(42,29,119,.3)}
  .g4 .bubble .b3{font-size:1.9rem;font-weight:700;color:#4a3aa8;line-height:1.3}
  .g4 .bubble .b3 span{display:block}
  .g4 .bubble .b3 .tip{display:table;margin:.35rem auto 0;padding:.2rem 1.4rem .25rem;border-radius:2rem;background:#2a1d77;color:#fff;font-size:1.75rem}
  .g4 .bubble i{position:absolute;border-radius:50%;background:linear-gradient(180deg,#fff,#ece6ff);box-shadow:0 .35rem 0 rgba(20,10,70,.25)}
  .g4 .bubble .t1{left:-3.4rem;top:58%;width:2.6rem;height:2.6rem}
  .g4 .bubble .t2{left:-6.1rem;top:76%;width:1.8rem;height:1.8rem}
  .g4 .bubble .t3{left:-8.2rem;top:91%;width:1.1rem;height:1.1rem}
  .g4 .say{position:absolute;left:44%;top:28rem;z-index:12;font-size:4.2rem;font-weight:700;line-height:1.1;padding:.45rem 1.9rem .6rem;border-radius:2.6rem;border:.45rem solid #fff;white-space:nowrap;opacity:0;pointer-events:none;
    transform-origin:0 0;box-shadow:0 .6rem 0 rgba(20,10,70,.3),0 1.2rem 2rem rgba(10,0,60,.35)}
  .g4 .say:before{content:"";position:absolute;left:1.4rem;bottom:100%;border-style:solid;border-color:transparent transparent #fff transparent;border-width:0 1.7rem 1.5rem .3rem}
  .g4 .say.no{background:linear-gradient(180deg,#ff7d96,#ff3d63);color:#fff}
  .g4 .say.yes{background:linear-gradient(180deg,#8dffdf,#22d9a8);color:#05402f}
  .g4 .say.on{animation:g4say 1.15s}
  .g4 .slots{position:absolute;right:2.4%;top:27.4rem;display:flex;gap:1.1rem;align-items:center;z-index:4;padding:.6rem 1.8rem .6rem .7rem;border-radius:2.6rem;background:rgba(24,12,90,.4);box-shadow:inset 0 .25rem .6rem rgba(0,0,0,.28),0 .12rem 0 rgba(255,255,255,.2)}
  .g4 .sl{width:7rem;height:7rem;border-radius:1.9rem;border:.4rem dashed rgba(255,255,255,.7);background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center}
  .g4 .sl.full{border:.45rem solid var(--rim,#ffd23d);background:linear-gradient(180deg,#fff,#e9efff);box-shadow:0 .45rem 0 rgba(20,10,70,.3);animation:g4in .45s cubic-bezier(.2,1.8,.4,1)}
  .g4 .sl img{width:88%;height:88%}
  .g4 .slots b{font-size:2.8rem;margin-left:.7rem;white-space:nowrap;text-shadow:0 .3rem 0 rgba(0,0,0,.3)}
  .g4 .crumb{position:absolute;width:1.1rem;height:1.1rem;border-radius:.32rem;z-index:13;pointer-events:none;box-shadow:inset 0 -.22rem 0 rgba(0,0,0,.18)}
  .g4 .fly{position:absolute;z-index:14;pointer-events:none;filter:drop-shadow(0 .5rem .6rem rgba(10,0,60,.35))}

  /* picture cards: they drop from the top and bob on the floor */
  /* (the row ends before the teacher's 🔊 聽示範 / ⏭ 跳過 in the bottom right corner: no card may lie under them) */
  .g4 .cards{position:absolute;left:0;right:27.4rem;bottom:2.2rem;height:20rem;display:flex;justify-content:center;align-items:flex-end;gap:1.9rem;z-index:8;pointer-events:none}
  .g4 .slot{position:relative;width:14rem;height:17.2rem;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .g4 .card{position:absolute;inset:0;border-radius:2.2rem;background:linear-gradient(180deg,#fff,#e9efff);border:.5rem solid var(--rim);display:flex;align-items:center;justify-content:center;
    box-shadow:0 .7rem 0 rgba(0,0,0,.28),0 1.4rem 2rem rgba(10,0,60,.35),inset 0 -1rem 1.4rem rgba(120,140,220,.28);animation:g4bob 2.3s ease-in-out infinite;animation-delay:var(--bd,0s)}
  .g4 .card img{width:94%;height:94%;display:block;pointer-events:none}
  .g4 .slot:active .card{filter:brightness(1.08)}
  .g4 .card.glowc{box-shadow:0 0 0 .5rem #ffd23d,0 0 3.4rem #ffd23d,0 .7rem 0 rgba(0,0,0,.28)}
  .g4 .lab{position:absolute;left:50%;bottom:-1.3rem;transform:translateX(-50%) scale(.4);opacity:0;background:#ffd23d;color:#2a1d77;font-weight:700;font-size:2.5rem;line-height:1.1;
    padding:.35rem 1.5rem .4rem;border-radius:2rem;white-space:nowrap;box-shadow:0 .35rem 0 rgba(0,0,0,.3);transition:transform .2s cubic-bezier(.2,1.8,.4,1),opacity .15s;z-index:3}
  .g4 .lab small{font-size:1.6rem;margin-left:.5rem;color:#5a46b8}
  .g4 .lab.on{opacity:1;transform:translateX(-50%) scale(1)}

  /* the picture that is asked about */
  .g4 .big{position:absolute;left:56%;top:15.4rem;width:24rem;height:24rem;z-index:6;display:flex;align-items:center;justify-content:center;pointer-events:none}
  /* a two-line sticker on the plate's top left corner: below Ollie's caption, clear of the monster and of the toys (and their tapping hands) on the right */
  .g4 .bonus{position:absolute;left:calc(56% - 10rem);top:16.2rem;transform:rotate(-6deg);z-index:7;display:flex;flex-direction:column;align-items:center;gap:.3rem;white-space:nowrap;padding:.7rem 1.5rem .8rem;border-radius:2rem;
    background:linear-gradient(180deg,#fff3a8,#ffd23d 55%,#ffb020);color:#5a2a00;border:.4rem solid #fff;box-shadow:0 .6rem 0 rgba(0,0,0,.25),0 0 2.4rem rgba(255,210,61,.7);pointer-events:none}
  .g4 .bonus b{font-size:3rem;line-height:1;letter-spacing:.06em}.g4 .bonus .zh{font-size:2rem;line-height:1.1;font-weight:900}
  .g4 .big .rays{position:absolute;inset:-26%;border-radius:50%;background:repeating-conic-gradient(rgba(255,238,150,.4) 0 9deg,transparent 9deg 20deg);
    -webkit-mask:radial-gradient(circle,#000 24%,transparent 66%);mask:radial-gradient(circle,#000 24%,transparent 66%);animation:g4spin 14s linear infinite}
  .g4 .big .plate{position:relative;width:22.6rem;height:22.6rem;border-radius:3.6rem;background:linear-gradient(180deg,#fff,#e9efff);border:.6rem solid #ffd23d;display:flex;align-items:center;justify-content:center;
    box-shadow:0 .8rem 0 rgba(0,0,0,.25),0 1.6rem 3rem rgba(10,0,60,.45);animation:g4float 2.4s ease-in-out infinite}
  .g4 .big img{width:92%;height:92%;display:block}

  /* finale */
  .g4 .fin{position:absolute;inset:0;z-index:7;pointer-events:none}
  .g4 .fin .mon{top:22.9rem;z-index:7}
  .g4 .fin .mon.dance0,.g4 .fin .mon.dance1{--s:1.3}
  .g4 .popL{position:absolute;top:8.4rem;z-index:20;font-size:8.5rem;font-weight:700;line-height:1;white-space:nowrap;color:var(--lc);-webkit-text-stroke:.5rem #fff;paint-order:stroke fill;
    text-shadow:0 .5rem 0 rgba(0,0,0,.3),0 0 2.4rem var(--lc);transform:translateX(-50%)}
  .g4 .rain{position:absolute;top:-14rem;z-index:30;font-weight:700;line-height:1;color:var(--lc);-webkit-text-stroke:.35rem #fff;paint-order:stroke fill;text-shadow:0 .4rem 0 rgba(0,0,0,.3);pointer-events:none}
  .g4 .bub{position:absolute;z-index:11;width:6rem;height:6rem;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:3.4rem;color:var(--lc);pointer-events:none;
    background:radial-gradient(circle at 32% 28%,#fff 0,rgba(255,255,255,.7) 18%,rgba(190,225,255,.35) 55%,rgba(255,170,230,.4) 100%);box-shadow:inset 0 0 1rem rgba(255,255,255,.7),0 0 1rem rgba(160,210,255,.6)}
  .g4 .rainbow{position:absolute;z-index:10;pointer-events:none;overflow:visible}
  .g4 .rainbow path{fill:none;stroke-width:15;stroke-linecap:round}

  @keyframes g4drift{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-4vh) rotate(6deg)}}
  @keyframes g4breath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.018,.972)}}
  @keyframes g4blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
  @keyframes g4tongue{0%,100%{transform:translateY(0)}50%{transform:translateY(7px)}}
  @keyframes g4giggle{0%,100%{transform:rotate(0)}15%{transform:rotate(-4deg) translateY(-2%)}30%{transform:rotate(4deg)}45%{transform:rotate(-3.5deg) translateY(-3%)}60%{transform:rotate(3deg)}80%{transform:rotate(-1deg)}}
  @keyframes g4wave{from{transform:rotate(-14deg)}to{transform:rotate(30deg)}}
  @keyframes g4no{0%,100%{transform:translateX(0) rotate(0)}18%{transform:translateX(-16px) rotate(-4deg)}38%{transform:translateX(16px) rotate(4deg)}58%{transform:translateX(-12px) rotate(-3deg)}78%{transform:translateX(10px) rotate(2deg)}}
  @keyframes g4glow{from{opacity:.35}to{opacity:1}}
  @keyframes g4pulse{from{transform:scale(1)}to{transform:scale(1.16)}}
  @keyframes g4sing{from{transform:scaleY(.4)}to{transform:scaleY(1.05)}}
  @keyframes g4dance0{0%,100%{transform:translateY(0) rotate(-6deg) scale(1,1)}25%{transform:translateY(-7%) rotate(0) scale(.96,1.05)}50%{transform:translateY(0) rotate(6deg) scale(1.05,.95)}75%{transform:translateY(-7%) rotate(0) scale(.96,1.05)}}
  @keyframes g4dance1{0%,100%{transform:translateY(0) rotate(6deg) scale(1,1)}25%{transform:translateY(-9%) rotate(0) scale(.96,1.05)}50%{transform:translateY(0) rotate(-6deg) scale(1.05,.95)}75%{transform:translateY(-9%) rotate(0) scale(.96,1.05)}}
  @keyframes g4bob{0%,100%{transform:translateY(0) rotate(var(--r,0deg))}50%{transform:translateY(-1.1rem) rotate(calc(var(--r,0deg) * -1))}}
  @keyframes g4say{0%{opacity:0;transform:rotate(-12deg) scale(.2)}15%{opacity:1;transform:rotate(-4deg) scale(1.12)}30%{transform:rotate(-3deg) scale(1)}80%{opacity:1}100%{opacity:0;transform:rotate(-3deg) translateY(-1rem) scale(.96)}}
  @keyframes g4ant{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}
  @keyframes g4flag{0%,100%{transform:skewY(0deg) scaleX(1)}50%{transform:skewY(-4deg) scaleX(.95)}}
  @keyframes g4tag{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
  @keyframes g4hat{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-9px) rotate(-5deg)}50%{transform:translateY(0) rotate(3deg)}75%{transform:translateY(-5px) rotate(-2deg)}}
  @keyframes g4in{from{transform:scale(.2)}}
  @keyframes g4spin{to{transform:rotate(360deg)}}
  @keyframes g4float{50%{transform:translateY(-1rem) rotate(1deg)}}
  `;

  let root = null, built = false, mons = [];

  function build(api) {
    if (built && root && root.isConnected) return;
    api.stage.append(h("style", {}, css));
    root = h("div", { class: "g4" });
    root.append(h("div", { class: "halo" }));
    const letters = "abcdefghijklmnopqrstuvwxyz";
    for (let i = 0; i < 16; i++) {
      const L = letters[(i * 7 + 3) % 26], big = i % 3 === 0;
      root.append(h("div", { class: "bgl", style: `left:${(i * 29) % 94}%;top:${3 + ((i * 41) % 52)}%;font-size:${big ? 16 : 10}rem;--d:${7 + (i % 5) * 1.5}s;animation-delay:${-i * 0.7}s` }, (i % 2 ? L.toUpperCase() : L)));
    }
    root.append(h("div", { class: "floor" }), h("div", { class: "spot" }));
    api.stage.append(root);
    built = true;
  }
  /** remove everything of a round / finale, keep the backdrop */
  function clearScene() {
    if (!root) return;
    root.querySelectorAll(".mon,.layer,.fin,.say,.bub,.rainbow,.rain,.popL").forEach((e) => e.remove());
    mons = [];
  }
  function eligibleLetters(G) {
    const n = {}; G.words.forEach((w) => { n[w.L] = (n[w.L] || 0) + 1; });
    return Object.keys(n).filter((k) => n[k] >= 2);
  }

  /* =====================================================================
     5 · a round
     ===================================================================== */
  const RIMS = ["#ff5fa2", "#3d9bff", "#ffb020", "#2ec27e", "#9b6bff"];

  async function hopIn(el, from, ms) {
    const kf = []; const N = 26;
    for (let i = 0; i <= N; i++) { const t = i / N, e = 1 - Math.pow(1 - t, 2.2); kf.push({ transform: `translate(${(from * (1 - e)).toFixed(2)}vw,${(-Math.abs(Math.sin(t * Math.PI * 3)) * 7 * (1 - t)).toFixed(2)}vh) rotate(${((1 - t) * -8 * Math.sin(t * 20)).toFixed(1)}deg)` }); }
    await anim(el, kf, { duration: ms, easing: "linear", fill: "backwards" });
  }

  /** "What is it?" — "It's a door." for one picture (the monster rounds and the bonus pictures); false = the game was left */
  async function askPicture(api, my, w, col) {
    const G = api.G, plural = /^(teeth|hands)$/.test(w.w);
    const mass = /^(water)$/.test(w.w); // uncountable: "It's water." (never "It's a water.")
    const sentence = plural ? "They're " + w.w + "." : "It's " + (mass ? "" : /^[aeiou]/.test(w.w) ? "an " : "a ") + w.w + ".";
    const r = await api.ask({ teacher: plural ? "What are they?" : G.teacher, tzh: plural ? "這些是什麼？" : G.tzh, say: sentence, zh: w.zh, keys: [[w.w]], word: w.w, low: w.w, hideKey: true });
    TC.hideTalk(); if (dead(my)) return false;
    if (r && r.ok) { TC.confetti(50, [col, "#ffd23d", "#fff", "#2ee6b6"]); await TC.praise(); }
    else { // no answer: Ollie models it, the child repeats, and the game moves on
      await TC.model(sentence, w.w); if (dead(my)) return false;
      TC.floatText("跟著說 Say it!", 70, 30, "#ffd23d"); await TC.waitAction(5000);
    }
    return !dead(my);
  }

  /* ---- bonus pictures (the teacher, 2026-12-07: three more questions per gate): the things no monster eats — fan, hands, mask, nurse
     (their letters have only one word, so they were never asked).  Each drops in on the big plate; the monster watches. ---- */
  async function bonusPictures(api, my, mon, words, done, total, no) { // no: with the clock one picture comes at a time — its running number
    const col = getComputedStyle(root).getPropertyValue("--mc").trim() || "#9b6bff";
    const layer = h("div", { class: "layer" }); root.append(layer);
    for (let i = 0; i < words.length; i++) {
      if (!no && !TC.pace.more(done + i)) break; // without the clock: counted here, and 現在收尾 (the clock menu) stops the pictures too
      const w = words[i]; api.progress(done + i, total); TC.hideTalk();
      const chip = h("div", { class: "bonus" }, h("b", {}, "BONUS!"), h("span", { class: "zh" }, no ? `加碼題 ${no}` : `加碼題 ${i + 1} / ${words.length}`));
      const big = h("div", { class: "big" }, h("div", { class: "rays" }), h("div", { class: "plate" }, h("img", { class: "turn360", src: TC.art(w.img), alt: w.w })));
      layer.append(chip, big); TC.sfx("whoosh");
      anim(chip, [{ transform: "scale(.3) rotate(-14deg)", opacity: 0 }, { transform: "scale(1.14) rotate(-12deg)", opacity: 1, offset: 0.7 }, { transform: "rotate(-6deg)" }], { duration: 480, easing: "ease-out", fill: "backwards" });
      if (mon && mon.isConnected) { const br = big.getBoundingClientRect(); mouth(mon, "open"); look(mon, br.left + br.width / 2, br.top + br.height / 2); }
      await anim(big, [{ transform: "translateY(-70vh) rotate(-26deg) scale(.7)", opacity: 0 }, { transform: "translateY(1.6rem) rotate(5deg) scale(1.08)", opacity: 1, offset: 0.68 }, { transform: "translateY(-.8rem) rotate(-2deg)", offset: 0.84 }, { transform: "none" }], { duration: 820, easing: "ease-in", fill: "backwards" });
      if (dead(my)) return false;
      TC.sfx("pop"); TC.confetti(24, [col, "#ffd23d", "#fff"]);
      if (mon && mon.isConnected) { mouth(mon, null); mon.classList.remove("giggle"); void mon.offsetWidth; mon.classList.add("giggle"); }
      if (!(await askPicture(api, my, w, col))) return false;
      TC.sfx("sparkle");
      anim(chip, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      await anim(big, [{ transform: "none", opacity: 1 }, { transform: "scale(1.16) rotate(6deg)", opacity: 1, offset: 0.3 }, { transform: "scale(.1) rotate(220deg)", opacity: 0 }], { duration: 620, easing: "ease-in", fill: "forwards" });
      if (dead(my)) return false;
      big.remove(); chip.remove();
      if (mon && mon.isConnected) mon.classList.remove("giggle");
    }
    layer.remove();
    return !dead(my);
  }

  async function playRound(api, my, letter, idx, n, prev) {
    const G = api.G, M = monOf(letter);
    const words = G.words, right = shuffle(words.filter((w) => w.L === letter)).slice(0, 2);
    const others = shuffle(words.filter((w) => w.L !== letter)), dis = [], seen = new Set();
    others.forEach((w) => { if (dis.length < 3 && !seen.has(w.L)) { dis.push(w); seen.add(w.L); } });
    others.forEach((w) => { if (dis.length < 3 && dis.indexOf(w) < 0) dis.push(w); });
    const deck = shuffle(right.map((w) => ({ w, ok: true })).concat(dis.map((w) => ({ w, ok: false }))));

    api.progress(idx, n);
    TC.hideTalk(); // the cards stand at the bottom of the screen: the talk bar is always down while they are tapped
    root.style.setProperty("--mc", M.col);
    const layer = h("div", { class: "layer" }); root.append(layer);
    const mon = makeMonster(letter); root.append(mon); mons.push(mon);
    // the previous monster waddles off to the left while the new one hops in
    if (prev) { anim(prev, [{ transform: "translate(0,0)" }, { transform: "translate(-90vw,-4vh) rotate(-12deg)" }], { duration: 900, easing: "ease-in", fill: "forwards" }).then(() => prev.remove()); }
    mouth(mon, "half"); TC.sfx("whoosh");
    const hop = hopIn(mon, 100, 1150);

    // thought bubble + the empty eating slots (they pop up when the monster has landed)
    const bubble = h("div", { class: "bubble", style: `--mc:${M.col};opacity:0` },
      h("div", { class: "b1" }, "I only eat things that start with"), h("div", { class: "b2" }, "/" + letter + "/"),
      h("div", { class: "b3 zh" }, h("span", {}, `我只吃 /${letter}/ 開頭的東西！`), h("span", { class: "tip" }, "請點牠愛吃的圖片")), h("i", { class: "t1" }), h("i", { class: "t2" }), h("i", { class: "t3" }));
    const sl = [h("div", { class: "sl" }), h("div", { class: "sl" })], count = h("b", {}, "0 / 2");
    const slots = h("div", { class: "slots", style: "opacity:0" }, sl[0], sl[1], count);
    layer.append(bubble, slots);

    // five cards drop in from the top (each can be tapped as soon as it has landed)
    const cardsEl = h("div", { class: "cards" }); layer.append(cardsEl);
    deck.forEach((d, i) => {
      d.rim = RIMS[i % RIMS.length];
      d.slot = h("div", { class: "slot", style: `--rim:${RIMS[i % RIMS.length]};--r:${(i % 2 ? 1 : -1) * (1.2 + (i % 3) * 0.9)}deg;--bd:${(-i * 0.37).toFixed(2)}s` },
        h("div", { class: "card" }, h("img", { src: TC.art(d.w.img), alt: d.w.w, draggable: "false" })),
        h("div", { class: "lab" }, d.w.w, h("small", { class: "zh" }, d.w.zh)));
      cardsEl.append(d.slot);
      anim(d.slot, [{ transform: "translateY(-85vh) rotate(-24deg)", opacity: 0 }, { transform: "translateY(1.6rem) rotate(5deg)", opacity: 1, offset: 0.62 }, { transform: "translateY(-1.2rem) rotate(-2deg)", offset: 0.8 }, { transform: "none" }], { duration: 950, delay: 700 + i * 140, easing: "ease-in", fill: "backwards" });
      later(() => TC.sfx("pop"), 700 + i * 140 + 560);
      later(() => { d.ready = true; }, 700 + i * 140 + 950);
    });

    // 🔊 聽示範 counts from the moment the cards are on the screen: a press while the monster is still hopping in is kept and done as soon as the cards can be fed
    let demoAsked = false, runDemo = null;
    const undoDemo = TC.setDemo(() => { demoAsked = true; if (runDemo) runDemo(); });
    await hop; if (dead(my)) { undoDemo(); return null; }
    SND.grow(M.pitch); anim(mon.querySelector(".mfig"), [{ transform: "scale(1.1,.86)" }, { transform: "scale(.94,1.08)" }, { transform: "scale(1)" }], { duration: 420 });
    bubble.style.opacity = ""; slots.style.opacity = ""; TC.sfx("pop");
    anim(bubble, [{ transform: "scale(.2)", opacity: 0, transformOrigin: "0 80%" }, { transform: "scale(1.06)", opacity: 1, offset: 0.7, transformOrigin: "0 80%" }, { transform: "scale(1)", transformOrigin: "0 80%" }], { duration: 520, easing: "ease-out" });

    /* ---- the tapping ---- */
    const st = { eaten: [], wrong: 0, locked: false, over: false, skip: false, lastTap: Date.now() };
    const sayEl = h("div", { class: "say" }); layer.append(sayEl);
    const say = (txt, kind) => { sayEl.className = "say " + kind; sayEl.textContent = txt; void sayEl.offsetWidth; sayEl.classList.add("on"); };
    const lookAt = (el) => { const p = pt(el); look(mon, p.x, p.y); };
    const labelOn = (d, ms) => { const l = d.slot.querySelector(".lab"); l.classList.add("on"); later(() => l.classList.remove("on"), ms); };
    const hintBelly = () => mon.classList.add("hint");

    const eat = async (d) => {
      d.busy = true; st.locked = true; st.lastTap = Date.now();
      const mp = mouthPt(mon), sr = d.slot.getBoundingClientRect(), dx = mp.x - (sr.left + sr.width / 2), dy = mp.y - (sr.top + sr.height / 2);
      d.slot.style.zIndex = 20; lookAt(d.slot); mouth(mon, "wide"); TC.sfx("whoosh");
      await anim(d.slot, [{ transform: "translate(0,0) scale(1) rotate(0deg)" }, { transform: `translate(${dx * 0.3}px,${dy * 0.3 - 70}px) scale(1.14) rotate(-10deg)`, offset: 0.35 }, { transform: `translate(${dx}px,${dy}px) scale(.14) rotate(22deg)` }], { duration: 560, easing: "cubic-bezier(.45,0,.7,1)", fill: "forwards" });
      if (dead(my)) return;
      d.slot.style.visibility = "hidden"; d.gone = true; st.eaten.push(d);
      // chomp chomp
      for (let k = 0; k < 2; k++) {
        mouth(mon, null); SND.chomp(M.pitch); crumbs(layer, mp, [d.rim, "#ffffff", "#ffd23d"], 7);
        anim(mon.querySelector(".mfig"), [{ transform: "scale(1.07,.9)" }, { transform: "scale(.96,1.05)" }, { transform: "scale(1)" }], { duration: 210 });
        await wait(160); if (dead(my)) return;
        mouth(mon, k ? null : "open"); await wait(130); if (dead(my)) return;
      }
      mouth(mon, null);
      // the monster grows and giggles; Ollie says the word
      mon.style.setProperty("--s", (1 + st.eaten.length * 0.075).toFixed(3)); SND.grow(M.pitch);
      mon.classList.remove("hint", "giggle"); void mon.offsetWidth; mon.classList.add("giggle"); SND.giggle(M.pitch); say(st.eaten.length === 1 ? "Yum!" : "Yum yum!", "yes");
      // the picture pops out of the tummy and lands on its plate (the plate takes the rim colour of the card)
      const box = sl[st.eaten.length - 1], bq = pt(box), fly = h("img", { class: "fly", src: TC.art(d.w.img), alt: "", style: `left:${mp.x}px;top:${mp.y}px;width:${box.offsetWidth}px;height:${box.offsetWidth}px` });
      box.style.setProperty("--rim", d.rim); count.textContent = st.eaten.length + " / 2"; layer.append(fly);
      anim(fly, [{ transform: "translate(-50%,-50%) scale(.15)", opacity: 0 }, { transform: `translate(calc(-50% + ${((bq.x - mp.x) * 0.5).toFixed(0)}px),calc(-50% + ${((bq.y - mp.y) * 0.5 - 80).toFixed(0)}px)) scale(1.2) rotate(-12deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(calc(-50% + ${(bq.x - mp.x).toFixed(0)}px),calc(-50% + ${(bq.y - mp.y).toFixed(0)}px)) scale(.86)`, opacity: 1 }], { duration: 520, easing: "ease-in-out", fill: "forwards" })
        .then(() => { fly.remove(); if (dead(my) || !box.isConnected) return; box.classList.add("full"); box.append(h("img", { src: TC.art(d.w.img), alt: "" })); });
      TC.confetti(26, [M.col, "#ffd23d", "#fff"]);
      // 低年級 hear the word as the monster eats it. 中／高年級 must say "It's a ___." themselves next, so Ollie does not name it first.
      const sp = TC.kid && TC.kid.level >= 2 ? Promise.resolve() : TC.speak(cap(d.w.w) + "!");
      await wait(850); if (dead(my)) return;
      await sp; if (dead(my)) return;
      mon.classList.remove("giggle"); mouth(mon, "half");
    };
    const reject = async (d) => {
      d.busy = true; st.wrong++; st.lastTap = Date.now();
      const mp = mouthPt(mon), sr = d.slot.getBoundingClientRect(), dx = (mp.x - (sr.left + sr.width / 2)) * 0.62, dy = (mp.y - (sr.top + sr.height / 2)) * 0.62;
      d.slot.style.zIndex = 15; lookAt(d.slot); mouth(mon, "open"); TC.sfx("whoosh");
      await anim(d.slot, [{ transform: "none" }, { transform: `translate(${dx}px,${dy}px) scale(.82) rotate(-8deg)` }], { duration: 300, easing: "ease-out", fill: "forwards" });
      if (dead(my)) return;
      // "Yuck!" — the monster shakes its head and spits the card back
      mouth(mon, "wide"); SND.yuck(M.pitch); say("Yuck!", "no"); mon.classList.remove("no"); void mon.offsetWidth; mon.classList.add("no"); labelOn(d, 1700);
      d.slot.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) {} });
      await anim(d.slot, [{ transform: `translate(${dx}px,${dy}px) scale(.82) rotate(-8deg)` }, { transform: `translate(${dx * 0.1}px,${dy * 0.1 + 40}px) scale(1.1) rotate(14deg)`, offset: 0.55 }, { transform: "translate(0,-1rem) scale(.97) rotate(-5deg)", offset: 0.78 }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.3,1.4,.5,1)" });
      if (dead(my)) return;
      d.slot.style.zIndex = ""; d.busy = false; mon.classList.remove("no"); mouth(mon, "half");
      if (st.wrong >= 2) hintBelly();
      if (st.wrong >= 4) deck.forEach((x) => { if (x.ok && !x.gone) x.slot.firstChild.classList.add("glowc"); });
    };
    const tap = (d) => {
      if (dead(my) || st.over || st.locked || d.busy || d.gone || !d.ready) return;
      TC.ac(); st.lastTap = Date.now();
      if (d.ok) eat(d).then(afterEat); else reject(d);
    };
    const rightCard = () => deck.find((x) => x.ok && !x.gone && !x.busy && x.ready);
    const afterEat = () => {
      st.locked = false;
      if (dead(my) || st.over) return;
      if (st.eaten.length >= 2 || st.skip) { finish(); return; }
      if (st.auto) { const d = rightCard(); if (d) later(() => tap(d), 350); } // 🔊 聽示範 was pressed: the second right card follows by itself
    };
    const finish = () => {
      if (st.over) return; st.over = true;
      // the teacher pressed N: the rest is eaten for the child (no animation)
      deck.forEach((d) => { if (d.ok && !d.gone) { d.gone = true; d.slot.style.visibility = "hidden"; st.eaten.push(d); } });
      if (TC.pending === myPending) TC.pending = null;
      clearInterval(hintTimer); timers.delete(hintTimer);
      tapSkip = null; finishTap = null; done();
    };
    let done = () => {}, hintTimer = null;
    const armPending = () => { myPending = () => { if (dead(my)) { finish(); return; } armPending(); if (st.locked || st.over) return; const d = deck.find((x) => x.ok && !x.gone && !x.busy && x.ready); if (d) tap(d); }; TC.pending = myPending; };

    // 🔊 聽示範 on the picture cards: the monster is fed the right cards one after the other (the child watches which ones it likes)
    let demoIv = null;
    runDemo = () => {
      if (dead(my) || st.over) return; st.auto = true;
      deck.forEach((x) => { if (x.ok && !x.gone) x.slot.firstChild.classList.add("glowc"); });
      const d = rightCard(); if (d && !st.locked) tap(d);
      else if (!d && !st.locked && !demoIv) { demoIv = every(() => { if (dead(my) || st.over) { clearInterval(demoIv); timers.delete(demoIv); return; } const c = rightCard(); if (c && !st.locked) { clearInterval(demoIv); timers.delete(demoIv); demoIv = null; tap(c); } }, 200); } // the cards are still dropping in
    };
    await new Promise((resolve) => {
      done = resolve; finishTap = finish;
      if (demoAsked) runDemo();
      deck.forEach((d) => d.slot.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(d); }));
      armPending();
      tapSkip = () => { if (st.over) return; st.skip = true; if (!st.locked) finish(); };
      // no tap for a while: the belly letter glows, later the right cards too
      hintTimer = every(() => { const idle = Date.now() - st.lastTap; if (idle > 14000) hintBelly(); if (idle > 28000) deck.forEach((x) => { if (x.ok && !x.gone) x.slot.firstChild.classList.add("glowc"); }); }, 1000);
    });
    if (TC.pending === myPending) TC.pending = null; tapSkip = null; finishTap = null; undoDemo();
    if (dead(my)) return null;
    mon.classList.remove("hint", "no"); mouth(mon, null);
    await wait(250); if (dead(my)) return null;

    /* ---- "What is it?" with ONE of the two pictures eaten ---- */
    // the picture marked `ask` in js/content.js (window, table, light, door, book), at every level: the monster's other word
    // is asked in another gate (water and lunchbox in gate 1, teeth and brush in gate 6; drink is only fed), and nothing is
    // asked twice in the game (the teacher, 2026-12-08: 題目不能重複)
    const last = st.eaten[st.eaten.length - 1], pick = st.eaten.map((d) => d.w).find((x) => x.ask), w = pick || last.w;
    deck.forEach((d, i) => { if (!d.gone) anim(d.slot, [{ transform: "none", opacity: 1 }, { transform: "translateY(70vh) rotate(26deg)", opacity: 0 }], { duration: 650, delay: i * 70, easing: "ease-in", fill: "forwards" }); });
    anim(bubble, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.2)", opacity: 0, transformOrigin: "0 80%" }], { duration: 380, fill: "forwards" }); anim(slots, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
    setTimeout(() => { bubble.remove(); slots.remove(); }, 420);   // gone from the page too: the toys keep the bubble's place free as long as it is there (js/toys.js, "room")
    TC.sfx("whoosh");
    const big = h("div", { class: "big" }, h("div", { class: "rays" }), h("div", { class: "plate" }, h("img", { class: "turn360", src: TC.art(w.img), alt: w.w }))); // the picture turns a full 360° in 3D
    layer.append(big);
    const br = big.getBoundingClientRect(), mp = mouthPt(mon);
    mouth(mon, "open"); look(mon, br.left + br.width / 2, br.top + br.height / 2);
    await anim(big, [{ transform: `translate(${mp.x - (br.left + br.width / 2)}px,${mp.y - (br.top + br.height / 2)}px) scale(.1) rotate(-30deg)`, opacity: 0 }, { transform: "translate(0,0) scale(1.14) rotate(5deg)", opacity: 1, offset: 0.72 }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.3,1.1,.5,1)", fill: "backwards" });
    if (dead(my)) return null;
    mouth(mon, null); SND.giggle(M.pitch);

    if (!(await askPicture(api, my, w, M.col))) return null;

    /* ---- burp: a rainbow and letter bubbles ---- */
    mouth(mon, "wide"); SND.burp(M.pitch);
    anim(mon.querySelector(".mfig"), [{ transform: "scale(1,1)" }, { transform: "scale(1.1,.92)" }, { transform: "scale(.96,1.05)" }, { transform: "scale(1)" }], { duration: 520 });
    anim(big, [{ transform: "none", opacity: 1 }, { transform: "scale(1.15) rotate(4deg)", opacity: 1, offset: 0.3 }, { transform: "scale(.1) rotate(-30deg)", opacity: 0 }], { duration: 700, delay: 600, easing: "ease-in", fill: "forwards" });
    const m2 = mouthPt(mon), rw = 40, rh = 17;
    const rb = h("div", { class: "rainbow", style: `left:${m2.x}px;top:${m2.y}px;width:${rw}rem;height:${rh}rem;transform:translateY(-94%)`, html: `<svg viewBox="0 0 400 170" width="100%" height="100%" overflow="visible"></svg>` });
    const svg = rb.firstChild;
    ["#ff4b55", "#ff9a2e", "#ffd21f", "#35d35a", "#3d8bff", "#9b5cff"].forEach((col, i) => { const rad = 150 - i * 15; const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", `M${10 + i * 15} 160 A${rad} ${rad} 0 0 1 ${390 - i * 15} 160`); p.setAttribute("stroke", col); p.setAttribute("stroke-width", "15"); p.setAttribute("fill", "none"); p.setAttribute("stroke-linecap", "round"); p.style.strokeDasharray = "700"; p.style.strokeDashoffset = "700"; svg.append(p); });
    root.append(rb);
    svg.querySelectorAll("path").forEach((p, i) => anim(p, [{ strokeDashoffset: 700 }, { strokeDashoffset: 0 }], { duration: 800, delay: i * 60, easing: "ease-out", fill: "forwards" }));
    for (let i = 0; i < 9; i++) {
      const b = h("div", { class: "bub", style: `--lc:${M.col};left:${m2.x - 30}px;top:${m2.y - 30}px` }, i % 2 ? letter.toUpperCase() : letter);
      root.append(b);
      anim(b, [{ transform: "translate(0,0) scale(.2)", opacity: 0 }, { transform: `translate(${(8 + Math.random() * 40) * (i / 9 + 0.3)}vw,${-8 - Math.random() * 22}vh) scale(${0.8 + Math.random() * 0.7})`, opacity: 1, offset: 0.6 }, { transform: `translate(${(14 + Math.random() * 46) * (i / 9 + 0.3)}vw,${-14 - Math.random() * 30}vh) scale(1.2)`, opacity: 0 }], { duration: 1500 + Math.random() * 700, delay: 150 + i * 120, easing: "ease-out", fill: "forwards" }).then(() => b.remove());
    }
    TC.confetti(70, [M.col, "#ffd23d", "#ff5fa2", "#2ee6b6", "#4cc9ff"]);
    await wait(2300); if (dead(my)) return null;
    anim(rb, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" }).then(() => rb.remove());
    mouth(mon, null); layer.remove();
    return mon;
  }

  /* =====================================================================
     6 · finale: every monster lines up, grows and dances; the letters rain
     ===================================================================== */
  async function finale(api, my, letters, prev) {
    const n = letters.length, fin = h("div", { class: "fin" }); root.append(fin);
    if (prev) { anim(prev, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.1) rotate(60deg)", opacity: 0 }], { duration: 400, fill: "forwards" }).then(() => prev.remove()); }
    const cols = letters.map((L) => monOf(L).col), mlist = [];
    letters.forEach((L, i) => {
      const m = makeMonster(L), cx = (i + 1) / (n + 1) * 100;
      m.style.left = `calc(${cx}% - 11rem)`; m.style.transform = "translateY(-90vh)"; mouth(m, "half"); fin.append(m); mlist.push(m);
    });
    TC.sfx("fanfare");
    // they drop in one after the other and land in a row
    for (let i = 0; i < n; i++) {
      later(() => { if (dead(my)) return; mlist[i].style.transform = ""; anim(mlist[i], [{ transform: "translateY(-90vh)" }, { transform: "translateY(2vh)", offset: 0.62 }, { transform: "translateY(-5vh)", offset: 0.8 }, { transform: "none" }], { duration: 800, easing: "ease-in" }); later(() => TC.sfx("kick"), 600); }, i * 330);
    }
    await wait(n * 330 + 800); if (dead(my)) return;
    // grow!
    mlist.forEach((m, i) => { later(() => { m.style.setProperty("--s", "1.3"); SND.grow(monOf(letters[i]).pitch); }, i * 180); });
    await wait(n * 180 + 400); if (dead(my)) return;
    TC.sfx("levelup"); TC.confetti(220, cols.concat(["#ffd23d", "#fff"]));
    // dance and sing, each monster shows its letter
    mlist.forEach((m, i) => { m.classList.add("dance" + (i % 2), "sing"); });
    const beat = every(() => { TC.sfx("kick"); later(() => TC.sfx("hat"), 210); later(() => TC.sfx("snare"), 420); later(() => TC.sfx("hat"), 630); }, 840);
    letters.forEach((L, i) => {
      later(() => {
        if (dead(my)) return;
        const cx = (i + 1) / (n + 1) * 100, pl = h("div", { class: "popL", style: `left:${cx}%;--lc:${cols[i]}` }, L.toUpperCase() + " " + L); fin.append(pl);
        tone(520 * (1 + i * 0.25), 0, 0.5, "triangle", 0.22); TC.sfx("ding");
        anim(pl, [{ transform: "translateX(-50%) scale(.1)", opacity: 0 }, { transform: "translateX(-50%) scale(1.25)", opacity: 1, offset: 0.6 }, { transform: "translateX(-50%) scale(1)" }], { duration: 520, easing: "ease-out" });
      }, 500 + i * 700);
    });
    // letters rain down
    const abc = letters.concat(letters.map((l) => l.toUpperCase()));
    let k = 0;
    every(() => {
      if (dead(my)) return;
      const L = abc[(Math.random() * abc.length) | 0], size = 5 + Math.random() * 7, ci = (Math.random() * cols.length) | 0, x = Math.random() * 96;
      const d = h("div", { class: "rain", style: `left:${x}%;font-size:${size.toFixed(1)}rem;--lc:${cols[ci]}` }, L); fin.append(d); k++;
      anim(d, [{ transform: "translateY(0) rotate(0deg)" }, { transform: `translateY(${60 + Math.random() * 40}vh) translateX(${(Math.random() - 0.5) * 10}vw) rotate(${(Math.random() - 0.5) * 540}deg)` }], { duration: 2200 + Math.random() * 1800, easing: "cubic-bezier(.3,.1,.6,1)", fill: "forwards" }).then(() => d.remove());
    }, 110);
    later(() => TC.confetti(160, cols.concat(["#ffd23d", "#fff"])), 1800);
    await wait(500 + n * 700 + 2200);
    void beat; void k;
  }

  /* =====================================================================
     7 · registration
     ===================================================================== */
  function cleanup(wasMine) {
    killAll();
    if (TC.pending === myPending) TC.pending = null; myPending = null; tapSkip = null; finishTap = null;
    if (wasMine && TC.skipTurn && origSkip && TC.skipTurn.__g4) TC.skipTurn = origSkip;
    clearScene();
  }

  TC.games.monster = {
    startArt: ["p-water", "p-light", "p-book", "p-drink", "p-brush", "p-lunchbox", "p-fan", "p-window"],
    mount(api) { build(api); },
    idle(api) {
      build(api); cleanup(false);
      // attract scene: a monster wiggling beside two bobbing pictures
      const letter = SPARE[(Math.random() * SPARE.length) | 0], mon = makeMonster(letter); mouth(mon, "half"); root.append(mon); mons.push(mon);
      const layer = h("div", { class: "layer" }), cardsEl = h("div", { class: "cards" }); layer.append(cardsEl);
      shuffle(api.G.words).slice(0, 4).forEach((w, i) => cardsEl.append(h("div", { class: "slot", style: `--rim:${RIMS[i % RIMS.length]};--r:${(i % 2 ? 1 : -1) * 2}deg;--bd:${-i * 0.4}s` }, h("div", { class: "card" }, h("img", { src: TC.art(w.img), alt: "" })))));
      root.append(layer);
    },
    async play(api) {
      build(api); cleanup(false);
      curApi = api; const my = ++gen;
      origSkip = TC.skipTurn;
      const wrapper = function () { if (dead(my)) killAll(); else if (tapSkip) tapSkip(); return origSkip && origSkip.apply(TC, arguments); };
      wrapper.__g4 = true; TC.skipTurn = wrapper;
      let prev = null, res = { ok: false };
      try {
        const all = eligibleLetters(api.G), pics = api.G.words.filter((w) => all.indexOf(w.L) < 0); // the words whose letter has no monster (fan, hands, mask, nurse)
        TC.preloadClips && TC.preloadClips(api.G.words.map((w) => w.w));
        let letters;
        if (TC.pace.on) {
          /* With the clock (TC.pace: 每關 30 秒 since 2026-12-16, or a longer clock of ⚙ such as 6 分鐘): monster · monster ·
             monster · picture · picture · monster · picture · monster · picture — all five monsters and all four bonus pictures,
             each ONCE (the teacher, 2026-12-08: 題目不能重複) — until the clock says stop (never fewer than four turns: three
             monsters and a picture; a 30-second visit: a monster and a picture at least). */
          // a 30-second visit (the teacher, 2026-12-17: 「至少兩題」): a monster takes about 15 s even with instant answers, so the
          // second question is a bonus picture (a "What is it?" without feeding), then a monster again, and so on
          const round = () => { const M = shuffle(all).map((L) => ({ L })), X = shuffle(pics).map((w) => ({ w }));
            return (TC.pace.short ? [M[0], X[0], M[1], X[1], M[2], X[2], M[3], X[3], M[4]] : [M[0], M[1], M[2], X[0], X[1], M[3], X[2], M[4], X[3]]).filter(Boolean); };
          const seq = round(), max = seq.length; let n = 0, pno = 0; letters = [];
          for (let i = 0; i < max; i++) {
            if (!TC.pace.more(i, { tail: 18, unit: 27 })) break;
            const it = seq[i];
            if (it.L) { prev = await playRound(api, my, it.L, i, i + 1, prev); if (dead(my) || !prev) return res; if (letters.indexOf(it.L) < 0) letters.push(it.L); }
            else if (!(await bonusPictures(api, my, prev, [it.w], i, i + 1, ++pno))) return res;
            n = i + 1;
          }
          api.progress(n, n);
        } else {
          // without the clock: three monsters, then three bonus pictures (none in quick mode — ⚙ 快速: at most three rounds per child)
          // three questions per visit (2026-12-18): the monsters and bonus pictures DEALT to this visit (TC.deal in js/core.js)
          const dl = api.deal ? api.deal.native : null;
          const eligible = dl ? dl.filter((k) => k.slice(0, 2) === "L:").map((k) => k.slice(2)) : shuffle(all), n = dl ? eligible.length : Math.max(1, Math.min(TC.rounds(3), eligible.length));
          letters = eligible.slice(0, n);
          const extra = dl ? dl.filter((k) => k.slice(0, 2) === "W:").map((k) => pics.find((w) => w.w === k.slice(2))).filter(Boolean) : shuffle(pics).slice(0, TC.cfg.rounds ? 0 : 3), total = n + extra.length;
          for (let i = 0; i < n; i++) {
            if (!TC.pace.more(i)) { letters = letters.slice(0, i); break; }
            prev = await playRound(api, my, letters[i], i, total, prev);
            if (dead(my) || !prev) return res;
          }
          if (extra.length && !(await bonusPictures(api, my, prev, extra, n, total))) return res;
          api.progress(total, total);
        }
        await finale(api, my, letters, prev);
        if (dead(my)) return res;
        await TC.clapBanner();
        if (dead(my)) return res;
        res = { ok: true };
      } finally { cleanup(true); curApi = null; }
      return res;
    }
  };
})();
