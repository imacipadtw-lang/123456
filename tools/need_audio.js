/* Lists every line the TVs may say aloud that has NO audio clip yet, so they can all be generated in one batch with
   ElevenLabs (words → assets/audio/el-words, sentences → assets/audio/ai-sentences).
   Sources: js/content.js (all gates) + literal strings in TC.speak("...") / TC.teacherLine("...") calls and the
   teacher: "..." lines of TC.ask() in the game files.
   Also the words the toys and scene things say when tapped (the WORDS table of js/toys.js): each must have a clip in
   assets/audio/toy-voice.js, or in both full voices (el-words + voice-m).
   usage: node tools/need_audio.js [--json]     (writes tools/el-need.json with --json)
          node tools/need_audio.js --gates=3,4 --keys   the clip keys those gates can speak (their own lines + the lines every
                                                        gate shares) — what a voice that speaks in those gates must have */
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "..", "english-quest");
global.window = global;
for (const f of ["js/content.js", "assets/audio/el-words.js", "assets/audio/ai-sentences.js"]) eval(fs.readFileSync(path.join(R, f), "utf8"));
const norm = (t) => t.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' -]/g, "").replace(/\s+/g, " ").trim();
const have = (k) => !!(TC_EL_AUDIO[k] || TC_AI_AUDIO[k]);
/* A line is one clip when a clip of the WHOLE line exists (commas and all: "Can you close the door, please?" → key
   "can you close the door please" — TC.voicePieces in js/core.js looks for it first); else it is cut at its punctuation and
   every piece needs a clip ("Yes! Tiger!").  A sentence with a comma that has neither is asked for WHOLE: one clip sounds like
   one sentence, two pieces have a gap in the middle (2026-12-08). */
const texts = new Set(), add = (t) => {
  if (!t || !/[a-z]/i.test(t)) return;
  String(t).replace(/\[[^\]]*\]/g, " ").split(/[.!?…]+/).map((x) => x.trim()).filter((x) => /[a-z]/i.test(x)).forEach((sen) => {
    const parts = sen.split(/[,;:]+/).map((x) => x.trim()).filter((x) => /[a-z]/i.test(x));
    if (parts.length < 2 || have(norm(sen)) || !parts.every((x) => have(norm(x)))) texts.add(sen); else parts.forEach((x) => texts.add(x));
  });
};
const C = TC_CONTENT;
const ONLY = ((process.argv.find((a) => a.startsWith("--gates=")) || "").slice(8).split(",").filter(Boolean)).map(Number); // [] = every gate
// 低年級: the easy word Ollie says while he does the action (the ACT table of js/puzzles.js: item word → easy word)
const ACT = {}; { const src = fs.readFileSync(path.join(R, "js/puzzles.js"), "utf8"), re = /^\s+([a-z]+): \["([^"]+)", "ab[A-Za-z]+"/gm; let m; while ((m = re.exec(src))) ACT[m[1]] = m[2]; }
const low = (w) => { const k = String(w || "").toLowerCase().trim(); if (k) add(ACT[k] || ACT[k.replace(/s$/, "")] || k); };
for (const g of Object.keys(C.gates).map(Number)) {
  if (ONLY.length && !ONLY.includes(g)) continue;
  const G = C.gates[g]; add(G.teacher);
  // 低年級: the easy word of every question and gift box (its "low" in js/content.js), and gate 4's picture words
  [].concat(G.scenes || [], G.qa || [], G.finale ? [G.finale] : [], G.lines || [], G.pages || [], (C.boxes || {})[g] || []).forEach((x) => low(x.low));
  (G.words || []).forEach((x) => { low(x.w); add(x.w); });
  /* the lines themselves.  The answer word ("w", the 高年級 blank) is NOT asked for any more (2026-12-08): Ollie never says it
     on its own — he reads the whole sentence (TC.model), and the sentence has its own clip. */
  (G.scenes || []).forEach((x) => add(x.say));
  (G.qa || []).forEach((x) => { add(x.t); add(x.say); }); if (G.finale) { add(G.finale.t); add(G.finale.say); }
  (G.actions || []).forEach((x) => add(x.say)); if (G.quiet) { add(G.quiet.say); add(G.wake.say); }
  (G.lines || []).forEach((x) => add(x.say));
  (G.pages || []).forEach((x) => { add(x.t); add(x.say); }); if (G.ending) add(G.ending.say);
  if (G.key === "monster") { add("What are they?"); (G.words || []).forEach((x) => add(/^(teeth|hands)$/.test(x.w) ? "They're " + x.w + "." : "It's " + (/^(water)$/.test(x.w) ? "" : /^[aeiou]/.test(x.w) ? "an " : "a ") + x.w + ".")); }
  (C.sentences[g] || []).forEach((x) => add(x.s));           // 🧩 the gate's puzzle sentence
  ((C.boxes || {})[g] || []).forEach((x) => add(x.text));    // 🎁 its three gift-box sentences
}
add(C.opener.say); add(C.clap.say); C.praise.forEach(add); add("Welcome"); add("Go");
add("Find the small letter"); add("Find the big letter"); // 低年級: the two letter tasks (js/core.js)
if (!ONLY.length) Object.values(ACT).forEach(add); // every easy word of the table
low("friend"); // the Final Gate: "We are friends!"
// literal strings in the code
for (const f of ["js/station.js", "js/control.js", "js/core.js", "js/puzzles.js", "js/scratch.js", ...fs.readdirSync(path.join(R, "js/games")).filter((x) => x.endsWith(".js") && (!ONLY.length || ONLY.includes(+(x.match(/^g(\d)/) || [])[1]))).map((x) => "js/games/" + x)]) {
  if (ONLY.length && f === "js/control.js") continue; // the Final Gate is not one of the six
  const src = fs.readFileSync(path.join(R, f), "utf8"); let m; const re = /TC\.(?:speak|teacherLine)\(\s*(["'])((?:(?!\1).)*)\1/g;
  while ((m = re.exec(src))) if (!/\$\{/.test(m[2])) add(m[2]);
  const re2 = /\bteacher:\s*(["'])((?:(?!\1).)*)\1/g; // the question the host line of TC.ask() speaks
  while ((m = re2.exec(src))) if (/^[A-Z]/.test(m[2])) add(m[2]);
}
// the opening show (opening.html) speaks its own short lines: say: "Six! Games!"
if (!ONLY.length) { const src = fs.readFileSync(path.join(R, "opening.html"), "utf8"), re = /\bsay:\s*"([^"]+)"/g; let m; while ((m = re.exec(src))) add(m[1]); }
// the words the toys and scene things say when tapped (2026-12-04): the WORDS table of js/toys.js, between /*WORDS*/ and /*END*/.
// Each needs a clip in toy-voice.js (one voice, Bella or Liam) or — a word the game already says — in BOTH full voices.
const TOYW = (() => { const s = fs.readFileSync(path.join(R, "js/toys.js"), "utf8"), m = s.match(/\/\*WORDS\*\/([\s\S]*?)\/\*END\*\//); if (!m) throw new Error("js/toys.js: no /*WORDS*/ … /*END*/ table"); return JSON.parse(m[1]); })();
const toyCheck = () => {
  for (const f of ["assets/audio/voice-m.js", "assets/audio/toy-voice.js"]) if (fs.existsSync(path.join(R, f))) eval(fs.readFileSync(path.join(R, f), "utf8"));
  const TV = global.TC_TOY_VOICE || {}, M = global.TC_VOICE_M || {}, keys = Object.keys(TOYW);
  const own = keys.filter((k) => TV[k]), both = keys.filter((k) => !TV[k] && TC_EL_AUDIO[k] && M[k]), miss = keys.filter((k) => !TV[k] && !(TC_EL_AUDIO[k] && M[k]));
  const f = own.filter((k) => TV[k][1] === "f").length;
  console.log(`toy words (js/toys.js): ${keys.length - miss.length} of ${keys.length} have a clip — ${own.length} in toy-voice.js (Bella ${f}, Liam ${own.length - f}), ${both.length} already said by the game in both voices${miss.length ? " — MISSING: " + miss.join(", ") : ""}`);
  return { keys, own, both, miss };
};
// --voices: the four more voices (assets/audio/voice-x.js) must hold every clip their two gates can speak, so that no line
// of those gates falls back to the first pair. Run as its own command: node tools/need_audio.js --voices
if (process.argv.includes("--voices")) {
  const { execFileSync } = require("child_process"); eval(fs.readFileSync(path.join(R, "assets/audio/voice-x.js"), "utf8")); eval(fs.readFileSync(path.join(R, "assets/audio/voice-m.js"), "utf8"));
  let bad = 0;
  for (const [vs, gs] of [[["f2", "m2"], "3,4"], [["f3", "m3"], "5,6"]]) {
    const keys = JSON.parse(execFileSync("node", [__filename, "--gates=" + gs, "--keys"]).toString());
    for (const v of vs) { const miss = keys.filter((k) => !((TC_VOICES[v] || {})[k])); bad += miss.length; console.log(`voice ${v} (gates ${gs}): ${keys.length - miss.length} of ${keys.length} clips${miss.length ? " — MISSING: " + miss.join(", ") : ""}`); }
  }
  const all = [...texts].map(norm), noM = all.filter((k) => !TC_VOICE_M[k]), noF = all.filter((k) => !have(k)); bad += noM.length + noF.length;
  bad += toyCheck().miss.length;
  console.log(`voice f (everything): ${all.length - noF.length} of ${all.length}${noF.length ? " — MISSING: " + noF.join(", ") : ""}`); console.log(`voice m (everything): ${all.length - noM.length} of ${all.length}${noM.length ? " — MISSING: " + noM.join(", ") : ""}`);
  process.exit(bad ? 1 : 0);
}
if (process.argv.includes("--keys")) { const ks = [...texts].map(norm); if (!ONLY.length) Object.keys(TOYW).forEach((k) => ks.push(k)); console.log(JSON.stringify([...new Set(ks)])); process.exit(0); } // every clip key in use (for tools/prune_audio.js)
const miss = [...texts].filter((t) => !have(norm(t))).sort();
const words = miss.filter((t) => !/\s/.test(t)), sents = miss.filter((t) => /\s/.test(t));
const chars = (a) => a.reduce((s, t) => s + t.length + 1, 0);
if (process.argv.includes("--json")) fs.writeFileSync(path.join(__dirname, "el-need.json"), JSON.stringify({ words, sentences: sents }, null, 1));
console.log(`texts ${texts.size} | already have audio ${texts.size - miss.length} | missing ${miss.length} (words ${words.length} ≈ ${chars(words)} chars, sentences ${sents.length} ≈ ${chars(sents)} chars; total ≈ ${chars(miss)} characters per voice — compare with the credits the school's ElevenLabs account has left)`);
console.log("WORDS:", words.join(" | ")); console.log("SENTENCES:\n" + sents.join("\n"));
if (!ONLY.length && toyCheck().miss.length) process.exitCode = 1;
