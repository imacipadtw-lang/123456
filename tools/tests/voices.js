/* Six voices, a pair for every two gates (gates 1–2 Bella + Liam, 3–4 Jessica + Chris, 5–6 Matilda + Brian): in the odd
   gate of a pair Ollie's own lines come from the woman's clips and the 🔊 model answer from the man's; in the even gate
   the other way round. The test plays the first questions of a gate, records which file every spoken clip came from,
   and checks that every clip is in the right voice of THIS gate's pair — no clip of another pair, no computer voice.
   usage: node tools/tests/voices.js [baseUrl] [gates e.g. 1,2,3,4,5,6] */
const { chromium } = require("playwright");
(async () => {
  const base = process.argv[2] || "http://localhost:8767", gates = (process.argv[3] || "1,2,3,4,5,6").split(",").map(Number);
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  let fail = 0;
  for (const g of gates) {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => {
      window.__played = []; const A = window.Audio;
      window.Audio = function (src) { const a = new A(src); const play = a.play.bind(a); a.play = () => { window.__played.push(a.src.startsWith("data:") ? "data" : a.src.split("/assets/audio/")[1]); return play(); }; return a; };
      window.__tts = []; const v = [{ name: "Fake US English", lang: "en-US", localService: true }];
      window.speechSynthesis = { getVoices: () => v, speak: (u) => { window.__tts.push(u.text); setTimeout(() => u.onend && u.onend(), 50); }, cancel() {}, onvoiceschanged: null }; window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    });
    await p.goto(`${base}/station.html?gate=${g}&lv=2&t=${process.env.T || 0}`); await p.waitForTimeout(1200);
    await p.click("#startBtn", { force: true });
    const host = [], model = []; let asked = 0; const t0 = Date.now();
    while (Date.now() - t0 < 90000 && asked < 3) {
      await p.waitForTimeout(400);
      const q = await p.evaluate(() => !!document.querySelector("#talk.show #kLine .w"));
      if (!q) { await p.keyboard.press("Enter"); continue; }
      await p.waitForTimeout(2600);                                   // Ollie asks the question
      host.push(...await p.evaluate(() => window.__played.splice(0)));
      await p.keyboard.press("h"); await p.waitForTimeout(3200);      // the teacher presses 🔊: the model answer
      model.push(...await p.evaluate(() => window.__played.splice(0)));
      await p.keyboard.press("Enter"); await p.waitForTimeout(2600); asked++;
      await p.evaluate(() => window.__played.splice(0));              // praise: either voice
    }
    // which voice a file belongs to: ai/ and el/ = "f" (Bella), m/… = "m" (Liam), v/f2/… = "f2" …
    const voiceOf = (f) => (/^v\/(\w+)\//.exec(f) || [])[1] || (/^m\//.test(f) ? "m" : "f"), odd = g % 2 === 1, said = await p.evaluate(() => window.__tts);
    const pair = [["f", "m"], ["f2", "m2"], ["f3", "m3"]][(g - 1) >> 1], want = { host: odd ? pair[0] : pair[1], model: odd ? pair[1] : pair[0] };
    // praise takes either voice of the pair, and a praise line of the round before can still be playing when the next question comes
    const praise = /\/(good-job|well-done|awesome|excellent|thats-right|you-got-it|great)\.mp3$/;
    const wrong = (list, v) => [...new Set(list.filter((f) => voiceOf(f) !== v && !(praise.test(f) && pair.includes(voiceOf(f)))))];
    const hostBad = wrong(host, want.host), modelBad = wrong(model, want.model);
    const ok = host.length > 0 && model.length > 0 && !hostBad.length && !modelBad.length && !errs.length && !said.length; if (!ok) fail++;
    console.log(`${ok ? "PASS" : "FAIL"} gate ${g}: Ollie's lines "${want.host}" → ${[...new Set(host)].slice(0, 3).join(", ")} | model "${want.model}" → ${[...new Set(model)].slice(0, 3).join(", ")}`
      + `${hostBad.length ? " | Ollie's lines in another voice: " + hostBad.join(", ") : ""}${modelBad.length ? " | model in another voice: " + modelBad.join(", ") : ""}${said.length ? " | computer voice: " + said.join(" / ") : ""}${errs.length ? " | " + errs[0] : ""}`);
    await p.close();
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
