#!/usr/bin/env python3
"""The second voice (a man's voice, ElevenLabs): build the list the pages load.

The clips live in english-quest/assets/audio/m/ai/ and m/el/, described by m-sentences.json and m-words.json
(same clip keys as ai-sentences.json / el-words.json). The pages do not load those two big manifests; they load
assets/audio/voice-m.js, a short list  clip key → file.

    python3 tools/pack_voice.py                 writes english-quest/assets/audio/voice-m.js   (key → "m/ai/x.mp3")
    python3 tools/pack_voice.py --packed FILE   also writes FILE: the same list with every clip built in as a data:
                                                address — ONE file instead of ~150, for the claude.ai backup, which
                                                holds at most 512 files (publish FILE as assets/audio/voice-m.js there)

Four more voices (2026-12-04; six in all, a pair for every two gates): their clips live in assets/audio/v/<voice>/,
described by v-f2.json, v-m2.json, v-f3.json, v-m3.json (the same clip keys). The pages load ONE short list for all four,
assets/audio/voice-x.js:  TC_VOICES = voice → clip key → file,  and TC_VOICE_GAIN = how loud each of the six voices is played
so that they sound equally loud (from the mean level of each voice's clips, measured with ffmpeg).
    --packed-x FILE   the list of the four voices with every clip built in (publish FILE as assets/audio/voice-x.js)

The words the toys and scene things say (2026-12-04): their clips live in assets/audio/toy/, described by toy-words.json
(each word in ONE voice, Bella or Liam); the gate page loads assets/audio/toy-voice.js:  TC_TOY_VOICE = clip key → [file, voice].
    --packed-toy FILE the same list with every clip built in (publish FILE as assets/audio/toy-voice.js)
"""
import base64, json, pathlib, re, subprocess, sys

AUD = pathlib.Path(__file__).resolve().parent.parent / "english-quest" / "assets" / "audio"
voice, name = {}, ""
for man, first in (("m-words.json", "el-words.json"), ("m-sentences.json", "ai-sentences.json")):
    p = AUD / man
    if not p.exists(): continue
    m = json.loads(p.read_text(encoding="utf-8")); ref = json.loads((AUD / first).read_text(encoding="utf-8"))
    for k, v in m.items():
        if k not in ref: print("  (not in " + first + ", skipped: " + k + ")"); continue
        assert (AUD / v["file"]).exists(), v["file"]
        voice[k] = v["file"]; name = v.get("voice", name)
    miss = [k for k in ref if k not in m]
    if miss: print("  " + man + " has no clip for: " + ", ".join(miss) + "  → these lines keep the first voice")
head = "/* The second voice (" + (name or "not recorded yet") + ", ElevenLabs text-to-speech — an AI voice, not a human recording):\n   clip key → file. Made by tools/pack_voice.py from m-words.json and m-sentences.json; do not edit by hand. */\n"
(AUD / "voice-m.js").write_text(head + "window.TC_VOICE_M = " + json.dumps(voice, ensure_ascii=False, indent=0) + ";\n", encoding="utf-8")
print("voice-m.js:", len(voice), "clips,", name or "no voice yet")
# ---- the four more voices ----
MORE = ("f2", "m2", "f3", "m3")
more = {}
for v in MORE:
    p = AUD / f"v-{v}.json"
    if not p.exists(): continue
    m = json.loads(p.read_text(encoding="utf-8"))
    for k, e in m.items(): assert (AUD / e["file"]).exists(), e["file"]
    more[v] = {k: e["file"] for k, e in m.items()}
def mean_db(files):
    """mean level of a set of clips, in dB (the average of ffmpeg's mean_volume)"""
    vals = []
    for f in files:
        err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(AUD / f), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
        m = re.search(r"mean_volume: (-?[\d.]+) dB", err)
        if m: vals.append(float(m.group(1)))
    return sum(vals) / len(vals) if vals else None
first = {}
for man in ("el-words.json", "ai-sentences.json"): first.update({k: e["file"] for k, e in json.loads((AUD / man).read_text(encoding="utf-8")).items()})
level = {"f": mean_db(first.values()), "m": mean_db(voice.values())}
for v, d in more.items(): level[v] = mean_db(d.values())
level = {v: x for v, x in level.items() if x is not None}
quiet = min(level.values()) if level else 0
gain = {v: round(min(1.0, 10 ** ((quiet - x) / 20)), 3) for v, x in level.items()}   # the quietest voice plays at 1, the others a little softer
head_x = "/* Four more voices (ElevenLabs text-to-speech — AI voices, not human recordings): voice → clip key → file, and how loud each of\n   the six voices is played. Made by tools/pack_voice.py from v-f2.json … v-m3.json; do not edit by hand. */\n"
tail_x = "\nwindow.TC_VOICE_GAIN = " + json.dumps(gain) + ";\n"
(AUD / "voice-x.js").write_text(head_x + "window.TC_VOICES = " + json.dumps(more, ensure_ascii=False) + ";" + tail_x, encoding="utf-8")
print("voice-x.js:", {v: len(d) for v, d in more.items()}, "| mean level dB:", {v: round(x, 1) for v, x in level.items()}, "| gain:", gain)
if "--packed-x" in sys.argv:
    out = pathlib.Path(sys.argv[sys.argv.index("--packed-x") + 1])
    packed = {v: {k: "data:audio/mpeg;base64," + base64.b64encode((AUD / f).read_bytes()).decode("ascii") for k, f in d.items()} for v, d in more.items()}
    out.write_text(head_x + "window.TC_VOICES = " + json.dumps(packed) + ";" + tail_x, encoding="utf-8")
    print("packed:", out, round(out.stat().st_size / 1e6, 2), "MB")
# ---- the words the toys and the scene things say when a child taps them (2026-12-04) ----
# toy-words.json (one voice per word, Bella or Liam) → assets/audio/toy-voice.js:  TC_TOY_VOICE = clip key → [file, "f" | "m"]
TOY = AUD / "toy-words.json"
if TOY.exists():
    tm = json.loads(TOY.read_text(encoding="utf-8")); toy = {}
    for k, e in tm.items():
        assert (AUD / e["file"]).exists(), e["file"]
        toy[k] = [e["file"], "m" if e.get("voiceId") == "TX3LPaxmHKxFdv7VOQHJ" else "f"]
    head_t = "/* The words the toys and the scene things say when they are tapped (ElevenLabs text-to-speech — AI voices Bella and Liam,\n   not human recordings): clip key → [file, voice]. Made by tools/pack_voice.py from toy-words.json; do not edit by hand. */\n"
    (AUD / "toy-voice.js").write_text(head_t + "window.TC_TOY_VOICE = " + json.dumps(toy, ensure_ascii=False, indent=0) + ";\n", encoding="utf-8")
    print("toy-voice.js:", len(toy), "clips (f:", sum(v[1] == "f" for v in toy.values()), " m:", sum(v[1] == "m" for v in toy.values()), ")")
    if "--packed-toy" in sys.argv:
        out = pathlib.Path(sys.argv[sys.argv.index("--packed-toy") + 1])
        out.write_text(head_t + "window.TC_TOY_VOICE = " + json.dumps({k: ["data:audio/mpeg;base64," + base64.b64encode((AUD / f).read_bytes()).decode("ascii"), v] for k, (f, v) in toy.items()}) + ";\n", encoding="utf-8")
        print("packed:", out, round(out.stat().st_size / 1e6, 2), "MB")
if "--packed" in sys.argv:
    out = pathlib.Path(sys.argv[sys.argv.index("--packed") + 1])
    packed = {k: "data:audio/mpeg;base64," + base64.b64encode((AUD / f).read_bytes()).decode("ascii") for k, f in voice.items()}
    out.write_text(head + "window.TC_VOICE_M = " + json.dumps(packed) + ";\n", encoding="utf-8")
    print("packed:", out, round(out.stat().st_size / 1e6, 2), "MB")
