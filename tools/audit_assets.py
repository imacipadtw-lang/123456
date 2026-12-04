"""Where does everything in the game come from?  A check that nothing has slipped in without a recorded source
(the teacher, 2026-12-04: 「確定不會有著作權問題嗎」).  It fails when
  - a sound file is in no manifest, or a manifest names a file that is not there;
  - a Wikimedia recording has no speaker, licence, licence link or source page;
  - an ElevenLabs clip is not marked as an AI voice with its voice and model;
  - a picture file is not one of the four we made ourselves (the school emblem, our own Ollie);
  - a page loads a script or a style sheet from another site (only Google Fonts style sheets are allowed);
  - a font file has no licence text beside it.
It cannot judge whether a drawing or a tune resembles somebody else's work: look at new art before it goes in.
A new picture, sound, font or library needs its source and licence in english-quest/credits.html.
usage: python3 tools/audit_assets.py"""
import json, re, sys, pathlib, collections
APP = pathlib.Path(__file__).resolve().parent.parent / "english-quest"; AUD = APP / "assets/audio"
bad = []
man, kinds = {}, collections.Counter()
for name in ("credits", "el-words", "ai-sentences", "m-words", "m-sentences"):
    for key, e in json.loads((AUD / (name + ".json")).read_text(encoding="utf-8")).items():
        man[e["file"]] = name
        if not (AUD / e["file"]).exists(): bad.append(f"{name}.json: {e['file']} is not on the disk")
        if name == "credits":
            kinds[e.get("licence", "?")] += 1
            miss = [k for k in ("speaker", "licence", "page", "changes") if not e.get(k)]
            if e.get("licence") not in ("Public domain", "CC0") and not e.get("licenceUrl"): miss.append("licenceUrl")
            if miss: bad.append(f"Wikimedia recording {key}: no {', '.join(miss)}")
            if not re.match(r"(CC BY(-SA)? [234]\.\d|CC0|Public domain)$", e.get("licence", "")): bad.append(f"Wikimedia recording {key}: licence “{e.get('licence')}” is not one we have checked")
        else:
            kinds["ElevenLabs AI voice"] += 1
            if not (e.get("ai") is True and e.get("voice") and e.get("model") and "ElevenLabs" in e.get("source", "")): bad.append(f"{name}.json {key}: not marked as an ElevenLabs AI voice with voice and model")
for p in sorted(AUD.rglob("*.mp3")):
    if str(p.relative_to(AUD)) not in man: bad.append(f"sound file in no manifest: {p.relative_to(APP)}")
OURS = {"assets/img/ollie-cheer.png", "assets/img/ollie-wave.png", "assets/img/tucheng-emblem-192.png", "assets/img/tucheng-emblem.svg"}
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
print(f"sound files: {len(man)}  " + "  ".join(f"{k}: {v}" for k, v in sorted(kinds.items())))
print(f"picture files: {len(pics)} (the school emblem and our own Ollie)   font files: {len(fonts)} (Fredoka, SIL Open Font License)   pages checked: {len(pages)}")
for b in bad: print("PROBLEM  " + b)
print("OK: every sound, picture and font file has a recorded source; no page loads code from another site" if not bad else f"{len(bad)} problem(s)")
sys.exit(1 if bad else 0)
