"""A second machine check of the voice clips: OpenAI Whisper (faster-whisper, the small.en model) writes down what it hears
in every clip — no list to choose from — and the text is compared with the clip's own line.

usage: python3 tools/verify_whisper.py english-quest/assets/audio <dir with faster_whisper> <dir for the model> <out.json> [lists…]
       (lists: el-words ai-sentences m-words m-sentences v-f2 v-m2 v-f3 v-m3; the result is saved after every list, so a
       stopped run keeps what it has and can go on with the lists that are left)

How the two texts are compared: capitals and punctuation do not count, spaces do not count ("lunch box" = "lunchbox"), and
these spellings of the same word count as the same: 1 / 2 / 3 / 6 = one / two / three / six, OK = okay, all right = alright.
(10 / 20 / 30 for ten / twenty / thirty is NOT in that table, so "10 points." is listed as written differently.)
The json keeps, per list, the number of clips, how many were written as their line, the ones written differently ("bad")
and what was written for EVERY clip ("heard").

What it can NOT show: a word with two readings is written the same either way (tools/verify_readings.py and
tools/verify_voicing.py look at those), and it often writes numbers as figures ("10 points") and they're as their — the
words are the same.  A programme, not an ear."""
import json, os, re, subprocess, sys
sys.path.insert(0, sys.argv[2])
from faster_whisper import WhisperModel
import numpy as np

AUD, OUT = sys.argv[1], sys.argv[4]
LISTS = sys.argv[5:] or ["el-words", "ai-sentences", "m-words", "m-sentences", "v-f2", "v-m2", "v-f3", "v-m3"]
def pcm(f):  # 0.4 s of silence before and 0.6 s after: a very short clip is heard better that way
    return np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-af", "adelay=400|400,apad=pad_dur=0.6", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32)
model = WhisperModel("small.en", device="cpu", compute_type="int8", download_root=sys.argv[3])
norm = lambda t: re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' ]", " ", t.lower().replace("’", "'").replace("-", " "))).strip()
NUM = {"1": "one", "2": "two", "3": "three", "6": "six"}
EQ = {"alright": "all right", "okay": "ok"}
def canon(t):
    t = norm(t); t = " ".join(NUM.get(w, w) for w in t.split())
    for k, v in EQ.items(): t = re.sub(r"\b" + k + r"\b", v, t)
    return t

res = json.load(open(OUT)) if os.path.exists(OUT) else {}
for man in LISTS:
    d = json.load(open(os.path.join(AUD, man + ".json"), encoding="utf-8")); ok = 0; bad = []; all_heard = {}
    for k, v in d.items():
        segs, _ = model.transcribe(pcm(os.path.join(AUD, v["file"])), language="en", beam_size=5, temperature=0, condition_on_previous_text=False, without_timestamps=True)
        heard = " ".join(s.text.strip() for s in segs); all_heard[v["text"]] = heard
        a, b = canon(heard), canon(v["text"])
        good = a == b or a.replace(" ", "") == b.replace(" ", "")
        ok += good
        if not good: bad.append([v["text"], heard, v.get("generated", "")[:10]])
    res[man] = {"clips": len(d), "ok": ok, "bad": bad, "heard": all_heard}
    json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{man}: {ok} of {len(d)} heard as written" + "".join(f"\n   ?? {t!r} heard {h!r} (made {g})" for t, h, g in bad), flush=True)
