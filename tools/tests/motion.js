/* The computer's own "reduce motion" setting must change NOTHING, and calm pictures come on request only (2026-12-08).
   Windows has a switch for it (Windows 11: 設定 → 協助工具 → 視覺效果 → 動畫效果; Windows 10: 設定 → 輕鬆存取 → 顯示器 →
   在 Windows 中顯示動畫); a browser on a computer where it is off reports "prefers-reduced-motion". Whether a classroom
   computer has it off is not known — and nobody had ever opened the game that way. Until this day the shared style sheet
   then cut every animation to 0.01 s: the entrances were over at once, but the ENDLESS animations (bobbing badges, toys,
   lights, the hint of the teacher's buttons) repeated every 0.01 s — on the screen a flicker from frame to frame (measured
   with the setting emulated: 111 of them at gate 1's first question; the red lamp's glow jumped 0.5 → 0.85 → 0.5 … from one
   frame to the next); the star bursts of js/fx.js and the turning of the 3D campus were switched off.
   The teacher wants the same lively show in every classroom (2026-12-07: 「動畫非常可愛吸引人」), so the show pages no longer
   read that setting. For someone who needs still pictures there is "?calm=1" in the address (html.calm, js/core.js).
   The test
     A. reads the show pages (home, a gate, the Final Gate, the opening show) and every script and style sheet they load:
        none may name "prefers-reduced-motion" (the practice book is not a show page; it keeps its own);
     B. opens the home page, the six gates (START screen, then the first question and the hint of its buttons), the Final
        Gate and the opening show three times — (1) an ordinary computer, (2) one with "reduce motion", (3) "?calm=1".
        It fails when
        - (2) is not like (1): a fifth of the endless animations missing, one at quite another speed (less than half or
          more than double: toys, lights and gate 6's motes draw their speed at random, and the first question is not
          the same in two plays), the effects layer of js/fx.js hidden, the hint of ✓ / 🔊 not pulsing once a second,
          html.calm set;
        - anywhere an endless animation repeats faster than every 60 ms (a strobe);
        - (3) still has an endless animation running, shows the effects layer, a gate's first question does not come, or
          the hint of ✓ / 🔊 cannot be seen (it stays, without the pulse);
        - a page has an error.
   usage: node tools/tests/motion.js <baseUrl of english-quest>      GATES=1,4 JOBS=2 in front to choose. */
const { chromium } = require("playwright");
const base = (process.argv[2] || "http://localhost:8767").replace(/\/$/, "");
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").filter(Boolean).map(Number), JOBS = +process.env.JOBS || 2;
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r.text(); };

/* what moves on the page right now */
const CENSUS = () => { const list = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.isConnected && a.playState === "running");
  const endless = list.filter((a) => a.effect.getComputedTiming().iterations === Infinity), tm = (a) => Math.round(a.effect.getComputedTiming().duration);
  const nm = (e) => (e.id ? "#" + e.id : "") + "." + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 2).join(".");
  const speed = {}; endless.forEach((a) => { const k = a.animationName || "(script)"; speed[k] = Math.min(speed[k] || 1e9, tm(a)); });
  const shown = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).display !== "none" : null; };
  return { media: matchMedia("(prefers-reduced-motion: reduce)").matches, calm: document.documentElement.classList.contains("calm"), running: list.length, endless: endless.length, speed,
    strobes: [...new Set(endless.filter((a) => tm(a) < 60).map((a) => `"${a.animationName || "(script)"}" on ${nm(a.effect.target)} every ${tm(a)} ms`))], fx: shown("#fxLayer"), sky: shown("#fxSky") }; };
const HINT = () => ["okBtn", "hearBtn"].map((id) => { const e = document.getElementById(id), a = e && e.getAnimations().find((x) => x.playState === "running"), c = e && getComputedStyle(e);
  return { id, glow: !!e && e.classList.contains("glow"), period: a ? Math.round(a.effect.getComputedTiming().duration) : 0, endless: !!a && a.effect.getComputedTiming().iterations === Infinity, filter: c ? c.filter : "" }; });

(async () => {
  let fail = 0; const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };

  /* A. nothing of the show reads the system setting: the media feature in a style rule or in matchMedia("(…)") — a comment may name it */
  { const bad = [], seen = new Set(), USES = /\(\s*prefers-reduced-motion\s*[:)]/;
    for (const pg of ["index.html", "station.html", "control.html", "opening.html"]) {
      const html = await get(`${base}/${pg}`); if (USES.test(html)) bad.push(pg);
      const files = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]).concat([...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1])).filter((f) => !/^https?:/.test(f) && !/assets\/audio\//.test(f));
      for (const f of files) { if (seen.has(f)) continue; seen.add(f); if (USES.test(await get(`${base}/${f.split("?")[0]}`))) bad.push(f); } }
    line(!bad.length, `the show pages do not read the system setting (${seen.size} scripts and style sheets of 4 pages)`, bad.length ? "(prefers-reduced-motion…) is used in " + bad.join(", ") : ""); }

  /* B. the three computers */
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const MODES = [["an ordinary computer", "no-preference", ""], ["reduce motion", "reduce", ""], ["?calm=1", "no-preference", "calm=1"]];
  async function look(name, url, isGate) {
    const got = [], bad = [];
    for (const [label, media, extra] of MODES) {
      const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, hasTouch: true, reducedMotion: media }), p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await p.goto(`${base}/${url}${extra ? (url.includes("?") ? "&" : "?") + extra : ""}`); await p.waitForTimeout(3200);
      const g = { label, start: await p.evaluate(CENSUS) };
      if (isGate) { const bb = await (await p.$("#startBtn")).boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
        g.asked = false; const t0 = Date.now(); let fed = 0;
        while (!g.asked && Date.now() - t0 < 70000) { g.asked = await p.evaluate(() => !!document.querySelector("#talk.show.in")); if (g.asked) break;
          // gate 4: the bar comes when the monster has eaten — the teacher's 🔊 on the dock feeds it the two right cards
          if (Date.now() - fed > 9000 && await p.evaluate(() => !!document.querySelector(".g4 .cards .slot .card, .g4 .cards .card") && !!document.querySelector("body.playing"))) { const d = await (await p.$("#dockHear")).boundingBox();
            if (d && d.width > 40) { await p.waitForTimeout(1200); await p.touchscreen.tap(d.x + d.width / 2, d.y + d.height / 2); fed = Date.now(); } }
          await p.waitForTimeout(300); }
        if (g.asked) { await p.waitForTimeout(1500); g.q = await p.evaluate(CENSUS);
          g.hinted = await p.waitForFunction(() => document.querySelector("#okBtn").classList.contains("glow"), null, { timeout: 25000 }).then(() => true).catch(() => false);
          await p.waitForTimeout(400); g.hint = await p.evaluate(HINT); } }
      if (errs.length) bad.push(`${label}: page error ${errs[0]}`);
      got.push(g); await ctx.close();
    }
    const [n, r, c] = got;
    // nothing may strobe, on any of the three
    got.forEach((g) => [g.start, g.q].filter(Boolean).forEach((x) => { if (x.strobes.length) bad.push(`${g.label}: ${x.strobes.length} endless animation(s) faster than every 60 ms — ${x.strobes.slice(0, 2).join("; ")}`); }));
    // (2) like (1)
    const same = (a, z, where, loose) => { if (!a || !z) return; const names = Object.keys(a.speed), gone = names.filter((k) => !(k in z.speed)), other = names.filter((k) => k in z.speed && (z.speed[k] < a.speed[k] * 0.5 || z.speed[k] > a.speed[k] * 2));
      if (gone.length > Math.max(1, names.length * (loose ? 0.35 : 0.1))) bad.push(`reduce motion, ${where}: ${gone.length} of ${names.length} endless animations do not run (${gone.slice(0, 4).join(", ")})`);
      if (other.length) bad.push(`reduce motion, ${where}: another speed — ${other.slice(0, 3).map((k) => `${k} ${z.speed[k]} ms, ordinarily ${a.speed[k]} ms`).join("; ")}`);
      if (z.endless < a.endless * 0.8) bad.push(`reduce motion, ${where}: ${z.endless} endless animations, ordinarily ${a.endless}`);
      if (a.fx !== z.fx || a.sky !== z.sky) bad.push(`reduce motion, ${where}: the effects layer is ${z.fx ? "shown" : "hidden"}, ordinarily ${a.fx ? "shown" : "hidden"}`); };
    if (!r.start.media) bad.push("the test could not switch the setting on (the browser does not report reduce motion)");
    if (r.start.calm || n.start.calm) bad.push("html.calm is set without ?calm=1");
    same(n.start, r.start, "first screen"); if (isGate) same(n.q, r.q, "first question", true);   // (the first question is drawn: another picture, other names)
    if (isGate) for (const g of [n, r]) { if (!g.asked) bad.push(`${g.label}: the first question did not come`); else if (!g.hinted) bad.push(`${g.label}: the hint of the buttons did not come`);
      else g.hint.forEach((x) => { if (!(x.glow && x.endless && Math.abs(x.period - 1000) < 5)) bad.push(`${g.label}: the hint on #${x.id} does not pulse once a second (${x.period} ms${x.endless ? "" : ", not endless"})`); }); }
    // (3) calm
    if (!c.start.calm) bad.push("?calm=1 did not set html.calm");
    [c.start, c.q].filter(Boolean).forEach((x, i) => { if (x.endless) bad.push(`?calm=1, ${i ? "first question" : "first screen"}: ${x.endless} endless animation(s) still run (${Object.keys(x.speed).slice(0, 4).join(", ")})`); if (x.fx || x.sky) bad.push("?calm=1: the effects layer of js/fx.js is shown"); });
    if (isGate) { if (!c.asked) bad.push("?calm=1: the first question did not come"); else if (!c.hinted) bad.push("?calm=1: the hint of the buttons did not come");
      else c.hint.forEach((x) => { if (!x.glow || x.filter === "none" || x.endless) bad.push(`?calm=1: the hint on #${x.id} ${x.endless ? "still pulses" : "cannot be seen (filter " + x.filter + ")"}`); }); }
    line(!bad.length, `${name}: ordinary ${n.start.endless}${n.q ? " / " + n.q.endless : ""} endless animations, reduce motion ${r.start.endless}${r.q ? " / " + r.q.endless : ""}, ?calm=1 ${c.start.endless}${c.q ? " / " + c.q.endless : ""}`, [...new Set(bad)].join(" | "));
  }
  const todo = [["home", "index.html", false]].concat(gates.map((g) => ["gate " + g, `station.html?gate=${g}&lv=2&t=0`, true]), [["Final Gate", "control.html", false], ["opening show", "opening.html", false]]);
  await Promise.all(Array.from({ length: Math.min(JOBS, todo.length) }, async () => { while (todo.length) { const [name, url, isGate] = todo.shift(); await look(name, url, isGate).catch((e) => line(false, name, String(e && e.message).slice(0, 300))); } }));
  await b.close();
  console.log(fail ? `\n${fail} FAILED` : "\nOK  the system's \"reduce motion\" changes nothing, and ?calm=1 is calm");
  process.exit(fail ? 1 : 0);
})();
