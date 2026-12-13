/* NO QUESTION TWICE (the teacher, 2026-12-08: 「請確認題目不能重複 有老師反映題目有重複」).

   node tools/tests/no-repeat.js                 the question data only (english-quest/js/content.js)
   node tools/tests/no-repeat.js <base>          … and then every gate × level is PLAYED in the browser (a fast group on
                                                 the six-minute clock: the whole list, the puzzle, every gift box the
                                                 clock allows, then the review games until the time is up) and everything
                                                 that is asked is written down (about forty minutes)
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
        (the helper lines of the header — What do you say? Say it! What's in the box? … — are not questions);
   and since 2026-12-12 (the teacher: 「確認一下每一關的題目不能一樣…如果有重複直接改掉，而且題目要非常簡單，因為現場都有家長在
   看，不能出錯」「孩子只會小冊子中手冊裡面的英文，不能範圍絕對不能超過這本冊子」):
     G  not even the same MEANING: two lines of one booklet item ("(unit)-line") in two gates are one question asked twice,
        unless the pair is in SAME_ITEM_OK below with the reason why they are two different questions;
     H  only the booklet: every sentence a child says has its booklet number, and every 低年級 easy word is a word of a booklet
        line (a line of the game, or one of BOOKLET_WORDS with its number);
     I  低年級: every easy word that is asked has its own picture beside the letter, its own row of three pictures and its own
        action text, and a gift-box word also has a 3D action of its own in its gate (js/puzzles.js ACT, js/ollie3d.js WORD);
   and since 2026-12-13 (the teacher: 「如果六分鐘還沒有到，就繼續出題目…其他的題目可以再想想怎麼設計加進來…題目的範圍不能超過手冊的
   範圍」) the REVIEW GAMES that fill the rest of the six minutes (js/puzzles.js "Extra games"; tools/tests/extra.js):
     X  played: every review game is this gate's OWN line, easy word, command or picture word (never another gate's), its
        letters are letters the gate does not ask, and no review game comes twice before the gate's whole deck of them was
        played (a very fast group then starts it again, in a new order). They are games with the gate's lines, not new
        questions: the checks E and F above do not count them. */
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
  const q = (x, t) => rows.push({ g: +g, place: "questions", say: x.say, w: x.blank || x.w, low: x.low, t: t || "", no: x.no, fits: x.fits, keys: x.keys }); // "blank": the 高年級 word when it is not "w"
  (G.scenes || []).forEach((x) => q(x));
  (G.qa || []).forEach((x) => q(x, x.t));
  if (G.finale) q(G.finale, G.finale.t);
  (G.actions || []).forEach((x) => rows.push({ g: +g, place: "questions", say: x.say, w: x.w, low: "", t: "", no: x.no }));
  // gate 3's nap: Ollie says "It's quiet time." (his line); 中／高年級 then wake him: "Wake up, everyone!" is a child's sentence
  if (G.wake) rows.push({ g: +g, place: "questions", say: G.wake.say, w: G.wake.w, low: "", t: "", no: G.wake.no });
  // gate 4: of a monster's two pictures only the one marked `ask` gets a question; a letter with one word is a bonus picture
  (G.words || []).forEach((x) => { if (x.ask || G.words.filter((y) => y.L === x.L).length === 1) rows.push({ g: +g, place: "questions", say: "picture: " + x.w, w: x.w, low: x.w, t: "", no: x.no }); });
  (G.lines || []).forEach((x) => q(x));
  (G.pages || []).forEach((x) => q(x, x.t));
  if (G.ending && G.ending.say) rows.push({ g: +g, place: "ending (all together, not a question)", say: G.ending.say, w: "", low: "", t: "", no: G.ending.no });
  ((C.sentences || {})[g] || []).forEach((x) => rows.push({ g: +g, place: "puzzle", say: x.s, w: x.w, low: "", t: "", no: x.no }));
  ((C.boxes || {})[g] || []).forEach((x) => rows.push({ g: +g, place: "boxes", say: x.text, w: x.w, low: x.low, t: "", no: x.no, fits: x.fits, keys: x.keys }));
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

/* G — not even the same meaning (2026-12-12). Two lines of one booklet item in two gates are one question asked twice
   ("Wake up, everyone!" / "Time to wake up!", "Let's take a rest!" / "Take a break." — removed that day), unless the item is
   listed here with EVERY line of it that the game uses and the reason why they are two different questions. An entry
   whose item is no longer in two gates must go. */
const SAME_ITEM_OK = {
  "(1)-3": { lines: ["Yeah, that sounds fun!", "Let's go!"], why: "gate 2: the answer to \"Wanna play basketball?\" · gate 5: a chant line — two different sentences" },
  "(3)-8": { lines: ["Clap your hands!", "Raise your hand!", "Put your hands down!", "picture: hands"], why: "gate 3's three commands · gate 4's picture of hands (the word only)" },
  "(4)-5": { lines: ["Yes, I'm done.", "No, not yet."], why: "the two OPPOSITE answers to \"Are you finished?\": gate 2 · gate 1's gift box" },
  "(5)-21": { lines: ["Goodbye!", "See you next time."], why: "gate 2 answers Ollie's \"Goodbye, everyone.\" · gate 6's story ends the school day (\"Class is over.\") — two different sentences" },
  "(6)-3": { lines: ["picture: table", "Clean up your table."], why: "gate 4's picture of a table (the word only) · gate 6's command" },
  "(9)-2": { lines: ["May I help you?", "Yes, please."], why: "the offer (gate 1) and the answer to it (gate 2's gift box)" }
};
{
  const byItem = new Map();
  for (const r of rows) if (r.no) { if (!byItem.has(r.no)) byItem.set(r.no, []); byItem.get(r.no).push(r); }
  for (const [no, list] of byItem) {
    const gs = [...new Set(list.map((r) => r.g))]; if (gs.length < 2) continue;
    const ok = SAME_ITEM_OK[no], lines = ok ? ok.lines.map(norm) : [], other = list.filter((r) => lines.indexOf(norm(r.say)) < 0);
    if (!ok || other.length) errs.push(`G booklet ${no} is in gates ${gs.join(" and ")} — ${(ok ? other : list).map((r) => `"${r.say}" (${where(r)})`).join(", ")}: one question asked twice? Remove one, or list the pair in SAME_ITEM_OK with the reason`);
    else note.push(`booklet ${no} in gates ${gs.join(" and ")}: ${ok.why}`);
  }
  for (const no of Object.keys(SAME_ITEM_OK)) if (!byItem.has(no) || new Set(byItem.get(no).map((r) => r.g)).size < 2) errs.push(`G SAME_ITEM_OK lists ${no}, which is no longer in two gates — take it out`);
}

/* H — only the booklet (2026-12-12). Every sentence a child says carries its booklet number "(unit)-line", and every 低年級
   easy word is a word of a booklet line: of a line the game uses (a child's sentence, a host line of gate 2 / 6, Ollie's
   opening line, the nap, the praise, the clap, gate 6's ending, gate 4's words), or of BOOKLET_WORDS — a booklet line the
   game does not say, with its number. The Final Gate's "We are friends!" has no booklet number (the closing line of the day,
   2026-11): its "friend" is only noted. */
const BOOKLET_WORDS = {
  run: "(5)-10 \"No running!\" (gate 3 says the other half of the line, \"Please walk.\")",
  eyes: "(6)-6 \"Close your eyes and rest.\" (gate 3's nap says the first half, \"It's quiet time.\")",
  rest: "(6)-6 \"Close your eyes and rest.\" · (5)-14 \"Let's take a rest!\""
};
{
  const NO = /^\(\d\)-\d+$/;
  for (const r of rows) if (!NO.test(String(r.no || ""))) errs.push(`H "${r.say}" (${where(r)}) has no booklet number "(unit)-line"`);
  const book = new Set(), add = (s) => norm(s).split(" ").forEach((w) => w && book.add(w));
  rows.forEach((r) => { add(r.say.replace(/^picture: /, "")); if (r.t && HELPERS.indexOf(norm(r.t)) < 0) add(r.t); });
  C.praise.forEach(add); add(C.clap.say); add(C.opener.say); add(C.gates[3] && C.gates[3].quiet ? C.gates[3].quiet.say : "");
  const inBook = (w) => [...forms(w)].some((x) => book.has(x));
  for (const r of lowRows) for (const w of new Set(norm(r.shown).split(" ").concat(norm(r.low)))) {
    if (inBook(w)) continue;
    if (BOOKLET_WORDS[w]) { note.push(`低年級 "${w}" (${where(r)}): booklet ${BOOKLET_WORDS[w]}`); continue; }
    errs.push(`H 低年級 word "${w}" (${where(r)}) is in no booklet line of the game — the children only know the booklet's English`);
  }
  if (!norm(C.finalLine.no)) note.push(`the Final Gate's "${C.finalLine.say}" has no booklet number (the closing line of the day; 低年級 "friend")`);
}

/* I — 低年級 pictures and actions (2026-12-12): every easy word that is asked (the questions, the gift boxes, the Final Gate's
   "friend") has its own picture beside the letter (the first of its three), its own row of three pictures and its own action
   text; a gift-box word has a 3D action that no other easy word of its gate has (the questions of a gate may share one —
   "good" and "done" both give a thumbs-up — their words and pictures differ). */
{
  const tab = (file, re, what) => { const m = fs.readFileSync(path.join(ROOT, "js", file), "utf8").match(re); if (!m) throw new Error(what + " not found in js/" + file); return vm.runInNewContext("({" + m[1] + "\n})"); };
  const ACTS = tab("puzzles.js", /const ACT = \{([\s\S]*?)\n  \};/, "the ACT table"), WORD = tab("ollie3d.js", /const WORD = \{([\s\S]*?)\};/, "the WORD table");
  const look = (k) => ACTS[k] || ACTS[String(k).replace(/s$/, "")]; // TC.lowAction
  const used = lowRows.map((r) => ({ r, k: r.low, at: where(r) })).concat([{ r: null, k: "friend", at: "the Final Gate" }]);
  for (const u of used) {
    const a = look(u.k);
    if (!a) { errs.push(`I 低年級 "${u.k}" (${u.at}) has no row in the ACT table`); continue; }
    u.w = a[0]; u.first = String(a[2][0]); u.row = a[2].map(String).sort().join(" "); u.zh = a[3]; u.act = WORD[a[0]];
    if (!u.act) errs.push(`I 低年級 "${a[0]}" (${u.at}) has no 3D action in the WORD table of js/ollie3d.js (Ollie would only clap)`);
  }
  const ok = used.filter((u) => u.w);
  const same = (key, what) => { const seen = new Map(); for (const u of ok) { const k = key(u); if (seen.has(k) && seen.get(k).w !== u.w) errs.push(`I 低年級 "${seen.get(k).w}" (${seen.get(k).at}) and "${u.w}" (${u.at}) have the same ${what}: ${k}`); else if (!seen.has(k)) seen.set(k, u); } };
  same((u) => u.first, "picture beside the letter");
  same((u) => u.row, "three pictures");
  same((u) => u.zh, "action text");
  for (const g of Object.keys(C.gates)) {
    const mine = ok.filter((u) => u.r && u.r.g === +g), boxes = mine.filter((u) => u.r.place === "boxes");
    const others = (b) => mine.filter((u) => u !== b).map((u) => [u.w, u.act]).concat((C.gates[g].actions || []).map((x) => [x.say, x.id]));
    for (const b of boxes) for (const [w, act] of others(b)) if (act === b.act) errs.push(`I gate ${g}: the gift-box word "${b.w}" does the same 3D action (${act}) as "${w}" of the same gate`);
  }
}

/* J — 高年級 (2026-12-12): the wrong word of a blank is picked from the gate's words; "fits" names the words of the gate that
   would ALSO make a right sentence there ("Okay." for "Can you close the door, please?"), so they are never offered. A word in
   "fits" must be one of the gate's blank words (else it is a typo and protects nothing), never the right word itself. */
for (const r of rows) if (r.fits) {
  const gw = new Set(rows.filter((x) => x.g === r.g && x.w).map((x) => norm(x.w)));
  for (const f of r.fits) {
    if (!gw.has(norm(f))) errs.push(`J "${r.say}" (${where(r)}): "${f}" in fits is not a blank word of gate ${r.g}`);
    if (norm(f) === norm(r.w)) errs.push(`J "${r.say}" (${where(r)}): fits names the right word "${f}"`);
  }
}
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
    // J in the real page: TC.wrongWords (js/core.js) finds every row's "fits" and never offers one of them as the wrong word
    for (const g of gates) {
      const p = await browser.newPage(); await p.goto(`${base}/station.html?gate=${g}&lv=3&t=0`, { waitUntil: "load" });
      await p.waitForFunction(() => window.TC && TC.wrongWords && TC.gate, null, { timeout: 30000 });
      const bad = await p.evaluate((list) => list.map((r) => {
        const keys = new Set((r.keys || []).flat().flatMap((k) => TC.norm(k))), pool = TC.wrongWords(r.w, keys, r.say), fits = (r.fits || []).map((f) => f.toLowerCase());
        const hit = pool.filter((w) => fits.indexOf(w.toLowerCase()) >= 0);
        return hit.length ? `"${r.say}": ${hit.join(", ")} offered` : !pool.length ? `"${r.say}": no wrong word left` : fits.length && TC.fitsFor(r.say).length !== fits.length ? `"${r.say}": its fits were not found` : "";
      }).filter(Boolean), rows.filter((r) => r.g === g && r.w && !/^picture/.test(r.say)).map((r) => ({ say: r.say, w: r.w, keys: r.keys, fits: r.fits })));
      await p.close();
      for (const b of bad) errs.push(`J gate ${g} 高年級 ${b}`);
    }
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
          if (spec && spec.extra) { window.__xLetters.push(String(spec.letter || "")); return r; } // a review game's letter (X below)
          try {
            const lvl = TC.kid && TC.kid.level, lowKey = lvl === 1 && !spec.noAbc ? String(spec.low || spec.word || "").trim() : "";
            const letter = !!document.querySelector("#kLine .abc-btn"), bl = document.querySelector("#kLine .w.blank");
            window.__asked.push({ say: spec.say || "", t: spec.teacher || "", word: spec.word || "", low: letter && lowKey ? (TC.lowAction ? TC.lowAction(lowKey).w : lowKey) : "",
              blank: bl ? String(bl.dataset.t || "").replace(/[^A-Za-z' ]/g, "") : "", pick: !!document.querySelector("#kLine .pick-btn") });
          } catch (e) { window.__asked.push({ say: "ERROR " + e.message }); }
          return r;
        };
        window.__puzzles = []; window.__xLetters = []; const pz0 = TC.sentencePuzzle;
        TC.sentencePuzzle = function (sentence) { if (!(arguments[5] && arguments[5].extra)) window.__puzzles.push(sentence); return pz0.apply(this, arguments); };
      });
      await p.click("#startBtn", { force: true }); await p.waitForTimeout(700);
      const t0 = Date.now(); let done = false;
      while (Date.now() - t0 < (+T + 120) * 1000) {
        done = await p.evaluate(() => !!document.querySelector(".overlay .stamp"));
        if (done) break;
        await p.keyboard.press("Enter"); await p.waitForTimeout(350); // the teacher's ✓ (or: solve the puzzle, open a box)
      }
      const out = await p.evaluate(() => ({ asked: window.__asked, puzzles: window.__puzzles, letters: window.__xLetters,
        extras: (TC.pace.extras || []).map((x) => ({ form: x.form, key: x.key, say: x.say })), deck: TC.extraDeck ? TC.extraDeck(TC.gate, TC.kid ? TC.kid.level : 2).length : 0 }));
      await p.close();
      const secs = Math.round((Date.now() - t0) / 1000);
      process.stderr.write(`  played gate ${g} lv${lv}: ${out.asked.length} asks + ${out.extras.length} review games, ${secs} s${done ? "" : " — NO STAMP"}\n`); // progress (a full run takes about forty minutes: every visit lasts its six minutes)
      return { lv, g, asked: out.asked, puzzles: out.puzzles, extras: out.extras, deck: out.deck, letters: out.letters, perr, done, secs };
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
      // X — the review games of this visit
      {
        const mineSay = new Set(rows.filter((x) => x.g === r.g).map((x) => norm(x.say))), otherSay = new Map(rows.filter((x) => x.g !== r.g).map((x) => [norm(x.say), x.g]));
        const mineLow = new Set(lowRows.filter((x) => x.g === r.g).map((x) => norm(x.shown))), otherLow = new Map(lowRows.filter((x) => x.g !== r.g).map((x) => [norm(x.shown), x.g]));
        const letters = new Set(lowRows.filter((x) => x.g === r.g).map((x) => norm(x.shown)[0]));
        const pic = (k) => { const m = /^(?:it's (?:an? )?|they're )(.+?)\.?$/i.exec(String(k).trim()); return m ? "picture: " + m[1].toLowerCase() : ""; }; // gate 4: "It's a window." is the picture "window"
        for (const x of r.extras) {
          const k = norm(x.key), id = `${x.form}:${x.key}`;
          if (x.form === "abc") { if (letters.has(k)) errs.push(`X played: gate ${r.g} ${LV[r.lv]} review letter ${x.key} — the gate asks this letter already`); continue; }
          const own = mineSay.has(k) || mineLow.has(k) || (pic(x.key) && mineSay.has(norm(pic(x.key))));
          if (!own) errs.push(`X played: gate ${r.g} ${LV[r.lv]} review game ${id} is not a line or word of this gate`);
          if (otherSay.has(k)) errs.push(`X played: gate ${r.g} ${LV[r.lv]} review game ${id} is a line of gate ${otherSay.get(k)}`);
          if (otherLow.has(k)) errs.push(`X played: gate ${r.g} ${LV[r.lv]} review game ${id} is an easy word of gate ${otherLow.get(k)}`);
        }
        for (let i = 0; r.deck && i < r.extras.length; i += r.deck) {
          const part = r.extras.slice(i, i + r.deck).map((x) => x.form + ":" + x.key);
          part.forEach((x, k) => { if (part.indexOf(x) !== k) errs.push(`X played: gate ${r.g} ${LV[r.lv]} review game ${x} twice before the deck of ${r.deck} was played`); });
        }
        if (r.letters.length !== r.extras.filter((x) => x.form === "abc").length) errs.push(`X played: gate ${r.g} ${LV[r.lv]}: ${r.letters.length} letter questions of the review games, ${r.extras.filter((x) => x.form === "abc").length} letter games`);
      }
      if (r.perr.length) errs.push(`gate ${r.g} ${LV[r.lv]}: page error ${r.perr[0]}`);
      if (!r.asked.length) errs.push(`gate ${r.g} ${LV[r.lv]}: nothing was asked (the play did not run)`);
      if (!r.done) errs.push(`gate ${r.g} ${LV[r.lv]}: the visit did not reach the stamp in ${r.secs} s`);
      console.log(`  played gate ${r.g} ${LV[r.lv]} (${r.secs} s): ${r.asked.length} asked${r.puzzles.length ? ", puzzle: " + r.puzzles.join(" / ") : ""} — ` +
        r.asked.map((a) => (r.lv === 1 && a.low ? a.low : a.say) + (r.lv === 3 && a.blank ? ` [${a.blank}]` : "")).join(" | ") +
        (r.extras.length ? `\n      + ${r.extras.length} review games (a deck has ${r.deck}): ` + r.extras.map((x) => x.form + ":" + x.key).join(" | ") : ""));
    }
  }
  for (const n of note) console.log("note: " + n);
  if (errs.length) { for (const e of errs) console.log("FAIL " + e); process.exit(1); }
  console.log("OK  nothing is asked twice" + (base ? " (data + played)" : " (data)"));
})();
