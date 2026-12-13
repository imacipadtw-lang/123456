"""Where does everything in the game come from?  A check that nothing has slipped in without a recorded source
(the teacher, 2026-12-04: 「確定不會有著作權問題嗎」).  It fails when
  - a sound file is in no manifest, or a manifest names a file that is not there;
  - a clip is not marked as an ElevenLabs AI voice with its voice and model (every sound comes from the school's own
    ElevenLabs account; the Wikimedia recordings were removed on 2026-12-04);
  - a picture file is not one of the five we made ourselves (the school emblem: its vector picture and two sizes of it; our own Ollie);
  - a page loads a script or a style sheet from another site (only Google Fonts style sheets are allowed);
  - a font file has no licence text beside it;
  - an emoji is newer than Emoji 11.0 anywhere, or a picture of a 低年級 action word is an emoji newer than Emoji 5.0;
  - a page, script, style sheet or document has a SIMPLIFIED Chinese character (the teacher, 2026-12-12: 「你要用繁體字，
    以後不要用簡體字」; the list is tools/simplified-chars.txt, made from OpenCC's tables).
It cannot judge whether a drawing or a tune resembles somebody else's work: look at new art before it goes in.
A new picture, sound, font or library needs its source and licence in english-quest/credits.html.
usage: python3 tools/audit_assets.py"""
import json, re, sys, pathlib, collections
APP = pathlib.Path(__file__).resolve().parent.parent / "english-quest"; AUD = APP / "assets/audio"
bad = []
man, kinds = {}, collections.Counter()
for name in ("el-words", "ai-sentences", "m-words", "m-sentences", "v-f2", "v-m2", "v-f3", "v-m3", "toy-words"):
    if not (AUD / (name + ".json")).exists():
        if name.startswith(("v-", "toy-")): continue
        bad.append(name + ".json is missing"); continue
    for key, e in json.loads((AUD / (name + ".json")).read_text(encoding="utf-8")).items():
        man[e["file"]] = name
        if not (AUD / e["file"]).exists(): bad.append(f"{name}.json: {e['file']} is not on the disk")
        kinds[e.get("voice", "?").split(" - ")[0]] += 1
        if not (e.get("ai") is True and e.get("voice") and e.get("model") and "ElevenLabs" in e.get("source", "")): bad.append(f"{name}.json {key}: not marked as an ElevenLabs AI voice with voice and model")
if list(AUD.glob("credits.js*")): bad.append("the Wikimedia manifest is back (credits.json / credits.js): every sound must be an ElevenLabs clip of the school's account")
for p in sorted(AUD.rglob("*.mp3")):
    if str(p.relative_to(AUD)) not in man: bad.append(f"sound file in no manifest: {p.relative_to(APP)}")
OURS = {"assets/img/ollie-cheer.png", "assets/img/ollie-wave.png", "assets/img/tucheng-emblem-192.png", "assets/img/tucheng-emblem-512.png", "assets/img/tucheng-emblem.svg"}
pics = [str(p.relative_to(APP)) for p in APP.rglob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico", ".bmp", ".avif")]
for p in pics:
    if p not in OURS: bad.append(f"picture file with no recorded source: {p}")
pages = sorted(APP.glob("*.html")) + [APP / "downloads/online-shortcut.html", APP.parent / "deploy/claude-launch.html"]
for page in pages:
    t = page.read_text(encoding="utf-8")
    for u in re.findall(r"<script[^>]+src=[\"'](https?:[^\"']+)", t): bad.append(f"{page.name}: script from another site: {u}")
    for u in re.findall(r"<link[^>]+rel=[\"']stylesheet[\"'][^>]*href=[\"'](https?:[^\"']+)", t) + re.findall(r"<link[^>]+href=[\"'](https?:[^\"']+)[\"'][^>]*rel=[\"']stylesheet", t):
        if not u.startswith("https://fonts.googleapis.com/"): bad.append(f"{page.name}: style sheet from another site: {u}")
fonts = sorted(p.name for p in (APP / "fonts").glob("*.woff2"))
if fonts and not (APP / "fonts/Fredoka-OFL.txt").exists(): bad.append("fonts/: the licence text of Fredoka is missing")
if any(not f.startswith("fredoka-") for f in fonts): bad.append("fonts/: a font other than Fredoka has no licence recorded here")
# Emoji are no files: each computer draws them with its OWN emoji font (Windows: Segoe UI Emoji, Android: Noto Color Emoji,
# iPad: Apple Color Emoji), so the game ships nothing of anybody else's for them. But where the font is older than the emoji the
# computer draws an empty box (2026-12-10: 🫧 🪥 🪟 are missing on every Windows 10; the teacher: 「有疑慮的自動都換」). So no
# emoji newer than Emoji 11.0 (2018: Windows 10 1809 and later, every Windows 11, Android 9) is written in any page or script,
# and the pictures of the 低年級 action words (ACT in js/puzzles.js: beside the letter, round Ollie, in the gift box) are our
# own drawings ("@name") or emoji of Emoji 5.0 (2017: Windows 10 1709, Android 8) and older. The code points: those of
# Unicode's emoji-data.txt (2024) first in Emoji 11.0 / 12.0–16.0; the whole block U+1FA70–U+1FAFF is new since 12.0.
def cps(spec):
    s = set()
    for x in spec.split(): a, _, b = x.partition("-"); s.update(range(int(a, 16), int(b or a, 16) + 1))
    return s
E11 = cps("265F 267E 1F6F9 1F94D-1F94F 1F96C-1F970 1F973-1F976 1F97A 1F97C-1F97F 1F998-1F9A2 1F9B0-1F9B9 1F9C1-1F9C2 1F9E7-1F9FF")
E12UP = cps("26A7 1F6D5-1F6D7 1F6DC-1F6DF 1F6FA-1F6FC 1F7E0-1F7EB 1F7F0 1F90C-1F90F 1F93F 1F971-1F972 1F977-1F979 1F97B 1F9A3-1F9AF 1F9BA-1F9BF 1F9C3-1F9CF 1FA70-1FAFF")
shipped = pages + sorted(APP.glob("js/**/*.js")) + sorted(APP.glob("css/*.css"))
for f in shipped:
    for i, line in enumerate(f.read_text(encoding="utf-8").split("\n"), 1):
        for ch in sorted(set(c for c in line if ord(c) in E12UP)):
            bad.append(f"{f.relative_to(APP.parent)}:{i}: the emoji {ch} (U+{ord(ch):04X}) is newer than Emoji 11.0 — an empty box on many classroom computers")
act = re.search(r"const ACT = \{(.*?)\n  \};", (APP / "js/puzzles.js").read_text(encoding="utf-8"), re.S)
acts = re.findall(r"(\w+): \[\"[^\"]*\", \"\w+\", \[([^\]]*)\]", act.group(1)) if act else []
if len(acts) < 50: bad.append(f"js/puzzles.js: the ACT table of the action words was not found ({len(acts)} rows)")
own = 0
for word, props in acts:
    for prop in re.findall(r'"([^"]*)"', props):
        if prop.startswith("@"): own += 1; continue  # one of our own drawings (tests/low-level.js and room-fit.js check that it is drawn)
        if "\u200d" in prop or any(ord(c) in E11 | E12UP for c in prop):
            bad.append(f"js/puzzles.js ACT {word}: {prop} — the picture of a 低年級 word must be our own drawing (\"@name\") or an emoji of Emoji 5.0 or older")
# Traditional Chinese only (2026-12-12): the pages, scripts and style sheets above, the classroom launcher, the documents and the
# downloads that are text, the voice lists, and the tools (their notes are read by the next person who works on the game)
SIMP = set("".join(l.strip() for l in (APP.parent / "tools/simplified-chars.txt").read_text(encoding="utf-8").split("\n") if l.strip() and not l.startswith("#")))
ALLOW = set()  # a character the list flags by mistake (it is also Taiwan's own form) — add it here with the reason
texts = shipped + sorted(APP.glob("*.md")) + sorted(APP.glob("downloads/*.txt")) + sorted(AUD.glob("*.json")) + [APP.parent / "CLAUDE.md"] + \
    sorted(p for p in (APP.parent / "tools").rglob("*") if p.suffix in (".py", ".js", ".md") and p.is_file()) + sorted((APP.parent / "deploy").glob("*.*"))
for f in texts:
    if f.suffix not in (".html", ".js", ".css", ".md", ".txt", ".json", ".py"): continue
    for i, line in enumerate(f.read_text(encoding="utf-8", errors="replace").split("\n"), 1):
        for ch in sorted(set(c for c in line if c in SIMP and c not in ALLOW)):
            bad.append(f"{f.relative_to(APP.parent)}:{i}: the Simplified character {ch} — write the Traditional one (Taiwan)")
print(f"sound files: {len(man)}, all ElevenLabs AI voices —  " + "  ".join(f"{k}: {v}" for k, v in sorted(kinds.items())))
print(f"picture files: {len(pics)} (the school emblem and our own Ollie)   font files: {len(fonts)} (Fredoka, SIL Open Font License)   pages checked: {len(pages)}")
print(f"emoji: none newer than Emoji 11.0 in {len(shipped)} pages, scripts and style sheets; the {len(acts)} action words: {own} pictures are our own drawings, the rest emoji of Emoji 5.0 or older")
for b in bad: print("PROBLEM  " + b)
print(f"Chinese: no Simplified character in {len(texts)} pages, scripts, documents and tools (tools/simplified-chars.txt: {len(SIMP)} characters)")
print("OK: every sound, picture and font file has a recorded source; no page loads code from another site; every emoji is one the classroom computers can draw; all Chinese is Traditional" if not bad else f"{len(bad)} problem(s)")
sys.exit(1 if bad else 0)
