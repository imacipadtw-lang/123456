/* =====================================================================
   Toys — things in the background of every gate that a finger can play with (the teacher, 2026-11-21:
   「每一個畫面後面都可以操作，如投籃之類的；盡量都要能 360 度的物品；讓小孩想去按跟互動」; 2026-12-04: a hand or arrow next to
   everything that answers a tap, things children WANT to tap, more 3D, and every thing its own funny little story —
   「比方說那個人拿水杯起來喝，不要只是點按就冒出東西都一樣的動畫」).

   Two kinds:
   1. SCENE things: what the game already drew answers a tap with its OWN little story — the guest picks up the mug and
      drinks, the cuckoo pops out of the clock, a child knocks and peeks through the door, the fan blows the papers away,
      the apple gets bitten, the rooster crows …  Found by selector; the game files are not changed.  ONE tapping hand
      hops from one of them to the next, so the children see what can be tapped.
   2. TOYS: a few original 3D-looking objects that turn a full 360° by themselves and that a finger can flick round:
      globe, basketball, beach ball, balloon, star, gift box, drum and a big red push-button.  Each has its own trick (the
      balloon puffs up and pops, the drum plays a beat, the star flies a loop, the button launches a rocket or balloons …).
      A gold ring pulses under a toy, it hops now and then, and a tapping hand stands beside it.  In the gym (Ollie Says)
      the basketball flies into the 3D hoop and the baskets are counted.

   3. WORDS (the teacher, 2026-12-04: 「點下去要出現英語發音還有英語單字」): every tap shows the English word of the thing —
      English big, Chinese small — and plays its clip, one of the school's ElevenLabs AI voices (Bella or Liam).

   Rules kept here:
   - a toy never takes a tap from the game: toys sit under the teacher bar, the HUD, the home badge and every overlay;
     a toy (or its hand) that would lie over a button (or over the main picture of the scene) hides itself; taps on scene
     things are only watched, never stopped;
   - the only thing ever spoken is the word of the tapped thing, from its ElevenLabs clip; a word with no clip is only shown —
     nothing here can start a computer voice; the word waits while Ollie talks and stops when he starts;
   - no prize meaning: the basket counter is only for fun, it is not the gate's 10 / 20 / 30 points;
   - everything is drawn in this file (SVG / CSS); no picture or library is loaded, so the single-file classroom
     edition works with the network off;
   - no frame loop while nobody touches anything (CSS animations only; a short loop runs while a toy spins down).

   API:  TC.Toys.mount(gameKey[, host])  — build the toys for a game ("rescue","talk","tpr","monster","chant","story",
                                            anything else = the quiz set).  Called automatically once station.js is up.
         TC.Toys.unmount()  ·  TC.Toys.tidy()  (re-check what must hide)  ·  TC.Toys.count  (taps so far)
         An element with the attribute  data-toys-clear  is never covered by a toy.
   ===================================================================== */
(function () {
  "use strict";
  const TC = (window.TC = window.TC || {});
  if (TC.Toys) return;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const sfx = (n) => { try { TC.sfx && TC.sfx(n); } catch (e) {} };
  const tone = (...a) => { try { TC.tone && TC.tone(...a); } catch (e) {} };
  const noise = (...a) => { try { TC.noise && TC.noise(...a); } catch (e) {} };
  const anim = (node, kf, opt) => { try { return node.animate(kf, opt); } catch (e) { return null; } };
  const svgURI = (s) => "url(\"data:image/svg+xml," + encodeURIComponent(s) + "\")";
  const COLS = ["#ff5fa2", "#ffc83d", "#4cc9ff", "#9b6bff", "#2ee6b6", "#ff8a3d"];
  const U = () => Math.min(innerWidth, innerHeight * 1.5) / 100;
  const later = (ms, f) => setTimeout(() => { try { f(); } catch (e) {} }, ms);

  /* ---------- little sounds of our own (tones and noise, synthesised; nothing is spoken) ---------- */
  const SND = {
    gulp: () => { tone(330, 0, 0.13, "sine", 0.32, 130); tone(190, 0.06, 0.1, "sine", 0.18, 90); },
    ahh: () => tone(560, 0, 0.6, "triangle", 0.12, 380),
    cuckoo: () => [[784, 0], [659, 0.3], [784, 0.85], [659, 1.15]].forEach(([f, t]) => { tone(f, t, 0.26, "sine", 0.26); tone(f * 2, t, 0.12, "sine", 0.04); }),
    knock: (t = 0) => { tone(150, t, 0.09, "sine", 0.55, 80); noise(t, 0.05, 0.3, 600); },
    creak: () => tone(230, 0, 0.7, "sawtooth", 0.045, 430),
    boing: (v = 1) => tone(170, 0, 0.42, "sine", 0.34 * v, 640),
    crow: () => { tone(520, 0, 0.16, "sawtooth", 0.09, 760); tone(760, 0.18, 0.16, "sawtooth", 0.09, 640); tone(640, 0.38, 0.75, "sawtooth", 0.09, 860); },
    scratch: (t = 0) => { noise(t, 0.11, 0.3, 900); tone(260, t, 0.11, "sawtooth", 0.07, 900); },
    siren: () => { for (let i = 0; i < 4; i++) { tone(660, i * 0.5, 0.25, "square", 0.05, 900); tone(900, i * 0.5 + 0.25, 0.25, "square", 0.05, 660); } },
    crunch: () => { noise(0, 0.09, 0.4, 1800); noise(0.06, 0.08, 0.3, 3200); noise(0.13, 0.06, 0.2, 2500); },
    sing: () => [523, 587, 659, 784, 659, 784, 1047].forEach((f, i) => { tone(f, i * 0.17, 0.24, "triangle", 0.17); tone(f * 2, i * 0.17, 0.1, "sine", 0.03); }),
    rocket: () => { noise(0, 1.3, 0.22, 400); tone(110, 0, 1.3, "sawtooth", 0.05, 700); },
    ring: () => { for (let i = 0; i < 16; i++) { tone(1568, i * 0.065, 0.08, "square", 0.035); tone(2093, i * 0.065 + 0.03, 0.06, "sine", 0.05); } },
    wind: () => { noise(0, 1.5, 0.2, 500); noise(0.25, 1.1, 0.14, 1600); },
    blip: (t = 0) => tone(1500 + Math.random() * 600, t, 0.05, "square", 0.06),
    whistle: (t = 0) => tone(500, t, 0.55, "sine", 0.1, 1700),
    boom: (t = 0) => { noise(t, 0.5, 0.35, 120); tone(90, t, 0.35, "sine", 0.4, 40); },
    shutter: () => { noise(0, 0.05, 0.35, 2500); noise(0.08, 0.05, 0.3, 2500); },
    puff: (i = 0) => tone(300 + i * 110, 0, 0.28, "sine", 0.12, 430 + i * 140)
  };

  /* ---------- CSS ---------- */
  const css = `
#toyLayer{position:fixed;inset:0;z-index:20;pointer-events:none;overflow:hidden;--ts:min(8.4vw,13vh)}
body:not(.playing) #toyLayer{z-index:41}
#toyFx{position:fixed;inset:0;z-index:48;pointer-events:none;overflow:hidden}
.toy{position:absolute;width:var(--ts);height:var(--ts);margin:calc(var(--ts)/-2) 0 0 calc(var(--ts)/-2);pointer-events:auto;cursor:grab;touch-action:none;
  -webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;transition:opacity .3s,visibility .3s}
.toy.off{opacity:0;visibility:hidden;pointer-events:none}
body.playing .toy[data-when=start],body:not(.playing) .toy[data-when=play]{display:none}
/* a toy calls for a finger: it bobs, hops now and then, and a gold ring pulses on the floor under it */
.toy .ty-b{position:absolute;inset:0;animation:toyBob 5.2s ease-in-out infinite;animation-delay:var(--bd,0s)}
.toy .ty-j{position:absolute;inset:0;transform-origin:50% 92%}
.toy .ty-sh{position:absolute;left:14%;right:14%;bottom:-9%;height:12%;border-radius:50%;background:rgba(0,0,20,.32);filter:blur(.5vh);animation:toyShade 5.2s ease-in-out infinite;animation-delay:var(--bd,0s)}
.toy .ty-pad{position:absolute;left:2%;right:2%;bottom:-17%;height:24%;border-radius:50%;pointer-events:none;border:.35vh solid rgba(255,214,80,.95);
  box-shadow:0 0 1.4vh rgba(255,200,60,.95),inset 0 0 1vh rgba(255,214,80,.7);animation:toyPad 1.6s ease-out infinite;animation-delay:var(--bd,0s)}
@keyframes toyBob{0%,100%{transform:translateY(0)}18%{transform:translateY(-6%)}36%{transform:translateY(0)}70%{transform:translateY(0) scale(1)}75%{transform:translateY(3%) scale(1.1,.88)}
  83%{transform:translateY(-30%) scale(.94,1.07)}91%{transform:translateY(0) scale(1.06,.94)}96%{transform:translateY(-4%)}}
@keyframes toyShade{0%,36%,70%,91%,100%{transform:scale(1)}18%{transform:scale(.88)}83%{transform:scale(.62);opacity:.6}}
@keyframes toyPad{0%{transform:scale(.55);opacity:0}25%{opacity:1}100%{transform:scale(1.3);opacity:0}}
/* the hand beside a toy (TC.tapHint, js/art.js): its tip touches the toy, it can be tapped too */
.toy .tap-hint{left:var(--hx,86%);top:var(--hy,86%);--hs:calc(var(--ts)*.5);z-index:5}
.toy .tap-hint .hd{pointer-events:auto}
.toy.nohint .tap-hint,.toy.busy .tap-hint{display:none}
/* the one hand that hops between the scene things */
#toyLayer .tap-hint.roam{--hs:min(6.4vw,10vh);opacity:0;transition:opacity .35s;z-index:6}
#toyLayer .tap-hint.roam.on{opacity:1}
/* a ball: a picture slides round behind a round window, light on top — it turns 360° */
.toy .ty-ball{position:absolute;inset:4%;border-radius:50%;overflow:hidden;box-shadow:0 .5vh 1.2vh rgba(0,0,20,.35);transform:translateZ(0)}
.toy .ty-off{position:absolute;left:0;top:0;height:100%;width:600%}
.toy .ty-strip{position:absolute;inset:0;background-repeat:repeat-x;background-size:33.3334% 100%;animation:toyRoll var(--rs,7s) linear infinite}
@keyframes toyRoll{to{transform:translateX(-33.3334%)}}
.toy .ty-ball::after{content:"";position:absolute;inset:0;border-radius:50%;
  background:radial-gradient(circle at 33% 26%,rgba(255,255,255,.9) 0,rgba(255,255,255,.3) 15%,rgba(255,255,255,0) 36%,rgba(0,0,40,.18) 64%,rgba(0,0,40,.58) 100%);box-shadow:inset 0 0 1.2vh rgba(0,0,40,.4),inset -.6vh -.8vh 1.4vh rgba(0,0,40,.25)}
.toy[data-toy=balloon] .ty-ball{inset:0 9% 16% 9%;border-radius:50% 50% 50% 50%/46% 46% 54% 54%}
.toy[data-toy=balloon] .ty-knot{position:absolute;left:50%;bottom:9%;width:12%;height:9%;margin-left:-6%;background:var(--bc,#ff5fa2);clip-path:polygon(50% 0,100% 100%,0 100%)}
.toy[data-toy=balloon] .ty-str{position:absolute;left:50%;bottom:-22%;width:2px;height:32%;background:rgba(255,255,255,.8);transform-origin:top;animation:toySway 2.6s ease-in-out infinite}
@keyframes toySway{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
/* a flat thing with thickness (a stack of the same drawing): it turns 360° round its own axis */
.toy .ty-p{position:absolute;inset:0;perspective:60vh}
.toy .ty-rot,.toy .ty-spin{position:absolute;inset:0;transform-style:preserve-3d}
.toy .ty-spin{animation:toyTurn var(--rs,6s) linear infinite}
@keyframes toyTurn{to{transform:rotateY(360deg)}}
.toy .ty-l{position:absolute;inset:6%;background-size:contain;background-repeat:no-repeat;background-position:center;backface-visibility:visible}
.toy .ty-l.mid{filter:brightness(.6) saturate(1.2)}
/* a real box: six faces */
.toy .ty-cube{position:absolute;left:50%;top:54%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(-20deg)}
.toy .ty-cube .ty-spin{inset:auto;left:0;top:0;width:0;height:0}
.toy .ty-f{position:absolute;width:calc(var(--ts)*.56);height:calc(var(--ts)*.56);left:calc(var(--ts)*-.28);top:calc(var(--ts)*-.28);border-radius:8%;
  background:linear-gradient(90deg,transparent 40%,#ffd23d 40%,#ffd23d 60%,transparent 60%),linear-gradient(0deg,transparent 40%,#ffd23d 40%,#ffd23d 60%,transparent 60%),linear-gradient(135deg,#ff6fae,#e02f7c);box-shadow:inset 0 0 0 .25vh rgba(255,255,255,.35)}
.toy .ty-f.f1{transform:translateZ(calc(var(--ts)*.28))}.toy .ty-f.f2{transform:rotateY(90deg) translateZ(calc(var(--ts)*.28));filter:brightness(.86)}
.toy .ty-f.f3{transform:rotateY(180deg) translateZ(calc(var(--ts)*.28))}.toy .ty-f.f4{transform:rotateY(-90deg) translateZ(calc(var(--ts)*.28));filter:brightness(.86)}
.toy .ty-f.f5{transform:rotateX(90deg) translateZ(calc(var(--ts)*.28));filter:brightness(1.12)}.toy .ty-f.f6{transform:rotateX(-90deg) translateZ(calc(var(--ts)*.28));filter:brightness(.6)}
.toy .ty-bow{position:absolute;width:calc(var(--ts)*.36);height:calc(var(--ts)*.2);left:calc(var(--ts)*-.18);top:calc(var(--ts)*-.47);background-size:contain;background-repeat:no-repeat;background-position:center bottom}
.toy .ty-bow.b2{transform:rotateY(90deg)}
/* the big red push-button: a metal base and a glossy dome that goes down when it is pressed */
.toy .ty-bb,.toy .ty-cap{position:absolute;inset:0;background-size:100% 100%;background-repeat:no-repeat}
.toy .ty-cap{transition:transform .09s ease-out}
.toy.press .ty-cap{transform:translateY(11%) scaleY(.9)}
/* little things that fly off a toy or a scene thing */
.toy-bit,.toy-fx{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity}
.toy-bit.dot{border-radius:50%}
.toy-fx{background-size:contain;background-repeat:no-repeat;background-position:center}
.toy-fx.ring{border-radius:50%;border:.45vh solid #fff;box-sizing:border-box}
.toy-fx.say{padding:.25em .75em;border-radius:1.2em;background:#fff;color:#14215a;font:800 min(3.4vh,2.4vw)/1.2 "Baloo 2","Fredoka",system-ui,sans-serif;white-space:nowrap;box-shadow:0 .4vh 0 rgba(0,0,40,.3),0 .8vh 1.6vh rgba(0,0,40,.3)}
.toy-fx.clip{overflow:hidden}
/* the word of the tapped thing: English big, Chinese small, a little speaker when it is heard */
.toy-fx.word{display:flex;flex-direction:column;align-items:center;padding:.14em .62em .24em;border-radius:.55em;background:linear-gradient(#fff,#eaf0ff);color:#14215a;
  font:700 min(6vh,4.2vw)/1.04 "Fredoka","Baloo 2",system-ui,sans-serif;white-space:nowrap;border:.32vh solid #ffd23d;transform-origin:50% 100%;
  box-shadow:0 .5vh 0 rgba(0,0,40,.28),0 1vh 2.2vh rgba(0,0,40,.35)}
.toy-fx.word b{font-weight:700;letter-spacing:.01em}
.toy-fx.word.spk b::before{content:"";display:inline-block;width:.5em;height:.5em;margin:0 .22em .06em 0;vertical-align:middle;
  background:${svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#3a6df0"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="#3a6df0" stroke-width="2.2" stroke-linecap="round"/></svg>`)} center/contain no-repeat}
.toy-fx.word small{font:700 .4em/1.3 system-ui,"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#56608c;margin-top:.08em}
.toy-fx.beam{border-radius:50%;background:conic-gradient(from 0deg,rgba(255,40,70,0) 0deg,rgba(255,40,70,.5) 16deg,rgba(255,40,70,0) 34deg,rgba(255,40,70,0) 180deg,rgba(70,140,255,.5) 196deg,rgba(70,140,255,0) 214deg)}
.toy-fx.dark{background:radial-gradient(ellipse at 50% 30%,rgba(20,26,80,.8),rgba(4,6,26,.9))}
.toy-fx.dark i{position:absolute;width:2vh;height:2vh;margin:-1vh;background:${svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 2 2"><path d="M0 -1 L.25 -.25 L1 0 L.25 .25 L0 1 L-.25 .25 L-1 0 L-.25 -.25Z" fill="#fff6c0"/></svg>`)} center/contain no-repeat;animation:toyTw .5s ease-in-out infinite alternate}
@keyframes toyTw{from{transform:scale(.4);opacity:.4}to{transform:scale(1.2);opacity:1}}
.toy-fx.flash{background:#fff}
.toy-fx.tv{border-radius:1.4rem;background:linear-gradient(90deg,#f4f4f4 0 14.3%,#ffe600 0 28.6%,#00e1ff 0 42.9%,#00d84a 0 57.1%,#ff2bd6 0 71.4%,#ff2a2a 0 85.7%,#2a3bff 0)}
.toy-fx.tv.snow{background:repeating-linear-gradient(0deg,#e8e8e8 0 2px,#3a3a3a 2px 4px,#9a9a9a 4px 5px);animation:toySnow .08s steps(2) infinite}
@keyframes toySnow{to{background-position:0 7px}}
.toy-fx.spot{border-radius:50%;mix-blend-mode:screen}
.toy-fx.pic{filter:drop-shadow(0 .5vh .8vh rgba(0,0,30,.4))}
.toy-fx svg{width:100%;height:100%;display:block;overflow:visible}
.toy-score{position:fixed;z-index:21;pointer-events:none;transform:translate(-50%,-100%);display:flex;align-items:center;gap:.4em;padding:.25em .8em;border-radius:99em;background:rgba(16,22,60,.86);
  border:.2vh solid #ffd23d;color:#fff;font:800 min(2.6vh,1.9vw)/1.2 "Baloo 2","Fredoka",system-ui,sans-serif;white-space:nowrap;opacity:0;transition:opacity .35s}
.toy-score.on{opacity:1}.toy-score i{display:inline-block;width:1.1em;height:1.1em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffb35c,#f26a1b 70%,#b94a0b)}
.toy-score small{font-size:.62em;opacity:.8;font-weight:600}
@media (prefers-reduced-motion:reduce){.toy .ty-b,.toy .ty-sh,.toy .ty-pad{animation:none}}
`;
  function addCSS() { if (document.getElementById("toyCSS")) return; const s = el("style"); s.id = "toyCSS"; s.textContent = css; document.head.append(s); }

  /* ---------- drawings (all original) ---------- */
  const STAR5 = "M50 6 L61.8 36.6 L94.5 38.2 L68.9 58.7 L77.6 90.3 L50 72.4 L22.4 90.3 L31.1 58.7 L5.5 38.2 L38.2 36.6Z";
  const TEX = {
    globe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none"><rect width="200" height="100" fill="#2f8fe6"/><rect width="200" height="9" fill="#f3fbff"/><rect y="92" width="200" height="8" fill="#f3fbff"/>
<g fill="#3fc36b" stroke="#2a9a50" stroke-width="1.2"><path d="M14 22 Q30 14 46 22 Q52 34 42 44 Q38 58 30 62 Q22 50 18 40 Q8 32 14 22Z"/><path d="M36 60 Q46 62 44 74 Q40 86 34 84 Q30 72 36 60Z"/>
<path d="M92 18 Q110 12 124 22 Q128 32 118 36 Q108 34 104 44 Q112 56 106 70 Q98 76 96 62 Q88 50 90 40 Q84 28 92 18Z"/><path d="M128 20 Q150 12 172 22 Q184 34 172 44 Q160 42 152 52 Q142 46 134 40 Q126 32 128 20Z"/>
<path d="M160 64 Q174 60 180 70 Q176 80 164 78 Q156 72 160 64Z"/><path d="M62 30 q5 -4 9 1 q-2 6 -8 5Z"/></g></svg>`,
    bball: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none"><rect width="200" height="100" fill="#f47a1f"/><g fill="none" stroke="#3a1c08" stroke-width="3.2"><path d="M0 50 H200"/><path d="M50 0 V100 M150 0 V100"/>
<path d="M0 14 Q25 44 50 50 Q75 44 100 14 Q125 44 150 50 Q175 44 200 14"/><path d="M0 86 Q25 56 50 50 Q75 56 100 86 Q125 56 150 50 Q175 56 200 86"/></g><g fill="#c85a10" opacity=".5">${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 37) % 200}" cy="${(i * 23) % 100}" r="1"/>`).join("")}</g></svg>`,
    beach: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none">${["#ff4f6d", "#fff", "#ffc83d", "#fff", "#3aa7ff", "#fff", "#2ed3a0", "#fff"].map((c, i) => `<rect x="${i * 25}" width="25.5" height="100" fill="${c}"/>`).join("")}</svg>`,
    balloon: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none"><rect width="200" height="100" fill="${c}"/><g fill="#fff" opacity=".55">${[[20, 30, .22], [70, 62, .3], [118, 26, .2], [160, 58, .28], [96, 80, .16], [44, 84, .14]].map(([x, y, s]) => `<path transform="translate(${x - 50 * s} ${y - 50 * s}) scale(${s})" d="${STAR5}"/>`).join("")}</g></svg>`
  };
  const FLAT = {
    // a puffy gold star (lit from the top left) with a face; seven copies stacked give it thickness when it turns
    star: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" cx="40%" cy="32%" r="72%"><stop offset="0" stop-color="#fffbe2"/><stop offset=".3" stop-color="#ffe466"/><stop offset=".72" stop-color="#ffb21a"/><stop offset="1" stop-color="#d86e00"/></radialGradient></defs>
<path d="${STAR5}" fill="url(#g)" stroke="#b86a06" stroke-width="4" stroke-linejoin="round"/><path d="M50 12 L57.5 33 L50 29Z M24 41 L36 41 L31 46Z" fill="#fff" opacity=".7"/><ellipse cx="40" cy="31" rx="7" ry="3" fill="#fff" opacity=".55" transform="rotate(-28 40 31)"/>
<circle cx="40" cy="51" r="4.6" fill="#402400"/><circle cx="60" cy="51" r="4.6" fill="#402400"/><circle cx="41.5" cy="49.4" r="1.6" fill="#fff"/><circle cx="61.5" cy="49.4" r="1.6" fill="#fff"/>
<path d="M43 61 Q50 68 57 61" fill="none" stroke="#402400" stroke-width="3" stroke-linecap="round"/><ellipse cx="33" cy="58" rx="4" ry="2.4" fill="#ff8fb0" opacity=".85"/><ellipse cx="67" cy="58" rx="4" ry="2.4" fill="#ff8fb0" opacity=".85"/></svg>`,
    drum: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="d" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a0f30"/><stop offset=".3" stop-color="#e8325c"/><stop offset=".45" stop-color="#ff9ab2"/><stop offset=".62" stop-color="#e02a54"/><stop offset="1" stop-color="#7d0f2c"/></linearGradient>
<radialGradient id="h" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fffdf5"/><stop offset=".7" stop-color="#f6ead0"/><stop offset="1" stop-color="#d9c49a"/></radialGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8860b"/><stop offset=".45" stop-color="#fff1a8"/><stop offset="1" stop-color="#a87400"/></linearGradient></defs>
<path d="M12 40 V74 Q50 94 88 74 V40Z" fill="url(#d)" stroke="#5e0a22" stroke-width="3"/><path d="M12 46 L31 78 L50 52 L69 78 L88 46" fill="none" stroke="#ffe58a" stroke-width="3.4" stroke-linejoin="round"/>
<path d="M12 72 Q50 92 88 72" fill="none" stroke="url(#r)" stroke-width="6"/><ellipse cx="50" cy="40" rx="38" ry="12" fill="url(#h)" stroke="url(#r)" stroke-width="6"/><ellipse cx="44" cy="37" rx="14" ry="3.4" fill="#fff" opacity=".8"/>
<path d="M22 8 L46 36" stroke="#b9772a" stroke-width="5" stroke-linecap="round"/><circle cx="22" cy="8" r="6.4" fill="#ffe2a8" stroke="#b9772a" stroke-width="2"/><path d="M78 8 L56 36" stroke="#b9772a" stroke-width="5" stroke-linecap="round"/><circle cx="78" cy="8" r="6.4" fill="#ffe2a8" stroke="#b9772a" stroke-width="2"/></svg>`,
    plane: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M6 46 L94 14 L60 86 L46 60Z" fill="#fff" stroke="#6b7fc7" stroke-width="3" stroke-linejoin="round"/><path d="M94 14 L46 60 L44 82 L56 68" fill="#cfe0ff" stroke="#6b7fc7" stroke-width="3" stroke-linejoin="round"/>
<path d="M6 46 L46 60 L94 14" fill="none" stroke="#6b7fc7" stroke-width="3" stroke-linejoin="round"/></svg>`,
    bow: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 56"><path d="M50 44 Q20 0 6 20 Q0 40 50 44Z M50 44 Q80 0 94 20 Q100 40 50 44Z" fill="#ffd23d" stroke="#d99a0b" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="44" r="9" fill="#ffe58a" stroke="#d99a0b" stroke-width="3"/></svg>`,
    bit: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${STAR5}" fill="${c}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`,
    note: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M38 20 L82 10 V66 A14 12 0 1 1 72 55 V30 L48 36 V76 A14 12 0 1 1 38 65Z" fill="${c}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`,
    heart: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 86 C10 58 6 30 26 20 C40 14 48 24 50 32 C52 24 60 14 74 20 C94 30 90 58 50 86Z" fill="${c}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`,
    feather: (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 4 Q86 40 54 96 Q16 52 50 4Z" fill="${c}" stroke="#e8a21a" stroke-width="3"/><path d="M50 10 Q54 52 54 96" fill="none" stroke="#e8a21a" stroke-width="3"/></svg>`
  };
  // pictures used by the scene stories
  const DRAW = {
    paper: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 76"><path d="M4 4 H44 L56 16 V72 H4Z" fill="#fff" stroke="#8fa2d6" stroke-width="2.5" stroke-linejoin="round"/><path d="M44 4 V16 H56" fill="#e6ecff" stroke="#8fa2d6" stroke-width="2"/><path d="M12 28 H48 M12 38 H48 M12 48 H48 M12 58 H34" stroke="#b9c7ee" stroke-width="2.6"/><path d="M12 18 H30" stroke="#ff7a9a" stroke-width="3"/></svg>`,
    bird: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 84"><path d="M12 44 L0 34 L4 50 L-2 58 L12 56Z" fill="#ffb020" stroke="#c98a0b" stroke-width="2" stroke-linejoin="round"/><ellipse cx="44" cy="50" rx="32" ry="27" fill="#ffd23d" stroke="#c98a0b" stroke-width="3"/>
<circle cx="66" cy="31" r="19" fill="#ffd23d" stroke="#c98a0b" stroke-width="3"/><path d="M83 26 L100 30 L84 33 L98 40 L82 39Z" fill="#ff8a3d" stroke="#c85a10" stroke-width="2" stroke-linejoin="round"/><circle cx="71" cy="26" r="4.4" fill="#2a1a00"/><circle cx="72.6" cy="24.4" r="1.5" fill="#fff"/>
<path d="M28 48 Q42 32 56 52 Q42 64 28 48Z" fill="#ffb020" stroke="#c98a0b" stroke-width="2.5"/><ellipse cx="62" cy="38" rx="5" ry="3" fill="#ff9fb8" opacity=".85"/><path d="M60 13 q2 -9 8 -10 q-1 6 -4 11" fill="#ff8a3d"/></svg>`,
    crown: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 72"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".5" stop-color="#ffd23d"/><stop offset="1" stop-color="#e09a12"/></linearGradient></defs>
<path d="M8 60 L4 16 L28 38 L50 6 L72 38 L96 16 L92 60Z" fill="url(#c)" stroke="#a8760b" stroke-width="4" stroke-linejoin="round"/><rect x="7" y="54" width="86" height="13" rx="5" fill="#e8a21a" stroke="#a8760b" stroke-width="3"/>
<circle cx="50" cy="38" r="7" fill="#ff5fa2" stroke="#fff" stroke-width="2"/><circle cx="26" cy="46" r="5" fill="#4cc9ff" stroke="#fff" stroke-width="2"/><circle cx="74" cy="46" r="5" fill="#2ee6b6" stroke="#fff" stroke-width="2"/><circle cx="4" cy="14" r="4" fill="#fff6b8"/><circle cx="50" cy="5" r="4" fill="#fff6b8"/><circle cx="96" cy="14" r="4" fill="#fff6b8"/></svg>`,
    rainbow: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 106"><g fill="none" stroke-width="11" stroke-linecap="round">${["#ff4f6d", "#ff9a2e", "#ffd23d", "#2ed3a0", "#3aa7ff", "#9b6bff"].map((c, i) => `<path d="M${8 + i * 11} 100 A${92 - i * 11} ${92 - i * 11} 0 0 1 ${192 - i * 11} 100" stroke="${c}"/>`).join("")}</g>
<g fill="#fff"><circle cx="20" cy="98" r="12"/><circle cx="34" cy="100" r="9"/><circle cx="180" cy="98" r="12"/><circle cx="166" cy="100" r="9"/></g></svg>`,
    rocket: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 120"><defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8c2e0"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#8f9cc8"/></linearGradient></defs>
<path d="M12 70 L0 96 L14 90Z M48 70 L60 96 L46 90Z" fill="#ff4f6d" stroke="#a8123a" stroke-width="2.5" stroke-linejoin="round"/><path d="M30 2 Q52 28 48 88 H12 Q8 28 30 2Z" fill="url(#r)" stroke="#5a6390" stroke-width="3"/><path d="M30 2 Q40 12 44 24 H16 Q20 12 30 2Z" fill="#ff4f6d"/>
<circle cx="30" cy="46" r="9" fill="#4cc9ff" stroke="#5a6390" stroke-width="3"/><circle cx="27" cy="43" r="3" fill="#fff" opacity=".8"/><path d="M18 88 Q30 120 42 88Z" fill="#ffc83d"/><path d="M23 88 Q30 108 37 88Z" fill="#fff3a6"/></svg>`,
    // a child who peeks through the door and waves (the hand is its own group, so it can wave)
    peek: () => `<svg viewBox="0 0 120 150"><path d="M18 150 Q16 104 60 98 Q104 104 102 150Z" fill="#4cc9ff" stroke="#1f6fc4" stroke-width="3"/><circle cx="60" cy="62" r="38" fill="#ffdcbc" stroke="#d99a6a" stroke-width="2.5"/>
<path d="M22 58 Q22 18 60 18 Q98 18 98 58 Q86 36 66 34 Q56 46 40 38 Q30 44 22 58Z" fill="#3a2414"/><circle cx="46" cy="64" r="5.4" fill="#1a1030"/><circle cx="74" cy="64" r="5.4" fill="#1a1030"/><circle cx="47.6" cy="62" r="1.8" fill="#fff"/><circle cx="75.6" cy="62" r="1.8" fill="#fff"/>
<ellipse cx="38" cy="76" rx="6" ry="3.6" fill="#ff9fb8" opacity=".8"/><ellipse cx="82" cy="76" rx="6" ry="3.6" fill="#ff9fb8" opacity=".8"/><path d="M48 80 Q60 94 72 80Z" fill="#7a1a2c" stroke="#3a0a14" stroke-width="2" stroke-linejoin="round"/>
<g class="wv" style="transform-origin:100px 118px;transform-box:view-box"><path d="M100 118 L112 84" stroke="#4cc9ff" stroke-width="13" stroke-linecap="round"/><circle cx="113" cy="78" r="10" fill="#ffdcbc" stroke="#d99a6a" stroke-width="2.5"/></g></svg>`,
    // the push-button: base and cap are drawn in the same box so the cap sits in the base's hole
    btnBase: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#262b47"/><stop offset=".28" stop-color="#7c87b2"/><stop offset=".44" stop-color="#e4e9f8"/><stop offset=".6" stop-color="#5b658e"/><stop offset="1" stop-color="#1e2340"/></linearGradient>
<radialGradient id="t" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#66709c"/><stop offset="1" stop-color="#1b1f38"/></radialGradient></defs><path d="M6 64 V80 A44 15 0 0 0 94 80 V64Z" fill="url(#m)"/><ellipse cx="50" cy="64" rx="44" ry="15" fill="url(#t)" stroke="#a7b0d6" stroke-width="1.6"/>
<ellipse cx="50" cy="65" rx="31" ry="10" fill="#0b0d20"/><path d="M14 60 A36 10 0 0 1 50 50" fill="none" stroke="#fff" stroke-width="1.6" opacity=".5"/></svg>`,
    btnCap: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e0616"/><stop offset=".32" stop-color="#e0233c"/><stop offset=".48" stop-color="#ff8794"/><stop offset=".64" stop-color="#c8182f"/><stop offset="1" stop-color="#5a0410"/></linearGradient>
<radialGradient id="d" cx="40%" cy="28%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".1" stop-color="#ffc0c8"/><stop offset=".38" stop-color="#ff3a55"/><stop offset=".78" stop-color="#c8102c"/><stop offset="1" stop-color="#7a0818"/></radialGradient></defs>
<path d="M21 50 V64 A29 9.5 0 0 0 79 64 V50Z" fill="url(#s)"/><path d="M21 50 A29 27 0 0 1 79 50 A29 9.5 0 0 1 21 50Z" fill="url(#d)" stroke="#8a0a1e" stroke-width="1.4"/><ellipse cx="40" cy="34" rx="9" ry="4.4" fill="#fff" opacity=".85" transform="rotate(-22 40 34)"/><ellipse cx="62" cy="47" rx="5" ry="1.6" fill="#fff" opacity=".4"/></svg>`
  };

  /* ---------- layers, bits that fly ---------- */
  let layer = null, fx = null, toys = [], curKey = null, mo = null, tidyT = 0, lastTidy = 0, alive = false, roam = null, roamIv = 0;
  const T = { count: 0, baskets: 0 };
  function fxLayer() { if (!fx || !fx.isConnected) { fx = el("div"); fx.id = "toyFx"; document.body.append(fx); } return fx; }
  function burst(x, y, opt) {
    opt = opt || {}; const n = opt.n || 10, L = fxLayer(), u = U();
    for (let i = 0; i < n; i++) {
      const kind = opt.kind || pick(["star", "dot", "dot"]), c = pick(opt.cols || COLS), s = rnd(1.6, 3.4) * u * (opt.size || 1);
      const b = el("div", "toy-bit" + (kind === "dot" ? " dot" : "")); b.style.width = b.style.height = s + "px";
      if (kind === "dot") b.style.background = c; else { b.style.backgroundImage = svgURI((FLAT[kind === "star" ? "bit" : kind] || FLAT.bit)(c)); b.style.backgroundSize = "contain"; }
      L.append(b);
      const a = opt.up ? rnd(-2.4, -0.75) : opt.down ? rnd(0.6, 2.5) : rnd(0, 6.283), d = rnd(7, 17) * u * (opt.reach || 1), dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      const an = anim(b, [{ transform: `translate(${x - s / 2}px,${y - s / 2}px) scale(.3) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${x - s / 2 + dx}px,${y - s / 2 + dy}px) scale(1) rotate(${rnd(-200, 200)}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x - s / 2 + dx * 1.15}px,${y - s / 2 + dy * 1.15 + (opt.fall || 6) * u}px) scale(.6) rotate(${rnd(-360, 360)}deg)`, opacity: 0 }],
      { duration: rnd(650, 1100) * (opt.slow || 1), easing: "cubic-bezier(.2,.7,.3,1)" });
      if (an) an.onfinish = () => b.remove(); else setTimeout(() => b.remove(), 900);
    }
  }
  const centre = (node) => { const r = node.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const rectOf = (n) => n.getBoundingClientRect();
  /** a picture / shape for a moment: centred on x, y, w × h */
  function fxDiv(cls, x, y, w, h, html) { const d = el("div", "toy-fx " + (cls || ""), html); d.style.left = x - w / 2 + "px"; d.style.top = y - h / 2 + "px"; d.style.width = w + "px"; d.style.height = h + "px"; fxLayer().append(d); return d; }
  function fxPic(svg, x, y, w, h) { const d = fxDiv("pic", x, y, w, h); d.style.backgroundImage = svgURI(svg); return d; }
  const end = (d, a, ms) => { if (a) a.onfinish = () => d.remove(); else setTimeout(() => d.remove(), ms || 1500); return a; };
  /** the part of the screen where the scene is: under the HUD row, above the teacher bar */
  function sceneBox() {
    const st = document.querySelector(document.body.classList.contains("playing") ? "#stage" : "#scan"), r = st ? st.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    let bottom = Math.min(r.bottom, innerHeight); const tk = document.querySelector("#talk.show"); if (tk) bottom = Math.min(bottom, tk.getBoundingClientRect().top);
    const hud = document.querySelector("#hud"), hb = hud ? hud.getBoundingClientRect().bottom : 0;
    const left = Math.max(0, r.left), top = Math.max(0, r.top, hb < innerHeight * 0.2 ? hb : 0), right = Math.min(innerWidth, r.right);
    return { left, top, right, bottom, width: right - left, height: Math.max(0, bottom - top) };
  }
  function sceneClip() { const b = sceneBox(), d = el("div", "toy-fx clip"); Object.assign(d.style, { left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" }); fxLayer().append(d); return [d, b]; }
  function rings(x, y, s, col, n = 3, gap = 200) {
    for (let i = 0; i < n; i++) later(i * gap, () => { const d = fxDiv("ring", x, y, s, s); d.style.borderColor = col; end(d, anim(d, [{ transform: "scale(.3)", opacity: 0.95 }, { transform: "scale(1.9)", opacity: 0 }], { duration: 900, easing: "ease-out" })); });
  }
  function bubble(text, x, y, ms = 1400) {
    const d = el("div", "toy-fx say", text); fxLayer().append(d); d.style.left = x + "px"; d.style.top = y + "px";
    return end(d, anim(d, [{ transform: "translate(-50%,-100%) scale(.2)", opacity: 0 }, { transform: "translate(-50%,-100%) scale(1.12)", opacity: 1, offset: 0.15 }, { transform: "translate(-50%,-100%) scale(1)", opacity: 1, offset: 0.25 }, { transform: "translate(-50%,-110%) scale(1)", opacity: 1, offset: 0.85 }, { transform: "translate(-50%,-130%) scale(.9)", opacity: 0 }], { duration: ms, easing: "ease-out" }));
  }
  /** a picture that flies from (x0,y0) to (x1,y1) on an arc */
  function flyArc(d, dx, dy, lift, ms, extra) {
    const kf = []; for (let i = 0; i <= 14; i++) { const k = i / 14; kf.push({ transform: `translate(${dx * k}px,${dy * k - lift * 4 * k * (1 - k)}px) ${extra ? extra(k) : ""}` }); }
    return anim(d, kf, { duration: ms, easing: "ease-in-out", fill: "forwards" });
  }
  function bump() {                       // every few taps something bigger happens, so it stays fresh
    T.count++; TC.Toys.count = T.count;
    if (T.count % 8 === 0) { sfx("sparkle"); toys.forEach((t, i) => later(i * 110, () => t.isConnected && !t.classList.contains("off") && !t._busy && MOVES.jump(t))); try { TC.confetti && TC.confetti(40); } catch (e) {} }
  }

  /* ---------- 3. the word of the tapped thing: shown (English big, Chinese small) and said by its clip ---------- */
  // clip key → [English as shown, Chinese]. Every key has a clip: in toy-voice.js (each word in ONE voice, Bella or Liam), or —
  // the words the game already says — in both full voices (el-words + voice-m). tools/need_audio.js reads this table between
  // the two markers and checks that every key has its clip.
  const WORDS = /*WORDS*/{
    "globe": ["globe", "地球儀"], "basketball": ["basketball", "籃球"], "beach ball": ["beach ball", "海灘球"], "balloon": ["balloon", "氣球"],
    "star": ["star", "星星"], "gift": ["gift", "禮物"], "drum": ["drum", "鼓"], "button": ["button", "按鈕"],
    "fan": ["fan", "電風扇"], "bell": ["bell", "鈴"], "siren": ["siren", "警報器"], "clock": ["clock", "時鐘"], "window": ["window", "窗戶"],
    "desk": ["desk", "書桌"], "door": ["door", "門"], "light": ["light", "燈"],
    "confetti": ["confetti", "彩色紙花"], "microphone": ["microphone", "麥克風"], "cup": ["cup", "杯子"], "on air": ["on air", "直播中"],
    "guest": ["guest", "貴賓"], "curtain": ["curtain", "布幕"], "audience": ["audience", "觀眾"], "tv": ["TV", "電視"],
    "hoop": ["hoop", "籃框"], "flag": ["flag", "旗子"],
    "letter a": ["A a", "字母"], "letter c": ["C c", "字母"], "letter d": ["D d", "字母"], "letter e": ["E e", "字母"], "letter f": ["F f", "字母"],
    "letter h": ["H h", "字母"], "letter j": ["J j", "字母"], "letter k": ["K k", "字母"], "letter m": ["M m", "字母"], "letter o": ["O o", "字母"],
    "letter q": ["Q q", "字母"], "letter r": ["R r", "字母"], "letter t": ["T t", "字母"], "letter v": ["V v", "字母"], "letter x": ["X x", "字母"],
    "letter y": ["Y y", "字母"],
    "speaker": ["speaker", "喇叭"], "turntable": ["turntable", "唱盤"], "disco ball": ["disco ball", "鏡球"], "music": ["music", "音樂"],
    "apple": ["apple", "蘋果"], "cookie": ["cookie", "餅乾"], "boy": ["boy", "男孩"], "girl": ["girl", "女孩"], "rooster": ["rooster", "公雞"],
    "ribbon": ["ribbon", "緞帶"],
    "heart": ["heart", "愛心"], "lunchbox": ["lunchbox", "便當盒"], "bandage": ["bandage", "OK繃"], "trophy": ["trophy", "獎盃"],
    "faucet": ["faucet", "水龍頭"], "thank you": ["thank you", "謝謝"], "goodbye": ["goodbye", "再見"], "ready": ["ready", "準備好了"],
    "good morning": ["good morning", "早安"], "okay": ["okay", "好的"], "good": ["good", "很好"], "chair": ["chair", "椅子"],
    "soap": ["soap", "肥皂"], "toothbrush": ["toothbrush", "牙刷"], "mask": ["mask", "口罩"], "juice": ["juice", "果汁"], "cloth": ["cloth", "抹布"],
    "water": ["water", "水"], "book": ["book", "書"], "drink": ["drink", "飲料"], "dj": ["DJ", "DJ"], "record": ["record", "唱片"],
    "rest": ["rest", "休息"], "great": ["great", "很棒"], "run": ["run", "跑"], "teddy bear": ["teddy bear", "泰迪熊"], "moon": ["moon", "月亮"],
    "school bus": ["school bus", "校車"]
  }/*END*/;
  const TOY_WORD = { globe: "globe", bball: "basketball", beach: "beach ball", balloon: "balloon", star: "star", gift: "gift", drum: "drum", button: "button" };
  // the pictures (TC.art names) that float on the START screen or jump out of the gift box → their word
  const ART_WORD = { "rq-bell": "bell", "rq-heart": "heart", "rq-lunchbox": "lunchbox", "rq-bandage": "bandage", star: "star", trophy: "trophy", "rq-desk": "desk", "rq-tap": "faucet",
    "talk-welcome": "thank you", "talk-bye": "goodbye", "talk-mic": "microphone", "talk-ready": "ready", "talk-tv": "tv", "talk-basketball": "basketball", "talk-mug": "cup",
    "talk-morning": "good morning", "talk-okay": "okay", "talk-good": "good", "talk-chair": "chair",
    "tpr-soap": "soap", "tpr-brush": "toothbrush", "tpr-mask": "mask", "tpr-juice": "juice", "tpr-cloth": "cloth",
    "p-water": "water", "p-light": "light", "p-book": "book", "p-drink": "drink", "p-brush": "toothbrush", "p-lunchbox": "lunchbox", "p-fan": "fan", "p-window": "window",
    "chant-dj": "dj", "chant-ball": "disco ball", "chant-vinyl": "record", "chant-rest": "rest", "chant-thumb": "great", "chant-run": "run",
    "st-rooster": "rooster", "st-clock": "clock", "st-teddy": "teddy bear", "st-moon": "moon", "st-boy": "boy", "st-girl": "girl", "st-bus": "school bus",
    "st-apple": "apple", "st-snack": "cookie", mic: "microphone", gift: "gift" };
  // the scene things (the stories of ACT below) → their word
  const ACT_WORD = { fan: "fan", bell: "bell", siren: "siren", clock: "clock", win: "window", desk: "desk", door: "door", lamp: "light",
    mug: "cup", mic: "microphone", onair: "on air", gsign: "guest", cur: "curtain", crowd: "audience", bug: "tv", cannon: "confetti",
    speaker: "speaker", decks: "turntable", mirror: "disco ball", striker: "music", ribbon: "ribbon",
    bite: (n) => (/snack/.test(n.alt || "") ? "cookie" : /apple/.test(n.alt || "") ? "apple" : ""),
    cast: (n) => (/rooster/.test(n.alt || "") ? "rooster" : /girl/.test(n.alt || "") ? "girl" : /boy/.test(n.alt || "") ? "boy" : ""),
    letter: (n) => { const c = (n.textContent || "").trim().toLowerCase(); return /^[a-z]$/.test(c) ? "letter " + c : ""; },
    float: (n) => ART_WORD[n.alt] || "" };
  const BELOW = { cast: 1, cur: 1, clock: 1 };   // these show their own bubble (or a cuckoo) above: their word goes below
  // the main picture of the question in each gate: a word label never covers it (gate 4: the monster shows the letter to find)
  const AVOID = { rescue: ".rq .card.show", talk: ".tk .tv", monster: ".g4 .mon,.g4 .cards", tpr: ".tpr .ring" };
  // background things that answer by coordinates (pointer-events: none): a tap on these pictures in front never reaches them
  const COVER = { monster: ".g4 .mon,.g4 .cards,.g4 .fin" };
  const inSel = (sel, x, y) => !!sel && [...document.querySelectorAll(sel)].some((n) => { const r = shown(n); return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  const wordOf = (act, n) => { const w = ACT_WORD[act]; try { return (typeof w === "function" ? w(n) : w) || ""; } catch (e) { return ""; } };
  /** the clip of a word: [file, voice] — the toy words first, else Bella or Liam at random from the two full sets; never a computer voice */
  function clipFor(key) {
    const TV = window.TC_TOY_VOICE || {}; if (TV[key]) return TV[key];
    const E = window.TC_EL_AUDIO || {}, M = window.TC_VOICE_M || {}, can = [];
    if (E[key] && E[key].file) can.push([E[key].file, "f"]);
    if (M[key]) can.push([M[key], "m"]);
    return can.length ? pick(can) : null;
  }
  let wordAu = null, wordEl = null, wordT = 0, lastWord = "", lastAt = 0;
  const auCache = {}, said = [];
  /** stop the word that is playing (TC.quiet calls this the moment Ollie starts to speak) */
  function hush() { clearTimeout(wordT); wordT = 0; if (wordAu) { try { wordAu.pause(); } catch (e) {} wordAu = null; } }
  /** another word (e.g. the picture out of the gift box) is being said or waits for Ollie: a second tap on a busy thing
      does not cut it off (its own word, though, simply starts again) */
  const saying = (key) => lastWord !== key && !!(wordT || (wordAu && !wordAu.paused && !wordAu.ended));
  function playWord(key, tries) {
    const c = clipFor(key); if (!c) return false;
    if (TC.isQuiet && TC.isQuiet()) {    // Ollie is talking (or has only just stopped): wait for him — up to 2.5 s, then the word stays silent
      if (tries < 10) wordT = setTimeout(() => playWord(key, tries + 1), 250);
      return true;
    }
    hush();
    const src = TC.fileSrc ? TC.fileSrc(c[0]) : "assets/audio/" + c[0], au = auCache[src] || (auCache[src] = new Audio(src));
    try { au.currentTime = 0; } catch (e) {}
    const vol = TC.cfg && TC.cfg.volume != null ? +TC.cfg.volume : 0.9;
    au.volume = Math.max(0, Math.min(1, vol * (TC.voiceGain ? TC.voiceGain(c[1]) : 1)));
    wordAu = au; au.onended = () => { if (wordAu === au) wordAu = null; };
    said.push({ key, voice: c[1], at: Date.now() }); if (said.length > 40) said.shift();
    try { const p = au.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    return true;
  }
  /** the label: English big, Chinese small — above the thing (or below it), kept inside the scene */
  function showWord(key, r, below, heard) {
    const w = WORDS[key]; if (!w) return null;
    if (wordEl) wordEl.remove();
    const d = el("div", "toy-fx word" + (heard ? " spk" : ""), `<b>${w[0]}</b><small>${w[1]}</small>`); fxLayer().append(d); wordEl = d;
    const box = sceneBox(), W = d.offsetWidth, H = d.offsetHeight, gap = Math.max(6, innerHeight * 0.012), mx = 6 + W * 0.07;   // room for the pop-in (scale 1.12)
    const top = Math.max(4, box.top + 2) + H * 0.13, bottom = Math.min(innerHeight - 4, (box.bottom || innerHeight) - 2);
    const cx = (v) => Math.max(mx, Math.min(innerWidth - W - mx, v)), midY = r.top + r.height / 2 - H / 2;
    const up = [cx(r.left + r.width / 2 - W / 2), r.top - gap - H], down = [cx(r.left + r.width / 2 - W / 2), r.bottom + gap];
    const cand = (below ? [down, up] : [up, down]).concat([[r.left - gap - W, midY], [r.right + gap, midY]]);
    const ok = (p) => p[0] >= mx && p[0] + W <= innerWidth - mx && p[1] >= top && p[1] + H <= bottom;
    const keep = [...document.querySelectorAll(AVOID[curKey] || "#-none")].map(shown).filter(Boolean);
    const free = (p) => !keep.some((k) => hit(k, { left: p[0], top: p[1], right: p[0] + W, bottom: p[1] + H }, 4));
    let pos = cand.find((p) => ok(p) && free(p)) || cand.find(ok);
    if (!pos) pos = [cx(r.left + r.width / 2 - W / 2), Math.max(top, Math.min(bottom - H, r.top + gap))];
    d.style.left = pos[0] + "px"; d.style.top = pos[1] + "px";
    const a = anim(d, [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.08 }, { transform: "scale(1)", opacity: 1, offset: 0.14 },
      { transform: "scale(1)", opacity: 1, offset: 0.86 }, { transform: "translateY(-12%) scale(.92)", opacity: 0 }], { duration: 2400, easing: "ease-out" });
    if (a) a.onfinish = () => { d.remove(); if (wordEl === d) wordEl = null; }; else setTimeout(() => d.remove(), 2400);
    return d;
  }
  /** show the word of a tapped thing and say it. `at` is the thing (an element) or a box {left, top, right, bottom, width, height} */
  function sayWord(key, at, below) {
    if (!key || !WORDS[key] || !at) return;
    const now = Date.now(); if (key === lastWord && now - lastAt < 700) return; lastWord = key; lastAt = now;
    let r = at.getBoundingClientRect ? at.getBoundingClientRect() : at;
    if (r.height > innerHeight * 0.45 && at._tapAt) { const [x, y] = at._tapAt, s = innerHeight * 0.06; r = { left: x - s, right: x + s, top: y - s, bottom: y + s, width: 2 * s, height: 2 * s }; }
    hush(); const heard = !!clipFor(key); showWord(key, r, below, heard); if (heard) playWord(key, 0);
  }

  /* ---------- the toys' own tricks ---------- */
  const J = (t) => t.querySelector(".ty-j");
  const busy = (t, ms) => { t._busy = true; t.classList.add("busy"); later(ms, () => { t._busy = false; t.classList.remove("busy"); tidySoon(); }); };
  const MOVES = {
    jump: (t) => anim(J(t), [{ transform: "translateY(0) scale(1,1)" }, { transform: "translateY(4%) scale(1.14,.82)", offset: 0.14 }, { transform: "translateY(-78%) scale(.92,1.1)", offset: 0.5 }, { transform: "translateY(0) scale(1.12,.86)", offset: 0.84 }, { transform: "translateY(0) scale(1,1)" }], { duration: 760, easing: "ease-out" }),
    wob: (t) => anim(J(t), [{ transform: "rotate(0)" }, { transform: "rotate(-18deg)" }, { transform: "rotate(15deg)" }, { transform: "rotate(-9deg)" }, { transform: "rotate(5deg)" }, { transform: "rotate(0)" }], { duration: 700, easing: "ease-in-out" })
  };
  function react(t) {
    if (t._busy) { const k = TOY_WORD[t.dataset.toy]; if (!saying(k)) sayWord(k, t); return; }   // still busy with its trick: no second trick, but the tap still shows and says its word
    const [x, y] = centre(t), kind = t.dataset.toy;
    bump(); roamHide(); sayWord(TOY_WORD[kind], t);
    if (SPECIAL[kind] && SPECIAL[kind](t, x, y)) return;
    MOVES.jump(t); sfx("pop"); burst(x, y, { n: 7 });
  }
  /* the push-button: every press something different comes out of it */
  const BUTTON = [
    function confetti(x, y) { sfx("levelup"); burst(x, y, { n: 30, up: true, reach: 2.2 }); try { TC.confetti && TC.confetti(60); } catch (e) {} },
    function rocket(x, y, t) {            // a rocket takes off and bursts into stars at the top
      const u = t.offsetWidth, d = fxPic(DRAW.rocket, x, y, u * 0.45, u * 0.9), H = y + u * 0.5; SND.rocket();
      const a = anim(d, [{ transform: "translateY(0) rotate(0deg)" }, { transform: `translateY(${-H * 0.15}px) rotate(-4deg)`, offset: 0.3 }, { transform: `translateY(${-H * 0.55}px) rotate(4deg)`, offset: 0.65 }, { transform: `translateY(${-H * 0.92}px) rotate(0deg)`, opacity: 1, offset: 0.9 }, { transform: `translateY(${-H}px)`, opacity: 0 }], { duration: 1500, easing: "cubic-bezier(.5,0,.8,.6)" });
      end(d, a); const iv = setInterval(() => { if (!d.isConnected) return clearInterval(iv); const r = d.getBoundingClientRect(); burst(r.left + r.width / 2, r.bottom, { n: 2, kind: "dot", cols: ["#fff", "#ffe8b0", "#dfe7ff"], down: true, size: 1.4, reach: 0.3 }); }, 60);
      later(1350, () => { clearInterval(iv); SND.boom(); burst(x, Math.max(innerHeight * 0.14, y - H * 0.92), { n: 30, kind: "star", reach: 2, cols: ["#ffe066", "#ff5fa2", "#4cc9ff", "#fff"] }); sfx("sparkle"); });
    },
    function balloons(x, y, t) {          // four balloons float up and away
      const u = t.offsetWidth; sfx("pop");
      for (let i = 0; i < 4; i++) later(i * 160, () => { const c = COLS[(i + 1) % COLS.length], w = u * 0.42;
        const d = fxDiv("pic", x, y, w, w * 1.5, `<svg viewBox="0 0 40 60"><path d="M20 38 Q24 50 18 60" stroke="#fff" stroke-width="1.4" fill="none"/><ellipse cx="20" cy="18" rx="16" ry="18" fill="${c}"/><ellipse cx="14" cy="11" rx="4" ry="6" fill="#fff" opacity=".6" transform="rotate(-20 14 11)"/><path d="M17 36 L23 36 L20 40Z" fill="${c}"/></svg>`);
        const sx = rnd(-14, 14) * U(); sfx("catch");
        end(d, flyArc(d, sx, -(y + u), -rnd(2, 6) * U(), rnd(2600, 3400), (k) => `rotate(${Math.sin(k * 12) * 10}deg)`)); });
    },
    function fireworks(x, y) {            // whistles up, then three bursts of stars
      for (let i = 0; i < 3; i++) later(i * 420, () => { const tx = Math.min(innerWidth * 0.9, Math.max(innerWidth * 0.1, x + rnd(-28, 28) * U())), ty = innerHeight * rnd(0.14, 0.32);
        const d = fxDiv("", x, y, U() * 1.2, U() * 1.2); d.style.borderRadius = "50%"; d.style.background = "#fff6c0"; d.style.boxShadow = "0 0 1.4vh #ffd23d"; SND.whistle();
        end(d, anim(d, [{ transform: "translate(0,0)" }, { transform: `translate(${tx - x}px,${ty - y}px)`, opacity: 1 }], { duration: 600, easing: "ease-out" }));
        later(600, () => { d.remove(); SND.boom(); burst(tx, ty, { n: 26, kind: pick(["star", "dot"]), reach: 1.7, cols: [pick(COLS), pick(COLS), "#fff"], fall: 10, slow: 1.4 }); }); });
    }
  ];
  const SPECIAL = {
    balloon(t, x, y) {                    // it puffs up, bigger and bigger … POP! — and a new one in another colour grows back
      busy(t, 2700); const j = J(t);
      const a = anim(j, [{ transform: "scale(1)" }, { transform: "scale(1.22,1.16)", offset: 0.2 }, { transform: "scale(1.14)", offset: 0.3 }, { transform: "scale(1.42,1.34)", offset: 0.52 }, { transform: "scale(1.34)", offset: 0.62 }, { transform: "scale(1.66,1.56)", offset: 0.86 }, { transform: "scale(1.74,1.5)" }], { duration: 1300, easing: "ease-in", fill: "forwards" });
      [0, 0.4, 0.76].forEach((k, i) => later(k * 1300, () => SND.puff(i)));
      later(1300, () => { if (a) a.cancel(); sfx("pop"); noise(0, 0.14, 0.45, 1400); burst(x, y - t.offsetHeight * 0.1, { n: 20, cols: [t._col, "#fff", t._col], reach: 1.5 }); j.style.visibility = "hidden";
        later(800, () => { if (!t.isConnected) return; paintBalloon(t, pick(COLS.filter((c) => c !== t._col))); j.style.visibility = "";
          anim(j, [{ transform: "scale(.05)" }, { transform: "scale(1.15)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 600, easing: "ease-out" }); sfx("catch"); }); });
      return true;
    },
    star(t, x) {                          // a shooting star: it zooms round a loop with a sparkly tail and lands back
      busy(t, 1600); sfx("whoosh"); const j = J(t), u = t.offsetWidth, R = u * 1.25, dir = x < innerWidth / 2 ? 1 : -1, kf = [];
      for (let i = 0; i <= 24; i++) { const a = (i / 24) * 6.283; kf.push({ transform: `translate(${dir * Math.sin(a) * R}px,${(Math.cos(a) - 1) * R}px) rotate(${dir * i * 30}deg) scale(${1 + Math.sin(a / 2) * 0.35})` }); }
      anim(j, kf, { duration: 1500, easing: "ease-in-out" });
      const iv = setInterval(() => { if (!t.isConnected) return clearInterval(iv); const r = j.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { n: 2, kind: "star", cols: ["#fff3a6", "#ffd23d", "#fff"], size: 0.6, reach: 0.25 }); }, 60);
      later(1500, () => { clearInterval(iv); sfx("sparkle"); });
      return true;
    },
    drum(t, x, y) {                       // it plays a little beat: boom – tak – boom boom – tak!
      busy(t, 1200); const j = J(t);
      [["kick", 0], ["snare", 250], ["kick", 500], ["kick", 625], ["snare", 875]].forEach(([s, ms]) => later(ms, () => { sfx(s); if (s === "snare") sfx("hat");
        anim(j, [{ transform: "scale(1)" }, { transform: s === "kick" ? "scale(1.14,.86)" : "scale(.94,1.06) rotate(-4deg)" }, { transform: "scale(1)" }], { duration: 170 });
        burst(x, y - t.offsetHeight * 0.35, { n: 2, kind: "note", up: true, size: 1.1, reach: 0.8 }); }));
      return true;
    },
    gift(t, x, y) {                       // something different jumps out of the box every time — and says its word
      busy(t, 1900); MOVES.jump(t); sfx("pop");   // busy until the picture has said its word (at 0.85 s): a second tap must not cut it off
      // only pictures whose word we can show and say (ART_WORD; the gift box itself is left out)
      const names = TC.ART ? Object.keys(ART_WORD).filter((n) => n !== "gift" && typeof TC.ART[n] === "function" && WORDS[ART_WORD[n]]) : [];
      let src = "", name = ""; if (names.length && TC.art) { try { name = pick(names); src = TC.art(name); } catch (e) {} }
      if (!src) { burst(x, y, { n: 12, kind: "heart", up: true }); return true; }
      const im = new Image(); im.src = src; im.className = "toy-fx pic"; im.draggable = false; fxLayer().append(im); const w = t.offsetWidth * 0.9;
      Object.assign(im.style, { width: w + "px", height: w + "px", left: x - w / 2 + "px", top: y - w / 2 + "px", objectFit: "contain" });
      const u = U(), sx = rnd(-10, 10) * u;
      later(850, () => { const cx = x + sx * 0.55, cy = y - 16.3 * u; sayWord(ART_WORD[name], { left: cx - w / 2, right: cx + w / 2, top: cy - w / 2, bottom: cy + w / 2, width: w, height: w }); });
      end(im, anim(im, [{ transform: "translate(0,0) scale(.1) rotateY(0deg)", opacity: 1 }, { transform: `translate(${sx * 0.5}px,${-16 * u}px) scale(1.15) rotateY(360deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${sx * 0.8}px,${-17 * u}px) scale(1) rotateY(720deg)`, opacity: 1, offset: 0.8 }, { transform: `translate(${sx}px,${-20 * u}px) scale(.6) rotateY(900deg)`, opacity: 0 }], { duration: 1700, easing: "ease-out" }));
      later(350, () => sfx("sparkle")); burst(x, y - t.offsetHeight * 0.2, { n: 10, up: true }); return true;
    },
    button(t, x, y) {
      busy(t, 1700); t.classList.add("press"); sfx("click"); tone(140, 0, 0.12, "sine", 0.4, 70); later(240, () => t.classList.remove("press"));
      let k; do { k = (Math.random() * BUTTON.length) | 0; } while (k === t._last && BUTTON.length > 1); t._last = k;
      later(180, () => BUTTON[k](x, y - t.offsetHeight * 0.25, t)); return true;
    },
    bball(t, x, y) {
      if (curKey === "tpr" && t.dataset.when === "play") return shoot(t);
      busy(t, 1000); const j = J(t), kf = [];             // elsewhere: a quick dribble
      for (let i = 0; i < 4; i++) kf.push({ transform: "translateY(0) scale(1.1,.9)" }, { transform: `translateY(${-30 + i * 5}%) scale(1)` });
      kf.push({ transform: "translateY(0)" }); anim(j, kf, { duration: 900, easing: "ease-in-out" });
      for (let i = 0; i < 4; i++) later(i * 225, () => sfx("kick")); return true;
    },
    beach(t) {                            // big bounces, smaller and smaller — boing, boing, boing
      busy(t, 2000); const j = J(t);
      anim(j, [{ transform: "translateY(0) scale(1,1) rotate(0deg)" }, { transform: "translateY(5%) scale(1.16,.84)", offset: 0.05 },
        { transform: "translateY(-170%) scale(.95,1.05) rotate(180deg)", offset: 0.25 }, { transform: "translateY(0) scale(1.2,.8) rotate(360deg)", offset: 0.45 },
        { transform: "translateY(-95%) scale(1) rotate(450deg)", offset: 0.6 }, { transform: "translateY(0) scale(1.14,.86) rotate(540deg)", offset: 0.74 },
        { transform: "translateY(-42%) scale(1) rotate(600deg)", offset: 0.85 }, { transform: "translateY(0) scale(1.06,.94) rotate(660deg)", offset: 0.94 }, { transform: "translateY(0) scale(1) rotate(720deg)" }], { duration: 1900, easing: "linear" });
      [[0, 1], [0.45, 0.8], [0.74, 0.55], [0.94, 0.3]].forEach(([k, v]) => later(k * 1900, () => SND.boing(v))); return true;
    },
    globe(t, x, y) {                      // it spins fast and a little aeroplane flies round the world
      busy(t, 2300); t._v = pick([-1, 1]) * 64; spinLoop(t); MOVES.jump(t); sfx("whoosh");
      const u = t.offsetWidth, p = fxPic(FLAT.plane, x, y, u * 0.4, u * 0.4), kf = [];
      for (let i = 0; i <= 36; i++) { const a = (i / 36) * 6.283 * 1.5, front = Math.sin(a) > 0;
        kf.push({ transform: `translate(${Math.cos(a) * u * 0.82}px,${Math.sin(a) * u * 0.3 - u * 0.05}px) ${front ? "scaleX(-1) " : ""}rotate(20deg) scale(${front ? 1 : 0.7})`, opacity: front ? 1 : 0.35 }); }
      kf.push({ transform: `translate(${u * 2}px,${-u * 2}px) rotate(-20deg) scale(.5)`, opacity: 0 });
      end(p, anim(p, kf, { duration: 2200, easing: "linear" })); later(600, () => tone(700, 0, 1.2, "sine", 0.05, 500));
      burst(x, y, { n: 6, kind: "heart", cols: ["#ff5fa2", "#ff8a3d", "#fff"] }); return true;
    }
  };

  /* ---------- turning with a finger ---------- */
  function applySpin(t) {
    if (t._ball) { const w = t._ball.offsetWidth * 2 || 1; let o = t._a % w; if (o > 0) o -= w; t._off.style.transform = `translateX(${o}px)`; }
    else if (t._rot) t._rot.style.transform = `rotateY(${t._a}deg)`;
  }
  function spinLoop(t) {
    if (t._raf) return;
    const step = () => { t._raf = 0; if (!t.isConnected) return; t._a += t._v * (t._ball ? t._ball.offsetWidth / 90 : 1); t._v *= 0.955; applySpin(t); if (Math.abs(t._v) > 0.25) t._raf = requestAnimationFrame(step); };
    t._raf = requestAnimationFrame(step);
  }
  const HOT = "button,a,input,select,textarea,label,.pick-btn,.abc-btn,[role=button],[onclick],.lr-b,.home-link";
  function wire(t) {
    let down = null;
    t.addEventListener("pointerdown", (e) => {
      // a button of the game under the toy always wins: hide the toy and pass the tap on
      const under = document.elementsFromPoint(e.clientX, e.clientY).find((n) => !n.closest("#toyLayer") && n.closest(HOT));
      if (under) { t.classList.add("off"); const b = under.closest(HOT); setTimeout(() => { try { b.click(); } catch (er) {} }, 0); e.stopPropagation(); return; }
      e.stopPropagation(); e.preventDefault(); try { TC.ac && TC.ac(); } catch (er) {}
      try { t.setPointerCapture(e.pointerId); } catch (er) {}
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, t: Date.now(), moved: 0, v: 0 }; t._v = 0; t.style.cursor = "grabbing";
    });
    t.addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - down.lx; down.lx = e.clientX; down.moved += Math.abs(dx); down.v = dx; t._a += t._ball ? dx : dx * 1.4; applySpin(t); });
    const up = () => { if (!down) return; const d = down; down = null; t.style.cursor = "";
      if (d.moved < 12 && Date.now() - d.t < 600) { react(t); return; }
      t._v = Math.max(-60, Math.min(60, d.v * (t._ball ? 1 : 1.4))); spinLoop(t);
      if (Math.abs(t._v) > 9) { sfx("whoosh"); const [x, y] = centre(t); burst(x, y, { n: 6 }); bump(); } };
    t.addEventListener("pointerup", up); t.addEventListener("pointercancel", up);
    ["click", "mousedown", "touchstart"].forEach((n) => t.addEventListener(n, (e) => e.stopPropagation(), { passive: true }));
  }

  /* ---------- building a toy ---------- */
  function paintBalloon(t, c) { t._col = c; t.style.setProperty("--bc", c); t.querySelector(".ty-strip").style.backgroundImage = svgURI(TEX.balloon(c)); }
  function make(kind, when) {
    const t = el("div", "toy"); t.dataset.toy = kind; t.dataset.when = when; t.setAttribute("aria-hidden", "true"); t._a = 0; t._v = 0;
    t.style.setProperty("--bd", (-rnd(0, 5)).toFixed(2) + "s"); t.style.setProperty("--rs", rnd(5.5, 8.5).toFixed(1) + "s");
    let inner = "";
    if (kind === "globe" || kind === "bball" || kind === "beach" || kind === "balloon")
      inner = `<div class="ty-ball"><div class="ty-off"><div class="ty-strip"></div></div></div>` + (kind === "balloon" ? `<i class="ty-knot"></i><i class="ty-str"></i>` : "");
    else if (kind === "gift")
      inner = `<div class="ty-p"><div class="ty-cube"><div class="ty-rot"><div class="ty-spin">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="ty-f f${i}"></i>`).join("")}<i class="ty-bow"></i><i class="ty-bow b2"></i></div></div></div></div>`;
    else if (kind === "button") inner = `<i class="ty-bb"></i><i class="ty-cap"></i>`;
    else { const n = 7, th = 0.02;
      inner = `<div class="ty-p"><div class="ty-rot"><div class="ty-spin">${Array.from({ length: n }, (_, i) => `<i class="ty-l${i > 0 && i < n - 1 ? " mid" : ""}" style="transform:translateZ(calc(var(--ts)*${((i - (n - 1) / 2) * th).toFixed(3)}))"></i>`).join("")}</div></div></div>`; }
    t.innerHTML = `<i class="ty-sh"></i>${kind === "balloon" ? "" : '<i class="ty-pad"></i>'}<div class="ty-b"><div class="ty-j">${inner}</div></div>`;
    t._ball = t.querySelector(".ty-ball"); t._off = t.querySelector(".ty-off"); t._rot = t.querySelector(".ty-rot");
    if (kind === "balloon") { paintBalloon(t, pick(COLS)); t.querySelector(".ty-sh").style.display = "none"; }
    else if (t._ball) t.querySelector(".ty-strip").style.backgroundImage = svgURI(TEX[kind]);
    else if (kind === "gift") t.querySelectorAll(".ty-bow").forEach((b) => (b.style.backgroundImage = svgURI(FLAT.bow)));
    else if (kind === "button") { t.querySelector(".ty-bb").style.backgroundImage = svgURI(DRAW.btnBase); t.querySelector(".ty-cap").style.backgroundImage = svgURI(DRAW.btnCap); }
    else t.querySelectorAll(".ty-l").forEach((l) => (l.style.backgroundImage = svgURI(FLAT[kind])));
    if (TC.tapHint) { t._hint = TC.tapHint(); t._hint.style.setProperty("--hd", (-rnd(0, 1.5)).toFixed(2) + "s"); t.append(t._hint); }
    wire(t); return t;
  }

  /* ---------- where the toys stand: [toy, x%, y%(, size)] for a wide screen, then for a 4:3 screen ---------- */
  const SETS = {
    rescue: { wide: [["button", 61, 56.5, 0.78]], tall: [["button", 90, 60]], clear: ".rq .card.show,.rq .ollie,.rq .bub.show,.rq .board,.rq .clk,.rq .desk,.rq .fan,.rq .win" },
    talk: { wide: [["balloon", 10.5, 44]], tall: [["balloon", 30, 66]], clear: ".tk .seat,.tk .tv,.tk .desk,.tk .meter,.tk .onair,.tk .gsign,.tk .cannon" },
    tpr: { wide: [["bball", 88, 59], ["beach", 15, 59], ["star", 7.5, 43]], tall: [["bball", 88, 60], ["beach", 14, 60], ["star", 7, 50]], clear: ".tpr .nosay,.tpr .ring,.tpr .next" },
    monster: { wide: [["gift", 8, 49], ["balloon", 90, 40], ["globe", 91, 20]], tall: [["gift", 8, 44], ["balloon", 91, 44], ["globe", 91, 24]], clear: ".g4 .mon,.g4 .cards .slot", room: ".g4 .bubble,.g4 .slots" },   // (2026-12-08: the globe and the balloon stood ON the monster's speech bubble and its plate — "room": see tidy())
    chant: { wide: [["drum", 7.5, 43], ["star", 92.5, 40]], tall: [["drum", 8, 38], ["star", 92, 38]], clear: ".g5 .decks,.g5 .spk", hands: ".g5 .av,.g5 .dj" },
    story: { wide: [["button", 4.2, 59], ["star", 95.8, 59], ["globe", 93.5, 20]], tall: [["button", 7, 66], ["star", 93, 66], ["globe", 93, 52]], clear: ".g6>img.prop", hands: ".g6 .idle-cast" },
    quiz: { wide: [["globe", 7.5, 46], ["balloon", 92.5, 30], ["gift", 92.5, 54], ["star", 7.5, 63]], tall: [["globe", 8, 40], ["balloon", 92, 30], ["gift", 92, 52], ["star", 8, 58]], clear: "" },
    start: { wide: [["globe", 31, 21], ["beach", 31, 88], ["balloon", 93, 21.5]], tall: [["globe", 36, 19], ["beach", 33, 90], ["balloon", 93, 24]],
      clear: "#scan h1,#startBtn,#scan .lvl-now,#scan .school-row,#scan .genre,#scan .sub,#scan .scan-badge,#scan .scan-o3,#scan .scan-top" }
  };
  function place() {
    const tall = innerWidth / innerHeight < 1.55;
    toys.forEach((t) => { const s = (tall ? t._slot.tall : t._slot.wide) || t._slot.wide; t.style.left = s[1] + "%"; t.style.top = s[2] + "%"; if (s[3]) t.style.setProperty("--ts", `calc(min(8.4vw,13vh)*${s[3]})`); else t.style.removeProperty("--ts"); });
  }
  const hit = (a, b, pad) => !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
  /** where a thing is laid out: its pop-in (still invisible, still small) does not count — for a set's "room" list */
  const laidOut = (n) => { const op = n.offsetParent, w = n.offsetWidth, hh = n.offsetHeight; if (!op || !w || !hh) return null;
    const pr = op.getBoundingClientRect(), left = pr.left + op.clientLeft + n.offsetLeft, top = pr.top + op.clientTop + n.offsetTop; return { left, top, right: left + w, bottom: top + hh, width: w, height: hh }; };
  const shown = (n) => { const r = n.getBoundingClientRect(); if (!r.width || !r.height) return null; const cs = getComputedStyle(n); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return null; return r; };
  /* where the hand beside a toy goes: [name, x side, y side, how it points]; the tip touches the toy, the hand lies outward */
  const CORNERS = { br: [1, 1, -40], bl: [-1, 1, 40], tr: [1, -1, -140], tl: [-1, -1, 140], r: [1, 0, -90], l: [-1, 0, 90], b: [0, 1, 0], t: [0, -1, 180] };
  const tipK = (cx, cy) => (cx && cy ? 0.36 : 0.42);       // how far from the toy's middle the fingertip is, in toy widths
  /** the box the hand covers: from just behind its fingertip out along its arm, about half a hand wide */
  function handBox(x, y, w, cx, cy) {
    const hs = w * 0.5, L = Math.hypot(cx, cy), dx = cx / L, dy = cy / L, k = tipK(cx, cy), tx = x + cx * w * k, ty = y + cy * w * k, xs = [], ys = [];
    for (const a of [-0.3 * hs, 1.25 * hs]) for (const b of [-0.45 * hs, 0.45 * hs]) { xs.push(tx + dx * a - dy * b); ys.push(ty + dy * a + dx * b); }
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }
  /* hide every toy (or its hand) that would lie over a button, the teacher bar, the HUD, the home badge or the main picture of the scene */
  function tidy() {
    if (!layer || !layer.isConnected) return; lastTidy = Date.now();
    const playing = document.body.classList.contains("playing"), set = SETS[playing ? curKey : "start"] || SETS.quiz;
    const sel = HOT + ",#hud>*,.big-emb,[data-toys-clear],#talk.show" + (set.clear ? "," + set.clear : "") + (playing ? "" : "," + SETS.start.clear);
    const rects = []; document.querySelectorAll(sel).forEach((n) => { if (n.closest("#toyLayer,#toyFx")) return; if (n.offsetParent === null && getComputedStyle(n).position !== "fixed") return; const r = shown(n); if (r && r.width * r.height < innerWidth * innerHeight * 0.8) rects.push(r); });
    // "room": the place a thing pops INTO is free from the moment the thing is in the page (gate 4's speech bubble and plate wait
    // invisibly while the monster hops in, then pop up from a fifth of their size: the toys have stepped aside by then)
    if (playing && set.room) document.querySelectorAll(set.room).forEach((n) => { const r = laidOut(n); if (r) rects.push(r); });
    const soft = []; if (playing && set.hands) document.querySelectorAll(set.hands).forEach((n) => { const r = shown(n); if (r) soft.push({ left: r.left + r.width * 0.14, right: r.right - r.width * 0.14, top: r.top + r.height * 0.1, bottom: r.bottom }); });   // the drawn child, not its empty margins   // a hand never lies on a character's face
    const talk = document.querySelector("#talk"); let floor = innerHeight;
    if (playing && talk) floor = innerHeight - talk.offsetHeight - parseFloat(getComputedStyle(talk).bottom || 0);   // the place the teacher bar slides into is always kept free
    const pad = Math.min(innerWidth, innerHeight) * 0.008, onScreen = (b) => b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= floor;
    const mine = toys.filter((t) => t.dataset.when === (playing ? "play" : "start")), taken = [];
    mine.forEach((t) => {
      const w = t.offsetWidth, r0 = t._box || (t._box = {}); const x = parseFloat(t.style.left) / 100 * innerWidth, y = parseFloat(t.style.top) / 100 * innerHeight;
      r0.left = x - w / 2; r0.right = x + w / 2; r0.top = y - w / 2; r0.bottom = y + w * 0.62; t._c = [x, y, w];
      const bad = r0.bottom > floor || r0.left < 0 || r0.right > innerWidth || rects.some((r) => hit(r0, r, pad));
      if (!t._busy) t.classList.toggle("off", bad);
      if (!t.classList.contains("off")) taken.push(r0);
    });
    mine.forEach((t) => {                 // then a free corner for each toy's hand (the one it has, if it is still free)
      if (!t._hint || t.classList.contains("off")) return;
      const [x, y, w] = t._c, sx = x < innerWidth / 2 ? 1 : -1, order = [t._corner, sx > 0 ? "br" : "bl", sx > 0 ? "tr" : "tl", sx > 0 ? "r" : "l", "b", "t", sx > 0 ? "bl" : "br", sx > 0 ? "tl" : "tr", sx > 0 ? "l" : "r"].filter(Boolean);
      t._why = [];
      const ok = order.find((c) => { const [cx, cy] = CORNERS[c], b = handBox(x, y, w, cx, cy), r1 = !onScreen(b) ? "screen" : rects.some((r) => hit(b, r, pad)) ? "thing" : soft.some((r) => hit(b, r, 0)) ? "face" : taken.some((r) => r !== t._box && hit(b, r, 0)) ? "toy" : ""; t._why.push(c + ":" + (r1 || "ok")); return !r1; });
      t.classList.toggle("nohint", !ok); if (!ok) return;
      const [cx, cy, rot] = CORNERS[ok]; t._corner = ok; taken.push(handBox(x, y, w, cx, cy));
      const k = tipK(cx, cy) * 100; t._hint.style.setProperty("--hx", 50 + cx * k + "%"); t._hint.style.setProperty("--hy", 50 + cy * k + "%"); t._hint.style.setProperty("--hr", rot + "deg");
    });
  }
  function tidySoon() { if (tidyT) return; tidyT = setTimeout(() => { tidyT = 0; tidy(); }, Math.max(60, 350 - (Date.now() - lastTidy))); }

  /* ---------- the gym: the ball flies into the hoop ---------- */
  const HOOP = { rim: [1421, 318], board: [1421, 250], top: [1421, 172], box: [1306, 168, 1536, 388] }, PENNANT = [292, 222, 566, 356];   // in the units of the gym drawing (g3-tpr.js)
  const gymSVG = () => document.querySelector("#stage .tpr svg.bg");
  function gymPt(p) { const s = gymSVG(); if (!s || !s.getScreenCTM) return null; const m = s.getScreenCTM(); if (!m) return null; return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; }
  let scoreEl = null, scoreT = 0;
  function showScore() {
    const p = gymPt(HOOP.top); if (!p) return;
    if (!scoreEl || !scoreEl.isConnected) { scoreEl = el("div", "toy-score zh"); document.body.append(scoreEl); }
    scoreEl.innerHTML = `<i></i><b>× ${T.baskets}</b><small>好玩用 just for fun</small>`; scoreEl.style.left = p[0] + "px"; scoreEl.style.top = Math.max(p[1] - 4, innerHeight * 0.13) + "px";
    scoreEl.classList.add("on"); clearTimeout(scoreT); scoreT = setTimeout(() => scoreEl && scoreEl.classList.remove("on"), 2600);
  }
  function shoot(t) {
    const rim = gymPt(HOOP.rim), board = gymPt(HOOP.board); if (!rim) return false;
    const r = t.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, dx = rim[0] - x0, dy = rim[1] - y0, u = r.width;
    t._busy = true; t.classList.add("busy"); t._v = -40; spinLoop(t); sfx("whoosh");
    const way = pick(["swish", "swish", "bank", "roll", "high"]), kf = [], H = (way === "high" ? 3.2 : 1.7) * u + Math.max(0, -dy) * 0.25, S = 0.5;
    const arc = (n, tx, ty) => { for (let i = 0; i <= n; i++) { const k = i / n; kf.push({ transform: `translate(${tx * k}px,${ty * k - H * 4 * k * (1 - k)}px) scale(${1 - (1 - S) * k})` }); } };
    if (way === "bank" && board) { arc(10, board[0] - x0 + u * 0.1, board[1] - y0); kf.push({ transform: `translate(${dx}px,${dy - u * 0.12}px) scale(${S})` }); }
    else if (way === "roll") { arc(10, dx - u * 0.2, dy - u * 0.14); for (let i = 1; i <= 8; i++) { const a = (i / 8) * 9.42; kf.push({ transform: `translate(${dx + Math.cos(a) * u * 0.2 * (1 - i / 9)}px,${dy - u * 0.14 + Math.sin(a) * u * 0.04}px) scale(${S})` }); } }
    else arc(12, dx, dy - u * 0.12);
    const inAt = kf.length;
    kf.push({ transform: `translate(${dx}px,${dy + u * 0.34}px) scale(${S * 0.94})` }, { transform: `translate(${dx}px,${dy + u * 0.8}px) scale(${S * 0.9})`, opacity: 1 }, { transform: `translate(${dx}px,${dy + u * 1.5}px) scale(${S * 0.86})`, opacity: 0 });
    const dur = way === "roll" ? 1700 : way === "high" ? 1500 : 1250, j = J(t), sh = t.querySelector(".ty-sh"), pad = t.querySelector(".ty-pad"); if (sh) sh.style.opacity = "0"; if (pad) pad.style.display = "none";
    t.querySelector(".ty-b").style.animationPlayState = "paused";
    const a = anim(j, kf, { duration: dur, easing: "linear", fill: "forwards" });
    setTimeout(() => {                    // through the net
      T.baskets++; sfx(T.baskets % 5 === 0 ? "fanfare" : pick(["coin", "ding", "catch"])); noise(0, 0.25, 0.12, 3000); burst(rim[0], rim[1] + u * 0.2, { n: T.baskets % 5 === 0 ? 22 : 10, kind: "star", cols: ["#ffe066", "#fff", "#ff8a3d"] });
      if (T.baskets % 5 === 0) { try { TC.confetti && TC.confetti(70); } catch (e) {} }
      const s = gymSVG(), net = s && s.querySelector('path[d^="M1374 320"]');
      if (net) { net.style.transformOrigin = "1421px 320px"; anim(net, [{ transform: "scale(1,1)" }, { transform: "scale(.86,1.32)" }, { transform: "scale(1.08,.9) skewX(6deg)" }, { transform: "scale(.96,1.1) skewX(-4deg)" }, { transform: "scale(1,1)" }], { duration: 620, easing: "ease-out" }); }
      showScore();
    }, dur * (inAt / (kf.length - 1)));
    const back = () => { if (a) a.cancel(); if (sh) sh.style.opacity = ""; if (pad) pad.style.display = ""; t.querySelector(".ty-b").style.animationPlayState = "";
      const b = anim(j, [{ transform: "translateY(-160%) scale(.9)", opacity: 0 }, { transform: "translateY(0) scale(1.1,.86)", opacity: 1, offset: 0.5 }, { transform: "translateY(-34%)", offset: 0.72 }, { transform: "translateY(0) scale(1.05,.92)", offset: 0.9 }, { transform: "translateY(0)" }], { duration: 760, easing: "ease-out" });
      setTimeout(() => sfx("kick"), 380); const done = () => { t._busy = false; t.classList.remove("busy"); tidySoon(); }; if (b) b.onfinish = done; else done(); };
    if (a) a.onfinish = () => setTimeout(back, 120); else setTimeout(back, dur);
    return true;
  }

  /* ---------- the scene things: each has its own little story ---------- */
  const add = (node, kf, opt) => anim(node, kf, Object.assign({ duration: 700, easing: "ease-out", composite: "add" }, opt || {}));
  const hopKF = (p) => [{ transform: "translateY(0)" }, { transform: `translateY(-${p}%)`, offset: 0.4 }, { transform: "translateY(0)", offset: 0.72 }, { transform: `translateY(-${p * 0.25}%)`, offset: 0.86 }, { transform: "translateY(0)" }];
  const swingKF = (deg, n) => { const kf = [{ transform: "rotate(0deg)" }]; for (let i = 1; i <= n; i++) kf.push({ transform: `rotate(${(i % 2 ? 1 : -1) * deg * (1 - i / (n + 1))}deg)` }); kf.push({ transform: "rotate(0deg)" }); return kf; };
  const kidOf = () => { const k = document.querySelector(".tk .seat.guest .kid"); return k && shown(k) ? k : null; };
  function paper(x, y, dir) {
    const u = U(), s = rnd(3.6, 5.4) * u, d = fxPic(DRAW.paper, x, y, s, s * 1.27), L = dir * rnd(26, 60) * innerWidth / 100, H = rnd(-18, 8) * u, spin = dir * rnd(280, 620), flip = rnd(360, 900), kf = [];
    for (let i = 0; i <= 12; i++) { const k = i / 12; kf.push({ transform: `translate(${L * k}px,${H * k + Math.sin(k * 9) * 3 * u}px) rotate(${spin * k}deg) rotateX(${flip * k}deg) scale(${0.35 + Math.min(1, k * 4) * 0.65})`, opacity: k > 0.85 ? (1 - k) / 0.15 : 1 }); }
    end(d, anim(d, kf, { duration: rnd(1500, 2300), easing: "linear" }));
  }
  const ACT = {
    /* gate 1 — the classroom */
    fan(n) {                              // a gust of wind: the blades whirl, the papers fly away and Ollie leans in the wind
      const bl = n.querySelector(".bl") || n, [x, y] = centre(n), r = rectOf(n), dir = x < innerWidth / 2 ? 1 : -1;
      add(bl, [{ transform: "rotate(0deg)" }, { transform: "rotate(2520deg)" }], { duration: 2000, easing: "cubic-bezier(.25,0,.2,1)" }); SND.wind();
      for (let i = 0; i < 7; i++) later(120 + i * 130, () => paper(x + dir * r.width * 0.4, y + r.height * 0.2, dir));
      const ol = document.querySelector(".rq .ollie"); if (ol) add(ol, [{ transform: "rotate(0deg)" }, { transform: `rotate(${5 * dir}deg) translateX(${dir * 2}%)`, offset: 0.25 }, { transform: `rotate(${2 * dir}deg)`, offset: 0.5 }, { transform: `rotate(${5 * dir}deg) translateX(${dir * 2}%)`, offset: 0.72 }, { transform: "rotate(0deg)" }], { duration: 2000, easing: "ease-in-out" });
      return 2100;
    },
    bell(n) {                             // ring-ring-ring! sound waves, and everybody in the room jumps
      n.style.transformOrigin = "50% 8%"; add(n, swingKF(26, 12), { duration: 1300, easing: "linear" }); SND.ring();
      const [x, y] = centre(n); rings(x, y, rectOf(n).width * 1.7, "#ffd23d", 4, 220);
      document.querySelectorAll(".rq .desk").forEach((d, i) => later(250 + i * 160, () => add(d, hopKF(16), { duration: 520 })));
      const ol = document.querySelector(".rq .ollie"); if (ol) later(160, () => add(ol, hopKF(9), { duration: 520 }));
      return 1400;
    },
    siren(n) {                            // nee-naw: the dome flashes and red and blue light sweeps the room
      const dome = n.querySelector(".dome") || n, r = rectOf(n), x = r.left + r.width / 2, y = r.top + r.height * 0.4;
      anim(dome, [{ filter: "brightness(1)" }, { filter: "brightness(2) saturate(1.5)" }], { duration: 250, iterations: 9, direction: "alternate" });
      add(n, [{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 500, iterations: 4 });
      const [box, b] = sceneClip(), S = Math.max(innerWidth, innerHeight) * 2.4, beam = el("div", "toy-fx beam"); box.append(beam);
      Object.assign(beam.style, { left: x - b.left - S / 2 + "px", top: y - b.top - S / 2 + "px", width: S + "px", height: S + "px" });
      end(box, anim(beam, [{ transform: "rotate(0deg)", opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { transform: "rotate(1080deg)", opacity: 0 }], { duration: 2200, easing: "linear" }));
      SND.siren(); return 2200;
    },
    clock(n) {                            // the hands race round … and the cuckoo pops out: cuck-oo, cuck-oo!
      n.querySelectorAll("i").forEach((h) => add(h, [{ transform: "rotate(0deg)" }, { transform: "rotate(1440deg)" }], { duration: 1300, easing: "cubic-bezier(.5,0,.3,1)" }));
      add(n, swingKF(5, 6), { duration: 1300 }); for (let i = 0; i < 12; i++) later(i * 100, () => sfx("tick"));
      later(1200, () => { const r = rectOf(n), w = r.width * 0.7, b = fxPic(DRAW.bird, r.left + r.width / 2, r.top + r.height * 0.06, w, w * 0.84);
        end(b, anim(b, [{ transform: "translateY(45%) scale(.15)", opacity: 0 }, { transform: "translateY(-50%) scale(1.1)", opacity: 1, offset: 0.12 }, { transform: "translateY(-44%) scale(1) rotate(-10deg)", offset: 0.22 },
          { transform: "translateY(-56%) scale(1.06) rotate(8deg)", offset: 0.34 }, { transform: "translateY(-44%) scale(1) rotate(-10deg)", offset: 0.5 }, { transform: "translateY(-56%) scale(1.06) rotate(8deg)", offset: 0.62 },
          { transform: "translateY(-48%) scale(1)", opacity: 1, offset: 0.84 }, { transform: "translateY(45%) scale(.15)", opacity: 0 }], { duration: 2100, easing: "ease-in-out" }));
        SND.cuckoo(); });
      return 3400;
    },
    win(n) {                              // a rainbow comes out of the window
      const r = rectOf(n), w = r.width * 2.8, h = w * 0.53, dir = r.left + r.width / 2 < innerWidth / 2 ? 1 : -1;
      const d = fxPic(DRAW.rainbow, r.left + r.width / 2 + dir * (w / 2 - r.width * 0.3), r.top + r.height * 0.55 - h / 2, w, h); if (dir < 0) d.style.transform = "scaleX(-1)";
      end(d, anim(d, [{ clipPath: "inset(0 100% 0 0)", opacity: 1 }, { clipPath: "inset(0 0 0 0)", opacity: 1, offset: 0.3 }, { clipPath: "inset(0 0 0 0)", opacity: 1, offset: 0.82 }, { clipPath: "inset(0 0 0 0)", opacity: 0 }], { duration: 2800, easing: "ease-out" }));
      add(n, [{ transform: "scale(1)" }, { transform: "scale(1.1)" }, { transform: "scale(1)" }], { duration: 500 }); sfx("levelup");
      later(800, () => { burst(r.left + r.width / 2 + dir * w * 0.9, r.top + r.height * 0.5, { n: 12, kind: "star", cols: ["#fff3a6", "#ffd23d", "#fff"] }); sfx("sparkle"); });
      return 2800;
    },
    desk(n) {                             // a paper plane takes off from the desk, loops the loop and lands back on it
      const r = rectOf(n), u = U(), s = 5.6 * u, x = r.left + r.width * 0.5, y = r.top + r.height * 0.14, dir = x < innerWidth / 2 ? 1 : -1;
      const wrap = fxDiv("", x, y, s, s); if (dir < 0) wrap.style.transform = "scaleX(-1)";
      const p = el("div", "toy-fx pic"); Object.assign(p.style, { width: "100%", height: "100%", backgroundImage: svgURI(FLAT.plane) }); wrap.append(p);
      const pts = [[0, 0], [5, -5], [11, -11], [17, -15]], R = 6, cx = 17, cy = -15 - R;
      for (let i = 1; i <= 12; i++) { const a = (i / 12) * 6.283; pts.push([cx + Math.sin(a) * R, cy + Math.cos(a) * R]); }
      pts.push([12, -9], [6, -3], [2, -0.5], [0, 0]);
      const kf = pts.map(([px, py], i) => { const q = pts[Math.min(pts.length - 1, i + 1)], hd = Math.atan2(q[1] - py, q[0] - px) * 57.3; return { transform: `translate(${px * u}px,${py * u}px) rotate(${(i === pts.length - 1 ? 0 : hd) + 20}deg)` }; });
      end(wrap, anim(p, kf, { duration: 2200, easing: "ease-in-out" })); sfx("whoosh"); later(800, () => sfx("whoosh")); later(2150, () => sfx("pop"));
      add(n, hopKF(5), { duration: 400 }); return 2300;
    },
    door(n) {                             // knock knock! the door swings open, a friend peeks in and waves, and the door shuts
      SND.knock(0); SND.knock(0.22); add(n, [{ transform: "translateX(0)" }, { transform: "translateX(-1.4%)" }, { transform: "translateX(1.2%)" }, { transform: "translateX(0)" }], { duration: 220, iterations: 2 });
      later(560, () => { n.style.transformOrigin = "6% 50%"; SND.creak();
        add(n, [{ transform: "perspective(70vh) rotateY(0deg)" }, { transform: "perspective(70vh) rotateY(-64deg)", offset: 0.2 }, { transform: "perspective(70vh) rotateY(-64deg)", offset: 0.8 }, { transform: "perspective(70vh) rotateY(0deg)" }], { duration: 2700, easing: "ease-in-out" });
        const r = rectOf(n), w = r.width * 0.78, k = fxDiv("", r.left + r.width * 0.56, r.top + r.height * 0.5, w, w * 1.25, DRAW.peek());
        end(k, anim(k, [{ transform: "translateX(30%) scale(.85)", opacity: 0 }, { transform: "translateX(0) scale(1)", opacity: 1, offset: 0.2 }, { transform: "translateX(0) scale(1)", opacity: 1, offset: 0.78 }, { transform: "translateX(30%) scale(.85)", opacity: 0 }], { duration: 2500, easing: "ease-in-out" }));
        const hand = k.querySelector(".wv"); if (hand) anim(hand, [{ transform: "rotate(-16deg)" }, { transform: "rotate(20deg)" }], { duration: 240, iterations: 8, direction: "alternate", delay: 450 });
        later(500, () => sfx("catch")); later(2650, () => SND.knock(0)); });
      return 3300;
    },
    lamp(n) {                             // click — lights out, stars in the dark … flicker, flicker, and the lights come back on
      const [box] = sceneClip(); box.classList.add("dark"); for (let i = 0; i < 16; i++) { const s = el("i"); s.style.left = rnd(3, 97) + "%"; s.style.top = rnd(4, 85) + "%"; s.style.animationDelay = -rnd(0, 1) + "s"; box.append(s); }
      const kf = [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.62 }, { opacity: 0.15, offset: 0.68 }, { opacity: 0.9, offset: 0.74 }, { opacity: 0.1, offset: 0.8 }, { opacity: 0.75, offset: 0.86 }, { opacity: 0 }];
      end(box, anim(box, kf, { duration: 2700 })); document.querySelectorAll(".rq .ceil .lamp").forEach((l) => anim(l, kf.map((f) => ({ opacity: 1 - f.opacity * 0.8, offset: f.offset })), { duration: 2700 }));
      sfx("click"); later(150, () => tone(420, 0, 0.3, "sine", 0.1, 200)); later(1680, () => sfx("click")); later(2000, () => sfx("click")); later(2300, () => sfx("sparkle"));
      return 2800;
    },
    /* gate 2 — the talk show */
    mug(n) {                              // the guest picks up the mug, drinks — gulp, gulp — "Ahh!" and puts it back
      const kid = kidOf(), r = rectOf(n); if (!kid) { add(n, hopKF(30), { duration: 600 }); sfx("pop"); return 700; }
      const k = rectOf(kid), mx = k.left + k.width * 0.5, my = k.top + k.height * 0.535, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const tx = mx - r.width * 0.46 - cx, ty = my + r.height * 0.06 - cy;
      n.style.transformOrigin = "50% 50%";
      add(n, [{ transform: "translate(0,0) rotate(0deg)" }, { transform: "translate(0,-14%) rotate(-8deg)", offset: 0.1 }, { transform: `translate(${tx}px,${ty}px) rotate(40deg)`, offset: 0.3 },
        { transform: `translate(${tx}px,${ty - r.height * 0.06}px) rotate(62deg)`, offset: 0.42 }, { transform: `translate(${tx}px,${ty}px) rotate(48deg)`, offset: 0.52 }, { transform: `translate(${tx}px,${ty - r.height * 0.06}px) rotate(66deg)`, offset: 0.62 },
        { transform: `translate(${tx}px,${ty}px) rotate(40deg)`, offset: 0.7 }, { transform: "translate(0,-16%) rotate(6deg)", offset: 0.88 }, { transform: "translate(0,0) rotate(0deg)", offset: 0.94 }, { transform: "translate(0,-4%)", offset: 0.97 }, { transform: "translate(0,0)" }],
      { duration: 3600, easing: "ease-in-out" });
      sfx("whoosh"); [1450, 2150].forEach((ms) => later(ms, () => { SND.gulp(); add(kid, [{ transform: "scale(1,1)" }, { transform: "scale(1.03,.96)" }, { transform: "scale(1,1)" }], { duration: 320 }); }));
      later(2600, () => { SND.ahh(); bubble("Ahh~ 😋", k.left + k.width * 0.82, k.top + k.height * 0.12, 1500); burst(mx, my - k.height * 0.2, { n: 6, kind: "heart", up: true, cols: ["#ff5fa2", "#ff8fb0", "#fff"], size: 0.8 }); });
      later(3400, () => sfx("click"));
      return 3700;
    },
    mic(n) {                              // Ollie leans over to the microphone and sings: la la la!
      const ow = document.querySelector(".tk .seat.host .ow");
      if (ow) { ow.style.transformOrigin = "50% 100%"; add(ow, [{ transform: "rotate(0deg)" }, { transform: "rotate(9deg) translateX(5%)", offset: 0.18 }, { transform: "rotate(6deg) translateX(5%)", offset: 0.45 }, { transform: "rotate(10deg) translateX(5%)", offset: 0.7 }, { transform: "rotate(0deg)" }], { duration: 2300, easing: "ease-in-out" }); }
      n.style.transformOrigin = "50% 95%"; add(n, swingKF(7, 8), { duration: 2200 });
      const r = rectOf(n), x = r.left + r.width / 2, y = r.top + r.height * 0.2; SND.sing(); rings(x, y, r.width * 0.9, "#4cc9ff", 4, 300);
      for (let i = 0; i < 7; i++) later(i * 170, () => { const s = U() * 3.4, d = fxPic(FLAT.note(pick(COLS)), x, y, s, s), sx = rnd(-3, 3) * U();
        end(d, flyArc(d, sx * 3, -rnd(14, 22) * U(), 0, 1400, (k) => `translateX(${Math.sin(k * 9) * 2 * U()}px) rotate(${Math.sin(k * 7) * 20}deg) scale(${0.6 + k * 0.6})`)); anim(d, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 1400 }); });
      return 2400;
    },
    onair(n) {                            // ON AIR blinks, the spotlights swing and the cameras flash
      const lens = n.querySelector(".lens") || n; anim(lens, [{ filter: "brightness(1)" }, { filter: "brightness(2.2) saturate(1.6)" }], { duration: 170, iterations: 12, direction: "alternate" });
      add(n, swingKF(6, 6), { duration: 1200 }); n.style.transformOrigin = "50% -40%";
      const beams = document.querySelector(".tk .beams"), had = beams && beams.classList.contains("spin"); if (beams && !had) { beams.classList.add("spin"); later(2800, () => beams.classList.remove("spin")); }
      [400, 1100, 1700].forEach((ms) => later(ms, () => { const [box] = sceneClip(); box.classList.add("flash"); end(box, anim(box, [{ opacity: 0 }, { opacity: 0.75, offset: 0.12 }, { opacity: 0 }], { duration: 420 })); SND.shutter(); }));
      sfx("levelup"); return 2800;
    },
    gsign(n) {                            // a crown drops onto the guest's head
      const kid = kidOf(); n.style.transformOrigin = "50% -30%"; add(n, swingKF(8, 6), { duration: 1000 });
      if (!kid) { sfx("ding"); return 1000; }
      const k = rectOf(kid), w = k.width * 0.52, h = w * 0.72, hx = k.left + k.width * 0.5, bottom = k.top + k.height * 0.24, c = fxPic(DRAW.crown, hx, bottom - h / 2, w, h);
      end(c, anim(c, [{ transform: `translateY(${-(bottom + h)}px) rotate(-30deg)`, opacity: 1 }, { transform: "translateY(0) rotate(6deg)", offset: 0.2 }, { transform: "translateY(-16%) rotate(-5deg)", offset: 0.28 }, { transform: "translateY(0) rotate(2deg)", offset: 0.36 },
        { transform: "translateY(0) rotate(0deg)", opacity: 1, offset: 0.86 }, { transform: "translateY(-40%) scale(1.2)", opacity: 0 }], { duration: 3400, easing: "ease-out" }));
      sfx("whoosh"); later(690, () => { sfx("coin"); later(120, () => sfx("sparkle")); burst(hx, bottom - h * 0.4, { n: 14, kind: "star", cols: ["#ffe066", "#fff", "#ffd23d"] }); add(kid, hopKF(5), { duration: 420 }); });
      return 3400;
    },
    cur() {                               // both curtains swish shut to the middle — peekaboo! — and open again: ta-da!
      const cs = [...document.querySelectorAll(".tk .cur")]; if (!cs.length) return 400;
      cs.forEach((c) => { const left = c.classList.contains("l"), w = c.getBoundingClientRect().width || 1, k = Math.max(2, (innerWidth / 2 + 4) / w);
        c.style.transformOrigin = left ? "0 50%" : "100% 50%";
        add(c, [{ transform: "scaleX(1)" }, { transform: `scaleX(${k})`, offset: 0.3 }, { transform: `scaleX(${k * 0.97})`, offset: 0.42 }, { transform: `scaleX(${k})`, offset: 0.5 }, { transform: "scaleX(1)" }], { duration: 2300, easing: "ease-in-out" }); });
      noise(0, 0.6, 0.15, 900); later(1250, () => noise(0, 0.6, 0.12, 1200));
      later(1500, () => { const b = sceneBox(); bubble("Ta-da! ✨", b.left + b.width / 2, b.top + b.height * 0.45, 1300); sfx("fanfare"); });
      return 2600;
    },
    crowd(n) {                            // a fan in the audience jumps, the row does a wave, and a heart flies to the guest
      const had = n.classList.contains("up"); n.classList.add("up"); add(n, hopKF(34), { duration: 620 }); later(1500, () => { if (!had) n.classList.remove("up"); });
      const r0 = rectOf(n); document.querySelectorAll(".tk .aud .p").forEach((q) => { if (q === n) return; const r = rectOf(q), d = Math.abs(r.left - r0.left) / innerWidth; if (d > 0.4) return; later(110 + d * 1500, () => add(q, hopKF(20), { duration: 520 })); });
      const kid = kidOf(); sfx("pop");
      if (kid) { const k = rectOf(kid), s = U() * 4.2, x = r0.left + r0.width / 2, y = r0.top, h = fxPic(FLAT.heart("#ff5fa2"), x, y, s, s), tx = k.left + k.width / 2 - x, ty = k.top + k.height * 0.55 - y;
        end(h, flyArc(h, tx, ty, Math.max(14 * U(), Math.abs(ty) * 0.5), 1000, (k2) => `rotate(${k2 * 360}deg) scale(${0.6 + Math.sin(k2 * 3.14) * 0.7})`));
        later(1000, () => { h.remove(); sfx("catch"); burst(k.left + k.width / 2, k.top + k.height * 0.5, { n: 10, kind: "heart", cols: ["#ff5fa2", "#ff8fb0", "#fff"] }); add(kid, hopKF(5), { duration: 420 }); }); }
      return 1300;
    },
    bug(n) {                              // the corner logo turns — and the TV flips channels: colour bars, snow, back
      add(n, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(720deg)" }], { duration: 900 });
      const scr = document.querySelector(".tk .tv .scr"); if (!scr) { SND.blip(); return 900; }
      const r = rectOf(scr), d = fxDiv("tv", r.left + r.width / 2, r.top + r.height / 2, r.width, r.height);
      later(550, () => d.classList.add("snow")); later(800, () => d.classList.remove("snow")); later(1050, () => d.classList.add("snow"));
      end(d, anim(d, [{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 1300 }));
      [0, 0.12, 0.55, 0.8, 1.05].forEach((t) => SND.blip(t)); noise(0.55, 0.25, 0.12, 2000); noise(1.05, 0.2, 0.12, 2000);
      return 1400;
    },
    cannon(n) {                           // boom: confetti
      const r = n.getBoundingClientRect(), left = r.left + r.width / 2 < innerWidth / 2; add(n, [{ transform: "translate(0,0)" }, { transform: "translate(-6%,7%)" }, { transform: "translate(0,0)" }], { duration: 300 });
      sfx("pop"); SND.boom(); later(120, () => sfx("sparkle")); burst(left ? r.right - r.width * 0.15 : r.left + r.width * 0.15, r.top + r.height * 0.2, { n: 24, up: true, reach: 2.2 }); return 600;
    },
    /* gate 4 — a letter in the background turns over and shows its other case: A ↔ a */
    letter(n) {
      const t = (n.textContent || "").trim(); if (!t) return 400; const other = t === t.toUpperCase() ? t.toLowerCase() : t.toUpperCase();
      const c0 = n.style.color, s0 = n.style.textShadow; n.style.color = "#ffd23d"; n.style.textShadow = "0 0 2vh rgba(255,210,61,.95),0 .4vh 0 #b9820f";
      add(n, [{ transform: "rotateY(0deg) scale(1)" }, { transform: "rotateY(90deg) scale(1.5)" }], { duration: 260, easing: "ease-in", fill: "forwards" });
      later(250, () => { n.textContent = other; n.getAnimations && n.getAnimations().forEach((a) => a.effect && a.effect.getKeyframes && a.effect.composite === "add" && a.cancel());
        add(n, [{ transform: "rotateY(-90deg) scale(1.5)" }, { transform: "rotateY(0deg) scale(1.25)" }, { transform: "rotateY(0deg) scale(1)" }], { duration: 650, easing: "ease-out" }); sfx("coin"); const [x, y] = centre(n); burst(x, y, { n: 8, kind: "star", cols: ["#ffe066", "#fff"] }); });
      later(2200, () => { n.style.color = c0; n.style.textShadow = s0; });
      return 1000;
    },
    /* gate 5 — the dance floor */
    speaker(n) {                          // boom-boom-boom: the speaker cones pump and the sound rings out
      const cones = n.querySelectorAll("i"), [x, y] = centre(n);
      for (let i = 0; i < 4; i++) later(i * 270, () => { sfx("kick"); cones.forEach((c) => add(c, [{ transform: "scale(1)" }, { transform: "scale(1.28)" }, { transform: "scale(1)" }], { duration: 220 })); add(n, [{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }], { duration: 220 }); });
      rings(x, y, rectOf(n).width * 1.6, "#ff5fa2", 4, 270); return 1200;
    },
    decks(n) {                            // the DJ scratches: the records go back and forth — wicka-wicka
      const plats = n.querySelectorAll(".plat"), seq = [0, 180, 300, 480, 600, 780];
      seq.forEach((ms, i) => later(ms, () => { SND.scratch(); plats.forEach((p) => add(p, [{ transform: "rotate(0deg)" }, { transform: `rotate(${i % 2 ? -50 : 50}deg)` }], { duration: 140, easing: "ease-in-out" })); }));
      later(950, () => sfx("kick")); n.querySelectorAll(".mixer i").forEach((b, i) => add(b, [{ transform: "scaleY(1)" }, { transform: "scaleY(1.4)" }, { transform: "scaleY(1)" }], { duration: 300, delay: i * 80, iterations: 3 }));
      return 1100;
    },
    mirror(n) {                           // the mirror ball spins fast and throws spots of coloured light all over the room
      const ball = n.querySelector(".ball") || n, [x, y] = centre(ball); add(ball, [{ transform: "rotate(0deg) scale(1)" }, { transform: "rotate(30deg) scale(1.12)", offset: 0.5 }, { transform: "rotate(0deg) scale(1)" }], { duration: 900 });
      const [box, b] = sceneClip(); sfx("sparkle"); later(300, () => sfx("sparkle"));
      for (let i = 0; i < 18; i++) { const s = rnd(4.5, 9) * U(), d = el("div", "toy-fx spot"), c = pick(COLS); box.append(d);
        Object.assign(d.style, { left: x - b.left - s / 2 + "px", top: y - b.top - s / 2 + "px", width: s + "px", height: s + "px", background: `radial-gradient(circle,${c},rgba(255,255,255,0) 70%)` });
        anim(d, [{ transform: "translate(0,0) scale(.3)", opacity: 0 }, { transform: `translate(${rnd(-0.5, 0.5) * b.width}px,${rnd(0.1, 0.85) * b.height - (y - b.top)}px) scale(1)`, opacity: 1, offset: 0.4 }, { transform: `translate(${rnd(-0.5, 0.5) * b.width}px,${rnd(0.1, 0.85) * b.height - (y - b.top)}px) scale(.8)`, opacity: 0 }], { duration: 2000, delay: i * 40, easing: "ease-in-out", fill: "both" }); }
      later(2900, () => box.remove()); return 2000;
    },
    striker(n) {                          // a bar of the equaliser shoots up like a strength tester — DING at the top
      const eq = n.parentElement, o0 = eq ? eq.style.opacity : ""; if (eq) eq.style.opacity = "1";
      add(n, [{ transform: "scaleY(1)" }, { transform: "scaleY(1)", filter: "brightness(1.8)" }, { transform: "scaleY(2.4)", offset: 0.35 }, { transform: "scaleY(2.2)", offset: 0.55 }, { transform: "scaleY(1)" }], { duration: 1200, easing: "ease-out" });
      tone(200, 0, 0.35, "square", 0.06, 900); later(420, () => { sfx("ding"); const r = rectOf(n); burst(r.left + r.width / 2, Math.max(innerHeight * 0.12, r.top), { n: 10, kind: "star", cols: ["#ffe066", "#fff", "#ff5fa2"] }); });
      later(1300, () => { if (eq) eq.style.opacity = o0; }); return 900;
    },
    /* gate 6 — the storybook */
    bite(n) {                             // crunch! a bite out of the apple / the cookie; three bites … and it grows back
      if (n._regrow) return 300;
      n._bites = (n._bites || 0) + 1; const B = [[90, 24], [96, 52], [74, 6]], isCookie = /snack/.test(n.alt || "");
      const m = B.slice(0, n._bites).map(([bx, by]) => `radial-gradient(19% 19% at ${bx}% ${by}%,transparent 96%,#000 100%)`).join(",");
      n.style.webkitMaskImage = m; n.style.maskImage = m; n.style.webkitMaskComposite = "source-in"; n.style.maskComposite = "intersect";
      SND.crunch(); add(n, [{ transform: "scale(1,1)" }, { transform: "scale(.94,1.05) rotate(-3deg)" }, { transform: "scale(1,1)" }], { duration: 300 });
      const r = rectOf(n), [bx, by] = B[n._bites - 1]; burst(r.left + r.width * bx / 100, r.top + r.height * by / 100, { n: 9, kind: "dot", down: true, size: 0.5, reach: 0.6, fall: 8, cols: isCookie ? ["#c98a3a", "#8a5a22", "#f3c27a"] : ["#fff4c8", "#ffe08a", "#ff6a6a"] });
      if (n._bites >= 3) { n._regrow = true; later(1500, () => { n.style.webkitMaskImage = ""; n.style.maskImage = ""; n._bites = 0; n._regrow = false;
        add(n, [{ transform: "scale(.5) rotate(-20deg)" }, { transform: "scale(1.15) rotate(6deg)" }, { transform: "scale(1) rotate(0deg)" }], { duration: 650 }); sfx("sparkle"); const [x, y] = centre(n); burst(x, y, { n: 10, kind: "star", cols: ["#ffe066", "#fff"] }); }); }
      return 350;
    },
    cast(n) {                             // the boy jumps and waves, the girl twirls, the rooster crows
      const who = n.alt || "", [x, y] = centre(n), r = rectOf(n);
      if (/rooster/.test(who)) { n.style.transformOrigin = "50% 100%"; add(n, [{ transform: "scale(1,1) rotate(0deg)" }, { transform: "scale(.92,1.14) rotate(-8deg)", offset: 0.2 }, { transform: "scale(.95,1.16) rotate(-10deg)", offset: 0.75 }, { transform: "scale(1,1) rotate(0deg)" }], { duration: 1500 });
        later(250, () => { SND.crow(); bubble("Cock-a-doodle-doo!", x, r.top, 1500); for (let i = 0; i < 5; i++) later(i * 140, () => burst(x, r.top + r.height * 0.3, { n: 1, kind: "note", up: true, size: 1.1 })); burst(x, y, { n: 6, kind: "feather", cols: ["#fff6e0", "#ffd9a8", "#ff8a6a"], slow: 2, fall: 12 }); }); return 1800; }
      if (/girl/.test(who)) { add(n, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(720deg) translateY(-6%)", offset: 0.7 }, { transform: "rotateY(720deg)" }], { duration: 1300, easing: "ease-in-out" }); sfx("whoosh"); later(900, () => { sfx("sparkle"); burst(x, y, { n: 10, kind: "heart", cols: ["#ff5fa2", "#ff8fb0", "#fff"] }); }); return 1400; }
      add(n, [{ transform: "translateY(0) rotate(0deg)" }, { transform: "translateY(-22%) rotate(-8deg)", offset: 0.3 }, { transform: "translateY(0) rotate(8deg)", offset: 0.55 }, { transform: "translateY(-10%) rotate(-6deg)", offset: 0.75 }, { transform: "translateY(0) rotate(0deg)" }], { duration: 1200 });
      SND.boing(0.8); later(300, () => { bubble("Hi! 👋", x, r.top, 1200); sfx("catch"); }); burst(x, r.top + r.height * 0.2, { n: 8, kind: "star", cols: ["#ffe066", "#4cc9ff", "#fff"] }); return 1300;
    },
    ribbon(n) {                           // the bookmark ribbon swings and drops sparkles
      n.style.transformOrigin = "50% 0"; add(n, swingKF(16, 8), { duration: 1500, easing: "linear" }); noise(0, 0.5, 0.12, 2000);
      const r = rectOf(n); for (let i = 0; i < 6; i++) later(i * 180, () => burst(r.left + r.width / 2, r.bottom - r.height * 0.1, { n: 3, kind: "star", down: true, size: 0.7, reach: 0.6, cols: ["#ffe066", "#fff", "#ff5fa2"] }));
      sfx("sparkle"); return 1500;
    },
    /* the START screen and anything else */
    float(n) { add(n, [{ transform: "scale(1) rotateY(0deg)" }, { transform: "scale(1.5) rotateY(360deg)", offset: 0.5 }, { transform: "scale(1) rotateY(720deg)" }], { duration: 1000 }); sfx("pop"); const [x, y] = centre(n); burst(x, y, { n: 6 }); return 1000; },
    generic(n) { add(n, hopKF(16), { duration: 620 }); sfx("pop"); const [x, y] = centre(n); burst(x, y, { n: 6 }); return 650; }
  };
  // [selector, story] — the smallest thing under the finger answers
  const SCENE = {
    rescue: [[".rq .fan", "fan"], [".rq .bellw", "bell"], [".rq .siren", "siren"], [".rq .clk", "clock"], [".rq .win", "win"], [".rq .desk", "desk"], [".rq .doorbg", "door"], [".rq .ceil .lamp", "lamp"]],
    talk: [[".tk .cannon", "cannon"], [".tk .mic", "mic"], [".tk .mug", "mug"], [".tk .onair", "onair"], [".tk .gsign", "gsign"], [".tk .cur", "cur"], [".tk .aud .p", "crowd"], [".tk .bug", "bug"]],
    tpr: [],
    monster: [[".g4 .bgl", "letter"]],
    chant: [[".g5 .spk", "speaker"], [".g5 .decks", "decks"], [".g5 .ballw .ball", "mirror"], [".g5 .eq i", "striker"]],
    story: [[".g6>img.prop", "bite"], [".g6 .idle-cast", "cast"], [".g6 .g6-rib", "ribbon"]],
    quiz: [["[data-toy-tap]", "generic"]],
    start: [["#scan .floaty img", "float"]]
  };
  /** may a tap on this element start a story? (never on the game's own buttons, cards and panels) */
  function sceneOK(tg, playing) {
    if (!tg || !tg.closest) return false;
    if (playing ? !tg.closest("#stage") : !tg.closest("#scan")) return false;
    return !(tg.closest(HOT) || tg.closest(".g4 .cards .slot,.sc-ov,.overlay,.settings,.pz"));
  }
  /** the scene thing under a point: the smallest one wins */
  function sceneBest(x, y, playing) {
    const list = SCENE[playing ? curKey : "start"] || SCENE.quiz; let best = null, bestA = Infinity, how = null, sel = null;
    for (const [s, act] of list) document.querySelectorAll(s).forEach((n) => { const r = shown(n); if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) return; const A = r.width * r.height; if (A < bestA) { best = n; bestA = A; how = act; sel = s; } });
    return best ? { n: best, act: how, sel } : null;
  }
  function netSwing() {                  // the hoop is tapped while its ball is put away: the net swings, a few stars
    const s = gymSVG(), net = s && s.querySelector('path[d^="M1374 320"]'), rim = gymPt(HOOP.rim);
    if (net) { net.style.transformOrigin = "1421px 320px"; anim(net, [{ transform: "rotate(0deg)" }, { transform: "rotate(10deg) scale(1,1.1)" }, { transform: "rotate(-8deg) scale(1,.96)" }, { transform: "rotate(5deg)" }, { transform: "rotate(-2deg)" }, { transform: "rotate(0deg)" }], { duration: 760, easing: "ease-in-out" }); }
    sfx("whoosh"); if (rim) burst(rim[0], rim[1], { n: 6, kind: "star", cols: ["#ffe066", "#fff"] });
  }
  function gymTap(x, y) {                // the gym: the hoop and the pennant
    const a = gymPt([HOOP.box[0], HOOP.box[1]]), b = gymPt([HOOP.box[2], HOOP.box[3]]);
    const box = (p, q) => ({ left: p[0], top: p[1], right: q[0], bottom: q[1], width: q[0] - p[0], height: q[1] - p[1] });
    if (a && x >= a[0] && x <= b[0] && y >= a[1] && y <= b[1]) { const ball = toys.find((t) => t.dataset.toy === "bball" && t.dataset.when === "play" && !t.classList.contains("off")); if (ball && !ball._busy) { bump(); shoot(ball); sayWord("hoop", box(a, b)); } else { if (!ball) { bump(); netSwing(); } if (!saying("hoop")) sayWord("hoop", box(a, b)); } return true; }   // no ball in sight (it is put away while the question bar is tall): the net swings — the word is shown and said all the same (2026-12-08)
    const c = gymPt([PENNANT[0], PENNANT[1]]), d = gymPt([PENNANT[2], PENNANT[3]]), s = gymSVG(), pen = s && s.querySelector('g[transform^="translate(300 236)"]');
    if (c && pen && x >= c[0] && x <= d[0] && y >= c[1] && y <= d[1]) { const B = "translate(300px,236px) rotate(-4deg) "; sayWord("flag", box(c, d));
      anim(pen, [{ transform: B }, { transform: B + "rotate(9deg) scaleX(.9)" }, { transform: B + "rotate(-7deg) scaleX(1.04)" }, { transform: B + "rotate(5deg) scaleX(.95)" }, { transform: B + "rotate(-3deg)" }, { transform: B }], { duration: 1000, easing: "ease-in-out" });
      sfx("whoosh"); bump(); burst(x, y, { n: 6, kind: "star", cols: ["#ffe066", "#fff"] }); return true; }
    return false;
  }
  function sceneTap(e) {
    if (!alive || e.button > 0) return;
    const playing = document.body.classList.contains("playing"), x = e.clientX, y = e.clientY;
    if (!sceneOK(e.target, playing)) return;      // the game's own buttons and cards: nothing extra
    if (playing && curKey === "tpr") { if (gymTap(x, y)) roamHide(); return; }
    if (playing && inSel(COVER[curKey], x, y)) return;   // gate 4: a tap on the monster is not a tap on the letter behind it
    const b = sceneBest(x, y, playing); if (!b) return;
    const n = b.n, wk = wordOf(b.act, n); n._tapAt = [x, y];   // the word first: a letter turns into its other case during its story
    if ((n._toyUntil || 0) > Date.now()) { if (wk && !saying(wk)) sayWord(wk, n, BELOW[b.act]); return; }   // its story is still running: no second story, but the word again
    try { TC.ac && TC.ac(); } catch (er) {}
    let ms = 700; try { ms = (ACT[b.act] || ACT.generic)(n, x, y) || 700; } catch (er) {}
    n._toyUntil = Date.now() + Math.min(ms, 3500); bump(); roamHide();
    if (wk) sayWord(wk, n, BELOW[b.act]);
  }

  /* ---------- the hand that hops from one scene thing to the next ---------- */
  const seenAt = new WeakMap(); let roamGroup = 0;
  function roamTargets(playing) {
    const groups = [];
    const okAt = (x, y) => { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; if (playing && inSel(COVER[curKey], x, y)) return false; const top = document.elementFromPoint(x, y); return !!top && !top.closest("#toyLayer,#toyFx") && sceneOK(top, playing); };
    if (playing && curKey === "tpr") {
      const flying = toys.some((t) => t.dataset.toy === "bball" && t.dataset.when === "play" && t._busy), h = gymPt([1421, 262]), p = gymPt([400, 280]);
      if (!flying && h && okAt(h[0], h[1])) groups.push([{ n: gymSVG(), key: "hoop", x: h[0], y: h[1] }]);   // (the hoop answers a tap with or without its ball)
      if (p && okAt(p[0], p[1])) groups.push([{ n: gymSVG(), key: "pennant", x: p[0], y: p[1] }]);
      return groups;
    }
    for (const [sel] of SCENE[playing ? curKey : "start"] || []) {
      const g = []; document.querySelectorAll(sel).forEach((n) => { if ((n._toyUntil || 0) > Date.now()) return; const r = shown(n); if (!r) return; const x = r.left + r.width / 2, y = r.top + r.height * 0.55;
        if (!okAt(x, y)) return; const b = sceneBest(x, y, playing); if (b && b.n === n) g.push({ n, x, y }); });
      if (g.length) groups.push(g);
    }
    return groups;
  }
  function roamHide() { if (roam) roam.classList.remove("on"); }
  function roamStep() {
    if (!roam || !roam.isConnected || document.hidden) return;
    const playing = document.body.classList.contains("playing"), groups = roamTargets(playing);
    if (!groups.length) { roamHide(); return; }
    roamGroup = (roamGroup + 1) % groups.length; const g = groups[roamGroup];
    const tgt = g.slice().sort((a, b) => (seenAt.get(a.n === gymSVG() ? a.key : a.n) || 0) - (seenAt.get(b.n === gymSVG() ? b.key : b.n) || 0))[0];
    try { seenAt.set(tgt.n === gymSVG() ? { k: tgt.key } : tgt.n, Date.now()); } catch (e) {}
    const right = tgt.x > innerWidth * 0.6, low = tgt.y > innerHeight * 0.55, rot = low ? (right ? 140 : -140) : (right ? 40 : -40);
    roam.classList.remove("on");
    later(380, () => { roam.style.left = tgt.x + "px"; roam.style.top = tgt.y + "px"; roam.style.setProperty("--hr", rot + "deg"); roam.classList.add("on"); later(2800, roamHide); });
  }

  /* ---------- mount ---------- */
  function mount(key, host) {
    addCSS(); unmount(true);
    curKey = SETS[key] ? key : "quiz";
    layer = el("div"); layer.id = "toyLayer"; (host || document.body).append(layer);
    const build = (set, when) => (set.wide || []).forEach((s, i) => { const t = make(s[0], when); t._slot = { wide: s, tall: (set.tall || [])[i] }; layer.append(t); toys.push(t); });
    build(SETS[curKey], "play"); build(SETS.start, "start");
    if (TC.tapHint) { roam = TC.tapHint("roam"); layer.append(roam); roamIv = setInterval(roamStep, 4300); later(1500, roamStep); }
    place(); alive = true;
    if (window.MutationObserver) { mo = new MutationObserver(tidySoon); const st = document.querySelector("#stage"), tk = document.querySelector("#talk");
      if (st) mo.observe(st, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); if (tk) mo.observe(tk, { attributes: true, attributeFilter: ["class"] });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] }); }
    tidy(); setTimeout(tidy, 700); setTimeout(tidy, 1800);
    return layer;
  }
  function unmount(keep) { if (mo) { mo.disconnect(); mo = null; } clearInterval(roamIv); roamIv = 0; roam = null; if (layer) layer.remove(); layer = null; toys = []; if (scoreEl) { scoreEl.remove(); scoreEl = null; } if (!keep) alive = false; }
  addEventListener("resize", () => { if (!layer) return; place(); tidySoon(); });
  setInterval(() => { if (layer && !document.hidden && Date.now() - lastTidy > 1400) tidy(); }, 1500);
  document.addEventListener("pointerdown", sceneTap, true);

  TC.Toys = { mount, unmount, tidy, hush, count: 0, get baskets() { return T.baskets; }, get key() { return curKey; },
    act: (name, node) => { if (!ACT[name] || !node) return 0; roamHide(); const wk = wordOf(name, node); const ms = ACT[name](node) || 700; node._toyUntil = Date.now() + Math.min(ms, 3500); if (wk) sayWord(wk, node, BELOW[name]); return ms; },
    words: WORDS, said, wordOf: (name, node) => wordOf(name, node) };   // words / said / wordOf: for tools/tests/toy-words.js

  /* start by itself as soon as the gate screen (station.js) is up — whether this file was loaded before or after it */
  function boot() {
    let n = 0; const iv = setInterval(() => {
      if (layer) return clearInterval(iv);
      if (TC.api && TC.api.G && document.querySelector("#stage")) { clearInterval(iv); mount(TC.api.G.key); }
      else if (++n > 80) clearInterval(iv);
    }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
