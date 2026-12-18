/* A finger only — no mouse, no keyboard — on a touch screen (the classrooms' big touch displays):
     home     the home page: a finger picks the level, a swipe turns the campus (and starts no surprise), a tap on the
              campus plays a surprise, a tap on a flag and on a gate tile opens that gate;
     gates    each gate is played from START to the stamp with taps only: the level button, START, the 高年級 word buttons,
              the 低年級 letters, the monster's picture cards, the sentence tiles, a gift box, the scratch card (a real
              finger drag), the teacher's ✓, and DONE;
     final    the Final Gate: START, the six letter buttons, the ✓.
   Chromium's touch emulation sends real touch events (the page sees pointerType "touch"); the test fails if the page
   saw a mouse pointer, a page error, a computer voice, or could not reach the stamp.
   It cannot tell whether a classroom's screen itself delivers touches to the computer — that is the teachers' test.
   The review games that fill the six minutes (2026-12-13) come after the gate's own steps: without the clock the address asks
   for XR of them (?xr=, default 6 — every kind): the right listening card, the word tiles in order, the letter, 做好了.
   usage: node tools/tests/touch.js <baseUrl of english-quest> [dir with the classroom files | -] [WxH]
          GATES=1,4 LEVELS=3,1 PARTS=home,gates,final XR=6 in front to choose.  With a dir the gates and the Final Gate are
          the classroom files (opened from the disk, network off); without one they are the pages of baseUrl. */
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const base = process.argv[2] || "http://localhost:8767", dir = process.argv[3] && process.argv[3] !== "-" ? path.resolve(process.argv[3]) : "";
const [VW, VH] = (process.argv[4] || "1920x1080").split("x").map(Number);
const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), levels = (process.env.LEVELS || "3,1,2").split(",").map(Number);
const parts = (process.env.PARTS || "home,gates,final").split(","), XR = process.env.XR == null ? 6 : +process.env.XR;

(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let fail = 0;
  /** a page with a touch screen and nothing else; returns the page and the finger */
  async function open(url, offline) {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, offline: !!offline }); const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => {
      window.__ptr = { touch: 0, mouse: 0, pen: 0 }; addEventListener("pointerdown", (e) => { window.__ptr[e.pointerType] = (window.__ptr[e.pointerType] || 0) + 1; }, true);
      window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      try { Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [{ name: "Fake US English", lang: "en-US" }], cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 300); } } }); } catch (e) {}
    });
    await p.goto(url); await p.waitForTimeout(1500);
    const f = {
      n: {}, count(k) { f.n[k] = (f.n[k] || 0) + 1; },
      async at(x, y, k) { await p.touchscreen.tap(x, y); if (k) f.count(k); },
      async tap(el, k) { if (!el) return false; const q = await el.boundingBox().catch(() => null); if (!q || !q.width) return false; await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); if (k) f.count(k); return true; },
      async sel(s, k) { return f.tap(await p.$(s + ":visible").catch(() => null), k); },
      async drag(pts, k) { // a finger goes down, moves through the points and lifts
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
        for (const q of pts.slice(1)) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: q[0], y: q[1] }] }); await p.waitForTimeout(16); }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); if (k) f.count(k);
      },
      async verdict() { const s = await p.evaluate(() => ({ ptr: window.__ptr, tts: [...new Set(window.__tts || [])] })).catch(() => ({ ptr: {}, tts: [] }));
        const bad = []; if (s.ptr.mouse) bad.push("the page saw a mouse pointer " + s.ptr.mouse + "×"); if (!s.ptr.touch) bad.push("the page saw no touch"); if (s.tts.length) bad.push("computer voice: " + s.tts.slice(0, 2).join(" / ")); if (errs.length) bad.push(errs[0]);
        return { bad, touches: s.ptr.touch || 0 }; }
    };
    return { p, f, ctx };
  }
  const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };

  /* ---------- the home page ---------- */
  if (parts.includes("home")) {
    const { p, f, ctx } = await open(base + "/index.html"); await p.waitForTimeout(1500); const note = [];
    await f.sel('#lvHome [data-l="3"]', "level"); const lv = await p.evaluate(() => TC.cfg.level);
    if (lv !== 3) note.push("the level button did not take (level " + lv + ")");
    // 📥 離線版 (2026-12-13): a finger opens its panel and closes it with ✕ 關閉 (nothing is saved here)
    await f.sel("#offlBtn", "離線版"); await p.waitForTimeout(400);
    const ovOpen = await p.evaluate(() => !document.getElementById("offlOv").hidden);
    await f.sel("#offlX", "✕"); await p.waitForTimeout(300);
    const ovShut = await p.evaluate(() => document.getElementById("offlOv").hidden);
    if (!ovOpen) note.push("a finger did not open the 離線版 panel"); else if (!ovShut) note.push("a finger did not close the 離線版 panel");
    const c = await (await p.$("#campus canvas")).boundingBox();
    // a place on the campus where no flag stands
    const free = async () => { for (const [u, v] of [[0.5, 0.86], [0.35, 0.84], [0.65, 0.84], [0.5, 0.78], [0.25, 0.7]]) { const x = c.x + c.width * u, y = c.y + c.height * v; if (await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && e.tagName === "CANVAS"; }, [x, y])) return [x, y]; } return null; };
    const y0 = await p.evaluate(() => TC.Campus.last.yaw), q = await free();
    if (!q) note.push("found no free place on the campus"); else {
      await f.drag(Array.from({ length: 14 }, (x, i) => [q[0] - c.width * 0.2 + (c.width * 0.4 * i) / 13, q[1]]), "swipe"); await p.waitForTimeout(250);
      const y1 = await p.evaluate(() => TC.Campus.last.yaw), cap0 = await p.evaluate(() => !!document.querySelector(".c3cap"));
      if (Math.abs(y1 - y0) < 25) note.push("the swipe turned the campus only " + (y1 - y0).toFixed(0) + "°"); if (cap0) note.push("a swipe started a surprise");
      await p.waitForTimeout(600); const q2 = (await free()) || q; await f.at(q2[0], q2[1], "campus"); await p.waitForTimeout(500);
      const cap = await p.evaluate(() => (document.querySelector(".c3cap") || {}).textContent || ""); if (!cap) note.push("a tap on the campus played no surprise"); else note.push("surprise “" + cap + "”");
    }
    const v0 = await f.verdict(); // the touches on the home page itself (a new page starts counting again)
    const flag = await p.$(".flag-link:visible"), fg = flag && (await flag.getAttribute("data-gate"));
    if (!flag) note.push("no flag to tap"); else { await Promise.all([p.waitForURL(/station\.html/, { timeout: 8000 }).catch(() => {}), f.tap(flag, "flag")]); if (!new RegExp("gate=" + fg + "&lv=3").test(p.url())) note.push("the flag did not open gate " + fg + " (" + p.url().slice(-40) + ")"); else note.push("flag " + fg + " opened its gate"); }
    await p.goto(base + "/index.html"); await p.waitForTimeout(1500);
    await Promise.all([p.waitForURL(/station\.html/, { timeout: 8000 }).catch(() => {}), f.sel('#gates a.gate[data-gate="5"]', "tile")]);
    if (!/gate=5&lv=3/.test(p.url())) note.push("the gate tile did not open gate 5 (" + p.url().slice(-40) + ")");
    const v1 = await f.verdict(), vb = v0.bad.concat(v1.bad.filter((x) => x !== "the page saw no touch")), wrong = note.filter((n) => !/^surprise|^flag \d opened/.test(n)).concat(vb);
    line(!wrong.length, `home page ${VW}x${VH}`, `${v0.touches} touches ${JSON.stringify(f.n)}; ${note.join("; ")}${vb.length ? " | " + vb.join(" | ") : ""}`);
    await ctx.close();
  }

  /* ---------- the gates ---------- */
  if (parts.includes("gates")) for (let gi = 0; gi < gates.length; gi++) {
    const g = gates[gi], L = levels[gi % levels.length];
    const file = dir ? fs.readdirSync(dir).find((x) => new RegExp("(^gate" + g + "-|第" + g + "關).*\\.html$").test(x)) : "";
    if (dir && !file) { line(false, "gate " + g, "no file for it in " + dir); continue; }
    const { p, f, ctx } = await open(dir ? "file://" + encodeURI(path.join(dir, file)) + `?t=${process.env.T || 0}&xr=${XR}` : `${base}/station.html?gate=${g}&lv=1&t=${process.env.T || 0}&xr=${XR}`, !!dir);
    const room = await p.evaluate(() => !!document.querySelector(".lvl-room .lr-b"));
    if (room) await f.tap((await p.$$(".lvl-room .lr-b"))[L - 1], "level"); else await f.sel(`#lvSwitch [data-l="${L}"]`, "level");
    await p.waitForTimeout(300); await f.sel("#startBtn", "start"); await p.waitForTimeout(800);
    const t0 = Date.now(); let done = false, kidLevel = 0, where = "";
    while (Date.now() - t0 < 420000) {
      const st = await p.evaluate(() => {
        const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none"; };
        const o = { level: (window.TC && TC.kid && TC.kid.level) || 0, stamp: !!document.querySelector(".overlay .stamp"), sc: !!document.querySelector(".sc-ov"), scNext: vis(document.querySelector(".sc-next")), talk: !!document.querySelector("#talk.show"), tile: -1, box: false, card: -1 };
        const bank = document.querySelector(".pz .bank");
        if (bank && !document.querySelector(".pz.ok")) { const placed = [...document.querySelectorAll(".pz .slots .tile")].map((t) => t.textContent), left = [...bank.querySelectorAll(".tile")].map((t) => t.textContent), all = placed.concat(left).sort().join(" ");
          const X = (TC.pace.extras || []).filter((x) => x.form === "build").map((x) => x.say); // a review game's word order
          const S = ((TC_CONTENT.sentences || {})[TC.gate] || []).map((x) => x.s).concat(X).find((s) => s.split(/\s+/).sort().join(" ") === all); if (S) o.tile = left.indexOf(S.split(/\s+/)[placed.length]); }
        o.xr = vis(document.querySelector('.xr .xr-card[data-ok="1"]:not(.ok)')) && !TC.isQuiet(); // a review game: the card Ollie said
        o.xab = (TC.pace.extras || []).length > 0 && vis(document.querySelector(".ab .done"));    // a review game: 做好了 when the action is done
        o.box = !!document.querySelector(".pz .mb-row .mb-box") && !document.querySelector(".mb-box.open, .mb-box.away");
        const letter = ((document.querySelector(".bubble .b2") || {}).textContent || "").replace(/[^a-z]/gi, "").toLowerCase(), cards = [...document.querySelectorAll(".cards .slot")];
        if (letter && cards.length && !o.talk) o.card = cards.findIndex((s) => vis(s) && ((s.querySelector("img") || {}).alt || "").toLowerCase().startsWith(letter));
        const k = document.querySelector("#kLine");
        o.pick = o.talk && !!document.querySelector('#kLine .pick-btn[data-ok="1"]:not(.ok)');
        o.abc = -1; o.abcDone = !!document.querySelector("#kLine .abc-btn.ok");
        if (o.talk && k && k.dataset.want && document.querySelector("#kLine .abc-btn") && !o.abcDone) o.abc = [...k.querySelectorAll(".abc-btn")].findIndex((x) => x.dataset.c.toUpperCase() === k.dataset.want.toUpperCase());
        return o; });
      if (st.level) kidLevel = st.level;
      if (st.stamp) { done = true; break; }
      if (st.sc) { where = "scratch card";
        if (st.scNext) { await f.sel(".sc-next", "ok-card"); await p.waitForTimeout(600); continue; }
        const cv = await p.$(".sc-win canvas"), q = cv && (await cv.boundingBox());
        if (q) { const pts = []; for (let r = 0; r < 6; r++) for (let i = 0; i <= 10; i++) pts.push([q.x + q.width * (0.08 + 0.84 * ((r % 2 ? 10 - i : i) / 10)), q.y + q.height * (0.12 + 0.152 * r)]); await f.drag(pts, "scratch"); }
        await p.waitForTimeout(900); continue; }
      if (st.xr) { where = "listen & tap"; await p.waitForTimeout(500); await f.sel('.xr .xr-card[data-ok="1"]', "listening card"); await p.waitForTimeout(900); continue; }
      if (st.xab) { where = "review action"; await p.waitForTimeout(1500); await f.sel(".ab .done", "做好了"); await p.waitForTimeout(700); continue; }
      if (st.tile >= 0) { where = "sentence tiles"; await f.tap((await p.$$(".pz .bank .tile"))[st.tile], "tile"); await p.waitForTimeout(350); continue; }
      if (st.box) { where = "gift box"; await f.tap((await p.$$(".pz .mb-row .mb-box"))[1], "box"); await p.waitForTimeout(900); continue; }
      if (st.card >= 0) { where = "picture cards"; await f.tap((await p.$$(".cards .slot"))[st.card], "card"); await p.waitForTimeout(1300); continue; }
      if (st.talk) { where = "question";
        if (st.pick) { await f.sel('#kLine .pick-btn[data-ok="1"]:not(.ok)', "word"); await p.waitForTimeout(500); continue; }
        if (st.abc >= 0) { await f.tap((await p.$$("#kLine .abc-btn"))[st.abc], "letter"); await p.waitForTimeout(900); continue; }
        if (st.abcDone) { await p.waitForTimeout(500); continue; } // Ollie says the word and does the action, then the ✓ comes by itself
        await f.sel("#okBtn", "✓"); await p.waitForTimeout(700); continue; }
      await p.waitForTimeout(400);
    }
    let home = "";
    if (done) { // ONE touch is enough (2026-12-08): DONE touched early — Ollie is still saying "Great!" — is remembered, and the stamp
      // screen leaves when he has said it (before that day an early touch did nothing). A second, impatient touch at the same
      // place must not begin the next visit.
      await p.waitForTimeout(300);
      const q = await p.evaluate(() => { const e = document.querySelector(".res-actions .big-btn.go"), r = e && e.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; });
      if (!q) home = "no DONE button on the stamp screen";
      else { await f.at(q[0], q[1], "done"); const s0 = Date.now(); let open = true;
        while (open && Date.now() - s0 < 6000) { await p.waitForTimeout(150); open = await p.evaluate(() => !!document.querySelector(".overlay .stamp")); }
        if (open) home = "ONE early touch of DONE did not close the stamp in 6 s";
        else { await p.waitForTimeout(250); await f.at(q[0], q[1], "done again"); await p.waitForTimeout(500);
          if (await p.evaluate(() => document.body.classList.contains("playing"))) home = "a second touch at the DONE place began the next visit"; } } }
    const xn = await p.evaluate(() => (TC.pace.extras || []).length).catch(() => -1);
    const v = await f.verdict(), bad = v.bad.concat(done ? [] : ["did not reach the stamp (stopped at: " + (where || "the game") + ")"], home ? [home] : [], kidLevel === L ? [] : ["played level " + kidLevel + ", not " + L], xn === XR ? [] : [`${xn} review games, not ${XR}`]);
    line(!bad.length, `gate ${g} ${["", "低年級", "中年級", "高年級"][L]} ${dir ? file : "(online page)"} ${VW}x${VH}`, `${Math.round((Date.now() - t0) / 1000)}s, ${v.touches} touches ${JSON.stringify(f.n)}${bad.length ? " | " + bad.join(" | ") : ""}`);
    await ctx.close();
  }

  /* ---------- the Final Gate ---------- */
  if (parts.includes("final")) {
    const file = dir ? fs.readdirSync(dir).find((x) => /^(final-gate|終點).*\.html$/.test(x)) : "";
    const { p, f, ctx } = await open(dir && file ? "file://" + encodeURI(path.join(dir, file)) : base + "/control.html", !!(dir && file));
    await f.sel("#startBtn", "start"); await p.waitForTimeout(1500);
    // no secret letters any more (removed on 2026-12-04): START goes straight to the six badges and the last line
    const letters = await p.evaluate(() => !!document.querySelector("#keys, #slots, .code-letter") || "secret" in TC_CONTENT);
    let asked = false, ok = false; const t0 = Date.now();
    while (Date.now() - t0 < 40000) { const talk = await p.evaluate(() => !!document.querySelector("#talk.show")); if (talk) { asked = true; await p.waitForTimeout(800); await f.sel("#okBtn", "✓"); await p.waitForTimeout(1200); ok = await p.evaluate(() => !document.querySelector("#talk.show")); break; } await p.waitForTimeout(400); }
    const v = await f.verdict(), bad = v.bad.concat(asked ? [] : ["START did not open the last question"], asked && !ok ? ["the ✓ did nothing"] : [], letters ? ["the secret letters are still there"] : []);
    line(!bad.length, `Final Gate ${dir && file ? file : "(online page)"} ${VW}x${VH}`, `no letters, ${v.touches} touches ${JSON.stringify(f.n)}${bad.length ? " | " + bad.join(" | ") : ""}`);
    await ctx.close();
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
