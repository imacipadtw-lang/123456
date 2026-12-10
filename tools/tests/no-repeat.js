/* NO QUESTION TWICE (the teacher, 2026-12-08: 「請確認題目不能重複 有老師反映題目有重複」).

   node tools/tests/no-repeat.js                 the question data only (english-quest/js/content.js)
   node tools/tests/no-repeat.js <base>          … and then every gate × level is PLAYED in the browser (a fast group on
                                                 the six-minute clock: the whole list, the puzzle, every gift box the
                                                 clock allows) and everything that is asked is written down
   GATES=1,2 LEVELS=3 node tools/tests/no-repeat.js <base>      a part of it        T=<seconds> another clock

   What "twice" means here (the rules in the header of js/content.js):
     A  a sentence a child says is in ONE place only — one gate's questions, or one gate's word puzzle, or one
        gate's gift boxes;
     B  a line Ollie says to ask (gate 2's host lines, gate 6's page lines, gate 3's "It's quiet time.") is not a child's
        sentence anywhere, and no host line is used for two questions;
     C  高年級: no blank word (the word the child taps) twice in the whole game;
     D  低年級: no letter twice inside one gate, no easy word twice in the whole game;
     F  two FORMS of one word count as the same word in C and D (listen / listening, answer / answers, bye / goodbye);
     E  played: inside one visit nothing is asked twice, and over the six gates of one level nothing is asked twice —
        sentences (中／高年級), blank words (高年級), easy words and, inside a gate, letters (低年級)
        (the helper lines of the header — What do you say? Say it! What's in the box? … — are not questions). */
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "english-quest");
const norm = (s) => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

const sandbox = { window: {}, console };
sandbox.window = sandbox; vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "content.js"), "utf8"), sandbox);
const C = sandbox.TC_CONTENT;
// the ACT table of js/puzzles.js: easy word → [word shown, …]
const ACT = (() => {
  const src = fs.readFileSync(path.join(ROOT, "js", "puzzles.js"), "utf8");
  const m = src.match(/const ACT = \{([\s\S]*?)\n  \};/);
  if (!m) throw new Error("ACT table not found in js/puzzles.js");
  const out = {}; const re = /(?:^|[\s,{])["']?([a-z]+)["']?\s*:\s*\[\s*"([^"]+)"/g; let x;
  while ((x = re.exec(m[1]))) out[x[1]] = x[2];
  return out;
})();

/* F: the forms of a word (plural, -ing, -ed; "bye" and "goodbye" are one word for a child) */
const PAIRS = [["bye", "goodbye"]];
const forms = (w) => {
  w = norm(w); const s = new Set([w]);
  for (const suf of ["s", "es", "ing", "ed", "d"]) if (w.endsWith(suf) && w.length - suf.length >= 3) s.add(w.slice(0, -suf.length));
  if (w.endsWith("ing") && w.length > 5) { const b = w.slice(0, -3); s.add(b + "e"); if (b.length > 2 && b[b.length - 1] === b[b.length - 2]) s.add(b.slice(0, -1)); } // writing → write, running → run
  for (const p of PAIRS) if (p.includes(w)) p.forEach((x) => s.add(x));
  return s;
};
const related = (a, b) => { const B = forms(b); return [...forms(a)].some((x) => B.has(x)); };

const errs = [], note = [];
const HELPERS = ["what do you say", "what do we do", "tell ollie", "your turn", "what is it", "what are they", "what's in the box", "say it", "open a box",
  "give him a big hand", "welcome", "hi everyone"].concat(C.praise.map(norm));

/* ---------- the data ---------- */
const rows = []; // { g, place, say, w, low, t }
for (const g of Object.keys(C.gates)) {
  const G = C.gates[g];
  const q = (x, t) => rows.push({ g: +g, place: "questions", say: x.say, w: x.blank || x.w, low: x.low, t: t || "" }); // "blank": the 高年級 word when it is not "w"
  (G.scenes || []).forEach((x) => q(x));
  (G.qa || []).forEach((x) => q(x, x.t));
  if (G.finale) q(G.finale, G.finale.t);
  (G.actions || []).forEach((x) => rows.push({ g: +g, place: "questions", say: x.say, w: x.w, low: "", t: "" }));
  // gate 3's nap: Ollie says "It's quiet time." (his line); 中／高年級 then wake him: "Wake up, everyone!" is a child's sentence
  if (G.wake) rows.push({ g: +g, place: "questions", say: G.wake.say, w: G.wake.w, low: "", t: "" });
  // gate 4: of a monster's two pictures only the one marked `ask` gets a question; a letter with one word is a bonus picture
  (G.words || []).forEach((x) => { if (x.ask || G.words.filter((y) => y.L === x.L).length === 1) rows.push({ g: +g, place: "questions", say: "picture: " + x.w, w: x.w, low: x.w, t: "" }); });
  (G.lines || []).forEach((x) => q(x));
  (G.pages || []).forEach((x) => q(x, x.t));
  if (G.ending && G.ending.say) rows.push({ g: +g, place: "ending (all together, not a question)", say: G.ending.say, w: "", low: "", t: "" });
  ((C.sentences || {})[g] || []).forEach((x) => rows.push({ g: +g, place: "puzzle", say: x.s, w: x.w, low: "", t: "" }));
  ((C.boxes || {})[g] || []).forEach((x) => rows.push({ g: +g, place: "boxes", say: x.text, w: x.w, low: x.low, t: "" }));
}
const where = (r) => `gate ${r.g} ${r.place}`;
const dup = (list, key, what) => {
  const seen = new Map();
  for (const r of list) {
    const k = key(r); if (!k) continue;
    if (seen.has(k)) errs.push(`${what} twice: "${k}" — ${where(seen.get(k))} and ${where(r)}`); else seen.set(k, r);
  }
};
// two forms of one word (rule F): every pair of the list
const family = (list, key, what) => {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = key(list[i]), b = key(list[j]);
    if (a && b && a !== b && related(a, b)) errs.push(`${what}: "${a}" (${where(list[i])}) and "${b}" (${where(list[j])}) are two forms of one word`);
  }
};
// A
dup(rows, (r) => norm(r.say), "A sentence");
// B
const said = new Set(rows.map((r) => norm(r.say)));
const hosts = rows.filter((r) => r.t && HELPERS.indexOf(norm(r.t)) < 0);
for (const r of hosts) if (said.has(norm(r.t))) errs.push(`B host line "${r.t}" (${where(r)}) is also a child's sentence`);
dup(hosts, (r) => norm(r.t), "B host line");
{ const x = (C.gates[3] || {}).quiet; if (x && said.has(norm(x.say))) errs.push(`B Ollie's line "${x.say}" (gate 3) is also a child's sentence`); }
if (said.has(norm(C.opener.say))) errs.push(`B the opening line "${C.opener.say}" is also a child's sentence`);
// C (+ F)
const blanks = rows.filter((r) => r.w);
dup(blanks, (r) => norm(r.w), "C 高年級 blank word");
family(blanks, (r) => norm(r.w), "F 高年級 blank words");
// a blank must be a word of its sentence (else nothing is hidden and 高年級 gets no word to tap)
for (const r of blanks) if (!/^picture/.test(r.say) && norm(r.say).split(" ").indexOf(norm(r.w)) < 0) errs.push(`C the blank "${r.w}" is not a word of "${r.say}" (${where(r)})`);
// D (+ F)
const lowRows = rows.filter((r) => r.low).map((r) => {
  const shown = ACT[r.low] || (r.place === "questions" && /^picture/.test(r.say) ? r.low : null);
  if (!shown) errs.push(`D easy word "${r.low}" (${where(r)}) is not in the ACT table of js/puzzles.js`);
  return Object.assign({}, r, { shown: shown || r.low });
});
dup(lowRows, (r) => norm(r.shown), "D 低年級 word");
family(lowRows, (r) => norm(r.shown), "F 低年級 words");
for (const g of Object.keys(C.gates)) dup(lowRows.filter((r) => r.g === +g), (r) => norm(r.shown)[0], `D 低年級 letter in gate ${g}`);
// the final gate's line
const fin = norm(C.finalLine.say); if (said.has(fin)) errs.push(`A the Final Gate's line "${C.finalLine.say}" is also in a gate`);
if (lowRows.some((r) => norm(r.shown) === "friend")) errs.push('D "friend" is the Final Gate\'s 低年級 word and must not be in a gate');

console.log(`data: ${rows.length} places · ${said.size} different sentences · ${new Set(blanks.map((r) => norm(r.w))).size} blank words · ${lowRows.length} 低年級 words`);
for (const g of Object.keys(C.gates)) {
  const L = lowRows.filter((r) => r.g === +g).map((r) => r.shown);
  console.log(`  gate ${g}: ${rows.filter((r) => r.g === +g && r.place === "questions").length} questions + ${rows.filter((r) => r.g === +g && r.place === "puzzle").length} puzzle + ${rows.filter((r) => r.g === +g && r.place === "boxes").length} boxes` + (L.length ? ` · 低年級 ${L.join(" ")}` : " · 低年級: no letters (copy Ollie)"));
}

/* ---------- played in the browser ---------- */
const base = process.argv[2];
(async () => {
  if (base) {
    const { chromium } = require("playwright");
    const gates = (process.env.GATES || "1,2,3,4,5,6").split(",").map(Number), levels = (process.env.LEVELS || "1,2,3").split(",").map(Number);
    const T = process.env.T || 360;
    const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
    const jobs = []; for (const lv of levels) for (const g of gates) jobs.push({ lv, g });
    const play = async ({ lv, g }) => {
      const p = await browser.newPage({ viewport: { width: 1366, height: 768 } }); const perr = [];
      p.on("pageerror", (e) => perr.push(String(e.message || e)));
      // the same address the other suites use (tools/tests/e2e.js); the clock is ON: a fast group gets the most questions
      await p.goto(`${base}/station.html?gate=${g}&lv=${lv}&t=${T}`, { waitUntil: "load" });
      await p.waitForFunction(() => window.TC && TC.ask && TC.sentencePuzzle && document.getElementById("startBtn"), null, { timeout: 30000 });
      await p.waitForTimeout(900);
      await p.evaluate(() => {
        // everything a visit asks goes through TC.ask (the gate's questions, "Say it!" after the puzzle, the gift boxes);
        // TC.sentencePuzzle is written down too, so a puzzle that is cut short is still seen
        window.__asked = [];
        const ask0 = TC.ask;
        TC.ask = function (spec) {
          const r = ask0.apply(this, arguments);
          try {
            const lvl = TC.kid && TC.kid.level, lowKey = lvl === 1 && !spec.noAbc ? String(spec.low || spec.word || "").trim() : "";
            const letter = !!document.querySelector("#kLine .abc-btn"), bl = document.querySelector("#kLine .w.blank");
            window.__asked.push({ say: spec.say || "", t: spec.teacher || "", word: spec.word || "", low: letter && lowKey ? (TC.lowAction ? TC.lowAction(lowKey).w : lowKey) : "",
              blank: bl ? String(bl.dataset.t || "").replace(/[^A-Za-z' ]/g, "") : "", pick: !!document.querySelector("#kLine .pick-btn") });
          } catch (e) { window.__asked.push({ say: "ERROR " + e.message }); }
          return r;
        };
        window.__puzzles = []; const pz0 = TC.sentencePuzzle;
        TC.sentencePuzzle = function (sentence) { window.__puzzles.push(sentence); return pz0.apply(this, arguments); };
      });
      await p.click("#startBtn", { force: true }); await p.waitForTimeout(700);
      const t0 = Date.now(); let done = false;
      while (Date.now() - t0 < (+T + 120) * 1000) {
        done = await p.evaluate(() => !!document.querySelector(".overlay .stamp"));
        if (done) break;
        await p.keyboard.press("Enter"); await p.waitForTimeout(350); // the teacher's ✓ (or: solve the puzzle, open a box)
      }
      const out = await p.evaluate(() => ({ asked: window.__asked, puzzles: window.__puzzles }));
      await p.close();
      const secs = Math.round((Date.now() - t0) / 1000);
      process.stderr.write(`  played gate ${g} lv${lv}: ${out.asked.length} asks, ${secs} s${done ? "" : " — NO STAMP"}\n`); // progress (a full run takes about ten minutes)
      return { lv, g, asked: out.asked, puzzles: out.puzzles, perr, done, secs };
    };
    const results = [];
    for (let i = 0; i < jobs.length; i += 3) results.push(...await Promise.all(jobs.slice(i, i + 3).map(play)));
    await browser.close();
    const seenLv = {}; // level → Map(key → gate)
    const LV = { 1: "低年級", 2: "中年級", 3: "高年級" };
    for (const r of results) {
      const inGate = new Map(), M = (seenLv[r.lv] = seenLv[r.lv] || new Map());
      const see = (key, label) => {
        if (inGate.has(key)) errs.push(`E played: gate ${r.g} ${LV[r.lv]} asked ${label} twice in one visit`);
        inGate.set(key, 1);
        if (M.has(key) && M.get(key) !== r.g) errs.push(`E played: ${LV[r.lv]} ${label} in gate ${M.get(key)} and in gate ${r.g}`);
        M.set(key, r.g);
      };
      for (const a of r.asked) {
        if (/^ERROR/.test(a.say)) { errs.push(`gate ${r.g} ${LV[r.lv]}: the recorder failed — ${a.say}`); continue; }
        if (r.lv === 1 && a.low) {
          see("word " + norm(a.low), `the word "${a.low}"`);
          const L = "letter " + norm(a.low)[0]; if (inGate.has(L)) errs.push(`E played: gate ${r.g} 低年級 asked the letter ${L.slice(7).toUpperCase()} twice`); inGate.set(L, 1);
        } else if (norm(a.say)) see("say " + norm(a.say), `"${a.say}"`);
        if (r.lv === 3 && a.blank) see("blank " + norm(a.blank), `the blank word "${a.blank}"`);
        if (r.lv === 3 && a.blank && !a.pick) errs.push(`gate ${r.g} 高年級: "${a.say}" has a blank but no word buttons`);
      }
      // F over the six gates of the level: two forms of one word
      const fam = (kind) => { const ks = [...M.entries()].filter(([k]) => k.startsWith(kind + " ")).map(([k, gg]) => [k.slice(kind.length + 1), gg]);
        for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (related(ks[i][0], ks[j][0])) { const e = `F played: ${LV[r.lv]} "${ks[i][0]}" (gate ${ks[i][1]}) and "${ks[j][0]}" (gate ${ks[j][1]}) are two forms of one word`; if (errs.indexOf(e) < 0) errs.push(e); } };
      if (r.lv === 1) fam("word"); if (r.lv === 3) fam("blank");
      if (r.perr.length) errs.push(`gate ${r.g} ${LV[r.lv]}: page error ${r.perr[0]}`);
      if (!r.asked.length) errs.push(`gate ${r.g} ${LV[r.lv]}: nothing was asked (the play did not run)`);
      if (!r.done) errs.push(`gate ${r.g} ${LV[r.lv]}: the visit did not reach the stamp in ${r.secs} s`);
      console.log(`  played gate ${r.g} ${LV[r.lv]} (${r.secs} s): ${r.asked.length} asked${r.puzzles.length ? ", puzzle: " + r.puzzles.join(" / ") : ""} — ` +
        r.asked.map((a) => (r.lv === 1 && a.low ? a.low : a.say) + (r.lv === 3 && a.blank ? ` [${a.blank}]` : "")).join(" | "));
    }
  }
  for (const n of note) console.log("note: " + n);
  if (errs.length) { for (const e of errs) console.log("FAIL " + e); process.exit(1); }
  console.log("OK  nothing is asked twice" + (base ? " (data + played)" : " (data)"));
})();
