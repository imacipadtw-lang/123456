"""Print the `files` map (JSON) for publishing english-quest/ as the claude.ai backup page.

One version of the backup holds at most 512 files, so only Bella's clips go up file by file. The clips of the five other
voices travel inside two packed lists made by `python3 tools/pack_voice.py --packed <A> --packed-x <B>`:
    python3 deploy/claude_files.py --packed-m <A> --packed-x <B>
maps `assets/audio/voice-m.js` and `assets/audio/voice-x.js` to those files. The folders `assets/audio/m/` and
`assets/audio/v/` and the .json manifests of those voices are never published there; the words the toys say travel the same
way: make <C> with `python3 tools/pack_voice.py --packed-toy <C>`, then `--packed-toy <C>` here maps `assets/audio/toy-voice.js`
to it (the folder `assets/audio/toy/` and toy-words.json stay off; toy-words.js goes up for credits.html); nor is `downloads/` (the files for the
teachers: no page links to them, they are fetched from GitHub); nor is `js/offline.js` (only the home page and sw.js use it — the
📥 離線版 button of the main site; the backup has its own launcher and no service worker)."""
import json, subprocess, sys
arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else ""
packed = {"assets/audio/voice-m.js": arg("--packed-m"), "assets/audio/voice-x.js": arg("--packed-x"), "assets/audio/toy-voice.js": arg("--packed-toy")}
names = subprocess.run(["git", "ls-files", "english-quest"], capture_output=True, text=True, check=True).stdout.split()
skip = {"index.html", "README.md", "sw.js", "assets/audio/m-words.json", "assets/audio/m-sentences.json",
        "assets/audio/v-f2.json", "assets/audio/v-m2.json", "assets/audio/v-f3.json", "assets/audio/v-m3.json",
        "assets/audio/toy-words.json", "js/offline.js",
        "app.webmanifest", "assets/img/tucheng-emblem-512.png"}
m = {}
for n in names:
    p = n[len("english-quest/"):]
    if p in skip or p.startswith(("apps-script/", "assets/audio/m/", "assets/audio/v/", "assets/audio/toy/", "downloads/")):
        continue
    if packed.get(p):
        m[p] = {"from": packed[p], "contentType": "text/javascript"}
    else:
        m[p] = {"from": p, "contentType": "text/plain"} if p.endswith(".LICENSE") else p
print(json.dumps(m, ensure_ascii=False))
