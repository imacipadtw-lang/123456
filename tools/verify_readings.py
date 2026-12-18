"""Words with TWO readings: which one does each clip have?

A recogniser that writes text cannot tell — "minute" (60 seconds) and "minute" (tiny) are spelled the same, and so are
"read" (reed / red) and "bow" (rhymes with now / with no).  So CMU PocketSphinx is asked to choose between two versions of
the WHOLE line that differ only in that word's phones, and the acoustic score of each version is printed.

usage: PYTHONPATH=<dir with pocketsphinx> python3 tools/verify_readings.py english-quest/assets/audio
exit 1 when a clip is heard with the reading the game does NOT want.

The table READINGS lists the words of today's lines (2026-12-08).  A NEW line with such a word (live, lead, wind, tear,
record, present, use, excuse, …) needs its row here first.  "close" is NOT in the table: its two readings differ only in
the last sound (z / s), which this recogniser cannot tell apart reliably (it was calibrated on eyes, raise, please, nurse,
yes — see credits.html); tools/verify_voicing.py measures that one.
This is a programme, not an ear: it supports a reading, it does not prove it."""
import json, os, re, subprocess, sys, tempfile
from pocketsphinx import Decoder, get_model_path

AUD = sys.argv[1]; mp = get_model_path()
# word -> (the reading the game needs, the other reading), in the CMU dictionary's phone names
READINGS = {"bow": ("B AW", "B OW"),            # Bow! = bend forward (rhymes with now), not a ribbon bow
            "minute": ("M IH N AH T", "M AY N UW T"),  # One minute left! = sixty seconds, not "tiny"
            "read": ("R IY D", "R EH D")}        # Let's read together. = reed, not the past form
LISTS = {"el-words": "Bella", "ai-sentences": "Bella", "m-words": "Liam", "m-sentences": "Liam", "v-f2": "Jessica", "v-m2": "Chris",
         "v-f3": "Matilda", "v-m3": "Brian", "toy-words": "Bella / Liam"}
words = lambda t: re.sub(r"[^a-z' ]", " ", t.lower()).split()
base = open(os.path.join(mp, "en-us", "cmudict-en-us.dict")).read()
have = set(l.split()[0] for l in base.splitlines() if l.strip())
df = tempfile.NamedTemporaryFile("w", suffix=".dict", delete=False)
df.write(base.rstrip("\n") + "\n" + "".join("%sright %s\n%swrong %s\n" % (w, a, w, b) for w, (a, b) in READINGS.items())); df.close()

def decode(pcm, alts):
    gf = tempfile.NamedTemporaryFile("w", suffix=".gram", delete=False)
    gf.write("#JSGF V1.0;\ngrammar s;\npublic <s> = " + " | ".join("( " + a + " )" for a in alts) + ";\n"); gf.close()
    dec = Decoder(hmm=os.path.join(mp, "en-us", "en-us"), dict=df.name, jsgf=gf.name, loglevel="FATAL", samprate=16000)
    dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
    h = dec.hyp(); os.unlink(gf.name)
    return (h.hypstr, h.best_score) if h else ("-", None)

out = []; wrong = 0
for man, voice in LISTS.items():
    p = os.path.join(AUD, man + ".json")
    if not os.path.exists(p): continue
    for k, v in json.load(open(p, encoding="utf-8")).items():
        ws = words(v["text"]); hit = [w for w in ws if w in READINGS]
        if not hit or any(x not in have for x in ws): continue
        w = hit[0]
        pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", os.path.join(AUD, v["file"]), "-af", "apad=pad_dur=0.3", "-ar", "16000", "-ac", "1", "-f", "s16le", "-"], capture_output=True).stdout
        right = " ".join(x + "right" if x == w else x for x in ws); other = " ".join(x + "wrong" if x == w else x for x in ws)
        choice = decode(pcm, [right, other])[0].split(); sr = decode(pcm, [right])[1]; so = decode(pcm, [other])[1]
        verdict = "needed reading" if (w + "right") in choice else "OTHER READING" if (w + "wrong") in choice else "no answer"
        wrong += verdict != "needed reading"
        out.append({"voice": v.get("voice", voice), "text": v["text"], "file": v["file"], "word": w, "needed": READINGS[w][0], "other": READINGS[w][1],
                    "verdict": verdict, "score_needed": sr, "score_other": so})
        print("%-8s %-28s %-7s -> %-15s [%s] %.4f   [%s] %.4f" % (voice, v["text"], w, verdict, READINGS[w][0], sr or 0, READINGS[w][1], so or 0), flush=True)
os.unlink(df.name)
if os.environ.get("OUT"): json.dump(out, open(os.environ["OUT"], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("%d clips with a two-reading word: %d heard with the reading the game needs" % (len(out), len(out) - wrong))
sys.exit(1 if wrong else 0)
