"""What the claude.ai backup has to receive NOW: the `files` map with only what changed since the last publish.

    python3 tools/pack_voice.py --packed <A> --packed-x <B> --packed-toy <C>
    python3 deploy/claude_changes.py --packed-m <A> --packed-x <B> --packed-toy <C> --out <map.json>
    ... publish deploy/claude-launch.html with root "english-quest" and the map of <map.json> ...
    python3 deploy/claude_changes.py --packed-m <A> --packed-x <B> --packed-toy <C> --done

`deploy/published.json` remembers the commit the backup was last published from and the hashes of the three packed lists
as the backup holds them (the first 32 hex digits of their SHA-256, as the Artifact tool's file listing prints them).
A file is sent when it is new or differs from that commit; a file that is gone is sent as null. `--done` writes the new
state after a publish that worked. Publish from a committed tree: the script stops when `english-quest/` has changes
that are not committed (the record names a commit)."""
import datetime, hashlib, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else ""
git = lambda *a, text=True: subprocess.run(["git"] + list(a), capture_output=True, text=text, check=True).stdout
STATE = "deploy/published.json"
state = json.load(open(STATE, encoding="utf-8"))
packed = {"assets/audio/voice-m.js": arg("--packed-m"), "assets/audio/voice-x.js": arg("--packed-x"), "assets/audio/toy-voice.js": arg("--packed-toy")}
if not all(packed.values()):
    sys.exit("give the three packed lists: --packed-m <A> --packed-x <B> --packed-toy <C> (made by tools/pack_voice.py)")
if git("status", "--porcelain", "--", "english-quest", "deploy/claude-launch.html").strip():
    sys.exit("commit the changes under english-quest/ first: the record of a publish names a commit")
sha = lambda data: hashlib.sha256(data).hexdigest()[:32]
now = json.loads(subprocess.run([sys.executable, "deploy/claude_files.py", "--packed-m", packed["assets/audio/voice-m.js"], "--packed-x", packed["assets/audio/voice-x.js"],
                                 "--packed-toy", packed["assets/audio/toy-voice.js"]], capture_output=True, text=True, check=True).stdout)
packed_now = {p: sha(open(f, "rb").read()) for p, f in packed.items()}

if "--done" in sys.argv:
    state.update(commit=git("rev-parse", "--short", "HEAD").strip(), date=datetime.date.today().isoformat(), files=len(now) + 1, packed=packed_now)
    json.dump(state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(STATE, "a", encoding="utf-8").write("\n")
    print("recorded:", state["commit"], state["date"], state["files"], "files")
    sys.exit(0)

# the names the backup holds now = the publishing rules of claude_files.py applied to the tree of the last published commit
SKIP = {"index.html", "README.md", "sw.js", "assets/audio/m-words.json", "assets/audio/m-sentences.json", "assets/audio/v-f2.json", "assets/audio/v-m2.json",
        "assets/audio/v-f3.json", "assets/audio/v-m3.json", "assets/audio/toy-words.json", "js/offline.js",
        "app.webmanifest", "assets/img/tucheng-emblem-512.png"}
OFF = ("apps-script/", "assets/audio/m/", "assets/audio/v/", "assets/audio/toy/", "downloads/")
old = set()
for n in git("ls-tree", "-r", "--name-only", state["commit"], "english-quest").split("\n"):
    p = n[len("english-quest/"):]
    if n and p not in SKIP and not p.startswith(OFF):
        old.add(p)
changed = set(n[len("english-quest/"):] for n in git("diff", "--name-only", state["commit"], "HEAD", "--", "english-quest").split("\n") if n)
out, new, mod = {}, [], []
for p, src in now.items():
    if p in packed:
        if packed_now[p] != state["packed"].get(p):
            out[p] = src; mod.append(p)
    elif p not in old:
        out[p] = src; new.append(p)
    elif p in changed:
        out[p] = src; mod.append(p)
gone = sorted(old - set(now))
for p in gone:
    out[p] = None
if arg("--out"):
    json.dump(out, open(arg("--out"), "w", encoding="utf-8"), ensure_ascii=False)
print("last publish: commit", state["commit"], "(" + state["date"] + ",", state["files"], "files)")
print("the new version will hold", len(now) + 1, "files with the page (limit 512); this publish sends", len(out), "(limit 255):",
      len(new), "new,", len(mod), "changed,", len(gone), "removed")
print("changed:", " ".join(mod) or "-")
print("new, not a clip:", " ".join(p for p in new if not p.endswith(".mp3")) or "-", "| new clips:", sum(p.endswith(".mp3") for p in new))
print("removed:", " ".join(gone) or "-")
print("the page itself (deploy/claude-launch.html):", "changed" if git("diff", "--name-only", state["commit"], "HEAD", "--", "deploy/claude-launch.html").strip() else "the same", "(it is sent with every publish)")
