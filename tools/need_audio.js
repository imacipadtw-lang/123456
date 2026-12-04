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
const texts = new Set(), add = (t) => { if (t && /[a-z]/i.test(t)) String(t).replace(/\[[^\]]*\]/g, " ").split(/[.!?…,;:]+/).map((x) => x.trim()).filter((x) => /[a-z]/i.test(x)).forEach((x) => texts.add(x)); };
const C = TC_CONTENT;
const ONLY = ((process.argv.find((a) => a.startsWith("--gates=")) || "").slice(8).split(",").filter(Boolean)).map(Number); // [] = every gate
// 低年級: the easy word Ollie says while he does the action (the ACT table of js/puzzles.js: item word → easy word)
const ACT = {}; { const src = fs.readFileSync(path.join(R, "js/puzzles.js"), "utf8"), re = /^\s+([a-z]+): \["([^"]+)", "ab[A-Za-z]+"/gm; let m; while ((m = re.exec(src))) ACT[m[1]] = m[2]; }
const low = (w) => { const k = String(w || "").toLowerCase().trim(); if (k) add(ACT[k] || ACT[k.replace(/s$/, "")] || k); };
for (const g of Object.keys(C.gates).map(Number)) {
  if (ONLY.length && !ONLY.includes(g)) continue;
  const G = C.gates[g]; add(G.teacher);
  [].concat(G.scenes || [], G.qa || [], G.finale ? [G.finale] : [], G.actions || [], G.quiet ? [G.quiet, G.wake] : [], G.words || [], G.lines || [], G.pages || [], C.hunt[g] ? [C.hunt[g]] : []).forEach((x) => low(x.w));
  (C.sentences[g] || []).forEach((x) => low(x.keys[0][0]));
  (G.items || []).forEach((x) => add(x.say)); // gates 7 and 8 (picture quizzes): the English word the child says
  (G.scenes || []).forEach((x) => { add(x.say); add(x.w); });
  (G.qa || []).forEach((x) => { add(x.t); add(x.say); add(x.w); }); if (G.finale) { add(G.finale.t); add(G.finale.say); add(G.finale.w); }
  (G.actions || []).forEach((x) => { add(x.say); add(x.w); }); if (G.quiet) { add(G.quiet.say); add(G.wake.say); }
  (G.words || []).forEach((x) => add(x.w)); (G.lines || []).forEach((x) => { add(x.say); add(x.w); });
  (G.pages || []).forEach((x) => { add(x.t); add(x.say); add(x.w); }); if (G.ending) add(G.ending.say);
  const H = C.hunt[g]; if (H) { add(H.text); add(H.w); } // the mystery-box sentence of this gate
  if (G.key === "monster") { add("What are they?"); (G.words || []).forEach((x) => add(/^(teeth|hands)$/.test(x.w) ? "They're " + x.w + "." : "It's " + (/^(water)$/.test(x.w) ? "" : /^[aeiou]/.test(x.w) ? "an " : "a ") + x.w + ".")); }
  (C.sentences[g] || []).forEach((x) => add(x.s));
}
Object.values(C.greetings).forEach((g) => { add(g.teacher); add(g.say); add(g.word); }); add(C.clap.say); C.praise.forEach(add); add("Welcome"); add("Go");
add("Find the small letter"); add("Find the big letter"); // 低年級: the two letter tasks (js/core.js)
if (!ONLY.length) Object.values(ACT).forEach(add); // every easy word of the table
low(C.greetings.hi.word); low("friend");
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
console.log(`texts ${texts.size} | already have audio ${texts.size - miss.length} | missing ${miss.length} (words ${words.length} ≈ ${chars(words)} chars, sentences ${sents.length} ≈ ${chars(sents)} chars; total ≈ ${chars(miss)} of the 30,003 monthly)`);
console.log("WORDS:", words.join(" | ")); console.log("SENTENCES:\n" + sents.join("\n"));
if (!ONLY.length && toyCheck().miss.length) process.exitCode = 1;
