/* Lists (and with --apply removes) ElevenLabs clips that no screen can say any more, so the offline ZIP and the
   claude.ai backup (at most 512 files per version) do not carry dead files.
   A clip is kept when its key is one of the lines found by tools/need_audio.js (run with --keys).
   (The Wikimedia recordings were removed on 2026-12-04.)
   usage: node tools/prune_audio.js [--apply] */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const R = path.join(__dirname, "..", "english-quest", "assets", "audio");
const need = (gates) => new Set(JSON.parse(cp.execFileSync("node", [path.join(__dirname, "need_audio.js")].concat(gates ? ["--gates=" + gates] : [], ["--keys"]), { encoding: "utf8" })));
const ALL = need(""), G34 = need("3,4"), G56 = need("5,6");
// keep the lines of the Final Gate and the scratch card even if a scan misses them (the two full voices say them)
["we are friends", "we are", "who are we", "ten points", "twenty points", "thirty points", "welcome", "go", "say it", "what's in the box", "your turn"].forEach((k) => ALL.add(k));
const apply = process.argv.includes("--apply");
let gone = 0;
/* All eight lists (2026-12-08): the two full voices keep every line any screen can say; the four other voices keep the
   lines THEIR two gates can say (the same lists `node tools/need_audio.js --voices` asks for).  After --apply run
   `python3 tools/pack_voice.py` — voice-m.js and voice-x.js are made from these lists. */
for (const [man, v, keys] of [["ai-sentences", "TC_AI_AUDIO", ALL], ["el-words", "TC_EL_AUDIO", ALL], ["m-sentences", "TC_M_AI", ALL], ["m-words", "TC_M_EL", ALL],
  ["v-f2", "TC_V_F2", G34], ["v-m2", "TC_V_M2", G34], ["v-f3", "TC_V_F3", G56], ["v-m3", "TC_V_M3", G56]]) {
  const f = path.join(R, man + ".json"), m = JSON.parse(fs.readFileSync(f, "utf8"));
  const dead = Object.keys(m).filter((k) => !keys.has(k) && !keys.has(k.replace(/-/g, " ")));
  console.log(`${man}: ${Object.keys(m).length} clips, ${dead.length} no longer used${dead.length ? ": " + dead.join(" | ") : ""}`);
  if (!apply) continue;
  for (const k of dead) { const file = path.join(R, m[k].file); if (fs.existsSync(file)) fs.unlinkSync(file); delete m[k]; gone++; }
  fs.writeFileSync(f, JSON.stringify(m, null, 1));
  fs.writeFileSync(path.join(R, man + ".js"), "/* Clips made with ElevenLabs text-to-speech (AI voice, not human recordings) — generated from " + man + ".json. */\nwindow." + v + " = " + JSON.stringify(m, null, 1) + ";\n");
}
console.log(apply ? `removed ${gone} clips` : "(nothing removed — add --apply)");
