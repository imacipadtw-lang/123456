"""The offline copy of the 📥 離線版 button (english-quest/js/offline.js, sw.js; the teacher, 2026-12-13).

    python3 tools/offline_version.py           writes VERSION / BYTES / COUNT into js/offline.js
    python3 tools/offline_version.py --check   says OK, or what is wrong (before every push)

VERSION is a fingerprint of every file of the copy: when any of them changes, the version changes, the browsers install the
new sw.js, and a computer that saved the copy downloads the whole new one (sw.js keeps the old copy until that has worked).
The check also fails when a file of the copy is missing, or when a page, a style sheet or a script of the copy names a local
file (script, style sheet, picture, font, clip list, page) that is not in the copy — a new file must go into the lists of
js/offline.js, or it would be missing on the day without internet."""
import hashlib, json, os, re, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "english-quest"))
SRC = os.path.join(ROOT, "js", "offline.js")
text = open(SRC, encoding="utf-8").read()


def arr(name):
    m = re.search(r"const %s = (\[[^\]]*\]);" % name, text)
    if not m:
        sys.exit("js/offline.js: no list " + name)
    return json.loads(m.group(1))


PAGES, FILES, VOICES = arr("PAGES"), arr("FILES"), arr("VOICES")
voices = ["assets/audio/%s.json" % v for v in VOICES]
lst, seen = [], set()


def add(u):
    if u not in seen:
        seen.add(u)
        lst.append(u)


for u in PAGES + FILES + voices:
    add(u)
for v in voices:
    for a in json.load(open(os.path.join(ROOT, v), encoding="utf-8")).values():
        if isinstance(a, dict) and a.get("file"):
            add("assets/audio/" + a["file"])

path = lambda u: os.path.join(ROOT, "index.html" if u == "./" else u)
# the pages compute the same fingerprint (TC_OFFLINE.fingerprint): their sort must give the same order as Python's
problems_ascii = [u for u in lst if not u.isascii()]
problems = ["missing: " + u for u in lst if not os.path.isfile(path(u))] + ["not a plain ASCII name (the pages sort names as UTF-16): " + u for u in problems_ascii]

# every local file that a page, a style sheet or a script of the copy names must be in the copy
REF_HTML = [r"<script\b[^>]*\bsrc=\"([^\"]+)\"", r"<link\b[^>]*\bhref=\"([^\"]+)\"", r"<img\b[^>]*\bsrc=\"([^\"]+)\"",
            r"<a\b[^>]*\bhref=\"([^\"]+\.html)(?:[?#][^\"]*)?\"", r"url\(\s*['\"]?([^)'\"]+)['\"]?\s*\)"]
REF_JS = [r"[\"'`]((?:assets|fonts|css|js)/[^\"'`?#\s$]+\.(?:png|svg|jpg|jpeg|webp|gif|mp3|js|json|css|woff2?))[\"'`]",
          r"[\"'`]([a-z-]+\.html)(?:[?#][^\"'`]*)?[\"'`]"]
for u in lst:
    if u == "./" or not os.path.isfile(path(u)) or not u.endswith((".html", ".css", ".js")) or u.startswith("assets/audio/"):
        continue  # (the clip lists are data: their files are added above)
    src, base = open(path(u), encoding="utf-8").read(), os.path.dirname(u)
    pats = REF_HTML if u.endswith((".html", ".css")) else REF_JS
    for pat in pats:
        for ref in re.findall(pat, src):
            ref = ref.split("#")[0].split("?")[0]
            if not ref or re.match(r"^(?:[a-z]+:|//|#|\$\{)", ref) or "${" in ref:
                continue
            r = os.path.normpath(os.path.join(base, ref)).replace(os.sep, "/") if u.endswith(".css") else os.path.normpath(ref).replace(os.sep, "/")
            if r.startswith(("downloads/", "../", "apps-script/")) or r == "sw.js":
                continue  # files to download or other sites: not part of a visit
            if r not in seen and os.path.isfile(os.path.join(ROOT, r)):
                problems.append("%s names %s, which is not in the copy (js/offline.js)" % (u, r))

h, other = hashlib.sha256(), 0
for u in sorted(lst):
    if u == "js/offline.js":  # it holds the fingerprint itself (its size is added below)
        continue
    b = open(path(u), "rb").read()
    other += len(b)
    h.update(u.encode() + b"\0" + b + b"\0")
version, count = h.hexdigest()[:12], len(lst)
cur = re.search(r'const VERSION = "([^"]*)", BYTES = (\d+), COUNT = (\d+); // OFFLINE-VERSION', text)
if not cur:
    sys.exit("js/offline.js: no OFFLINE-VERSION line")


def render(total):
    return text[:cur.start()] + 'const VERSION = "%s", BYTES = %d, COUNT = %d; // OFFLINE-VERSION' % (version, total, count) + text[cur.end():]


total = other + len(text.encode())
for _ in range(4):  # BYTES counts js/offline.js too, whose length depends on the digits of BYTES
    total = other + len(render(total).encode())
new = render(total)
# sw.js imports the list under an address that carries the version: a new version is a new sw.js (the browsers notice it at
# once) and a new address (no browser takes the old list from its own cache)
SW = os.path.join(ROOT, "sw.js")
sw = open(SW, encoding="utf-8").read()
imp = re.search(r'importScripts\("js/offline\.js\?v=([^"]*)"\); // OFFLINE-VERSION', sw)
if not imp:
    sys.exit("sw.js: no OFFLINE-VERSION importScripts line")
sw_new = sw[:imp.start(1)] + version + sw[imp.end(1):]

if "--check" in sys.argv:
    if new != text:
        problems.append("js/offline.js says version %s, %s files, %s bytes; the files say %s, %d files, %d bytes: run python3 tools/offline_version.py"
                        % (cur.group(1), cur.group(3), cur.group(2), version, count, total))
    if sw_new != sw:
        problems.append("sw.js imports version %s, the files say %s: run python3 tools/offline_version.py" % (imp.group(1), version))
    for p in problems:
        print("FAIL", p)
    if problems:
        sys.exit(1)
    print("OK  the offline copy: %d files, %.1f MB, version %s" % (count, total / 1048576, version))
else:
    for p in problems:
        print("FAIL", p)
    if new != text:
        open(SRC, "w", encoding="utf-8").write(new)
    if sw_new != sw:
        open(SW, "w", encoding="utf-8").write(sw_new)
    print("%s  js/offline.js and sw.js: %d files, %.1f MB, version %s" % ("FAIL" if problems else "OK", count, total / 1048576, version))
    sys.exit(1 if problems else 0)
