/* End-to-end check: a guest plays a gate from the scan screen to the stamp (teacher presses ✓ for every answer).
   usage: node tools/tests/e2e.js [baseUrl] [gates e.g. 1,2,3] [levels e.g. 1,2]   (needs a static server on english-quest/)
          CALM=1 in front: the same plays with "?calm=1" (still pictures on request); REDUCE=1: on a computer whose system
          setting says "reduce motion" (the game must not care) — see tools/tests/motion.js */
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8767", gates = (process.argv[3] || "1,2,3,4,5,6").split(",").map(Number), levels = (process.argv[4] || "1,2").split(",").map(Number);
(async () => {
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  let fail = 0;
  for (const g of gates) for (const L of levels) {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: process.env.REDUCE ? "reduce" : "no-preference" }); const errs = [], asked = [];
    p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/favicon|ERR_|Failed to load resource/.test(m.text()) && errs.push("console: " + m.text().slice(0, 120)));
    // FAKE_TTS=1: pretend this screen has a US-English computer voice, and record every line it is asked to read
    if (process.env.FAKE_TTS) await p.addInitScript(() => {
      window.__tts = []; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      const v = [{ name: "Fake US English", lang: "en-US" }];
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => v, cancel() {}, speak(u) { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 500); } } });
    });
    await p.goto(`${base}/station.html?gate=${g}&lv=${L}&t=${process.env.T || 0}${process.env.CALM ? "&calm=1" : ""}`); await p.waitForTimeout(900);
    await p.click("#startBtn", { force: true }); await p.waitForTimeout(700);
    const t0 = Date.now(), slow = +process.env.SLOW || 0; let done = false, scratch = false, last = "", picked = 0, auto = 0;
    while (Date.now() - t0 < (slow ? 420000 : 170000)) {
      const st = await p.evaluate(() => ({ stamp: !!document.querySelector(".overlay .stamp"), sc: !!document.querySelector(".sc-ov"), k: (document.querySelector("#talk.show #kLine") || {}).innerText || "", t: (document.querySelector("#talk.show #tLine") || {}).innerText || "" }));
      if (st.stamp) { done = true; break; }
      if (st.sc) scratch = true;
      if (st.k && st.t + "→" + st.k !== last) { last = st.t + "→" + st.k; asked.push(last.replace(/\s+/g, " ").slice(0, 70));
        // SLOW=<ms>: 高年級 taps the right word for the blank like a child would; then the teacher presses 🔊 聽示範 (H) and
        // Ollie's model line plays to the end before the ✓ (shows any line that would fall back to the computer voice).
        // Ollie must NOT read the answer by himself: `auto` counts model lines that started before 🔊 was pressed.
        if (slow) { const ok = await p.$('.pick-btn[data-ok="1"]'); if (ok) { await ok.click().catch(() => {}); picked++; }
          await p.waitForTimeout(1500); if (await p.evaluate(() => !!document.querySelector("#kLine .w.saying"))) auto++;
          await p.keyboard.press("h"); await p.waitForTimeout(slow); } }
      await p.keyboard.press("Enter"); await p.waitForTimeout(350);
    }
    const pts = done ? await p.locator(".pts-chip b").innerText().catch(() => "?") : "-";
    const ok = done && (scratch === (g <= 6)) && !errs.length && !auto; // only gates 1–6 give a points sticker (the card has six places)
    if (!ok) fail++;
    console.log(`${ok ? "PASS" : "FAIL"} gate ${g} level ${L}: ${Math.round((Date.now() - t0) / 1000)}s, ${asked.length} questions, scratch ${scratch}, points ${pts}${slow ? ", word buttons tapped " + picked + ", answers read by Ollie before 🔊: " + auto : ""}${errs.length ? " | " + errs.slice(0, 3).join(" | ") : ""}`);
    if (process.env.VERBOSE) asked.forEach((a) => console.log("     " + a));
    if (process.env.FAKE_TTS) { const said = await p.evaluate(() => [...new Set(window.__tts || [])]); console.log("     computer voice read " + said.length + " different lines: " + said.join(" | ")); }
    await p.close();
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
