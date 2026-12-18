"""In a sentence, is the last sound of "close" voiced (z: the verb, close the door) or voiceless (s: the adjective, near)?

The two readings differ only in that sound, and a recogniser cannot tell them apart reliably.  Inside a sentence a z between
voiced sounds stays (partly) voiced — "raise your hand", "please be quiet" — while s / sh are voiceless hisses — "wash your
hands", "brush your teeth".  For every clip CMU PocketSphinx aligns the words; then Praat (parselmouth) measures, from the
middle of the word to the middle of the next word, the hiss (energy above 3.5 kHz) and how much of it is voiced.
The same measure on lines of the SAME voice whose sound is known shows how to read the numbers.

usage: PYTHONPATH=<dir with pocketsphinx>:<dir with parselmouth> python3 tools/verify_voicing.py english-quest/assets/audio
Result of 2026-12-08 (see credits.html): the voiceless references have a voiced share of 0–0.10, every "close" 0.16–1.0,
like the voiced references.  A LONE "Close." cannot be checked this way (at the end of a line a z loses its voicing):
its two clips were removed.  A programme, not an ear: it supports a reading, it does not prove it."""
import json, os, re, subprocess, sys, tempfile
import numpy as np
from pocketsphinx import Decoder, get_model_path
import parselmouth

AUD = sys.argv[1]; mp = get_model_path()
LISTS = {"ai-sentences": "Bella", "m-sentences": "Liam", "v-f2": "Jessica", "v-m2": "Chris", "v-f3": "Matilda", "v-m3": "Brian"}
# word to look at -> its last sound ("?" = the question); a reference word counts only in the lines named in ONLY
WORDS = {"close": "?", "raise": "z (known)", "please": "z (known)", "wash": "sh (known)", "brush": "sh (known)", "yes": "s (known)"}
ONLY = {"raise": ["Raise your hand!", "Raise your hand."], "please": ["Please be quiet!", "Please walk.", "Please listen carefully."],
        "wash": ["Wash your hands before lunch."], "brush": ["Brush your teeth."], "yes": ["Yes, I'm done.", "Yes, please."]}
words = lambda t: re.sub(r"[^a-z' ]", " ", t.lower()).split()
have = set(l.split()[0] for l in open(os.path.join(mp, "en-us", "cmudict-en-us.dict")) if l.strip())

def align(pcm, ws):
    gf = tempfile.NamedTemporaryFile("w", suffix=".gram", delete=False)
    gf.write("#JSGF V1.0;\ngrammar s;\npublic <s> = " + " ".join(ws) + ";\n"); gf.close()
    dec = Decoder(hmm=os.path.join(mp, "en-us", "en-us"), dict=os.path.join(mp, "en-us", "cmudict-en-us.dict"), jsgf=gf.name, loglevel="FATAL", samprate=16000)
    dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt(); os.unlink(gf.name)
    if not dec.hyp(): return []
    return [(s.word, s.start_frame / 100.0, (s.end_frame + 1) / 100.0) for s in dec.seg() if not s.word.startswith("<") and s.word != "(NULL)"]

def measure(path, t0, t1):
    wav = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-ar", "22050", "-ac", "1", wav], check=True)
    snd = parselmouth.Sound(wav); os.unlink(wav); step = 0.005
    pitch = snd.to_pitch(time_step=step, pitch_floor=70, pitch_ceiling=500)
    hi = parselmouth.praat.call(snd, "Filter (pass Hann band)", 3500, 11000, 100).to_intensity(time_step=step, minimum_pitch=100)
    lo = parselmouth.praat.call(snd, "Filter (pass Hann band)", 80, 2500, 100).to_intensity(time_step=step, minimum_pitch=100)
    al = snd.to_intensity(time_step=step, minimum_pitch=100)
    val = lambda obj, t: (lambda x: 0.0 if (x is None or x != x) else float(x))(obj.get_value(t))  # NaN / None -> 0
    full = np.arange(0.02, snd.duration - 0.02, step); peak = max(val(al, t) for t in full); hpeak = max(val(hi, t) for t in full)
    best = run = total = voiced_n = 0
    for t in np.arange(max(0.02, t0), min(snd.duration - 0.02, t1), step):
        H = val(hi, t); L = val(lo, t); A = val(al, t)
        f0 = pitch.get_value_at_time(t); voiced = bool(f0 == f0 and f0 and f0 > 0)
        hiss = A > peak - 30 and H > hpeak - 20 and H > L - 6
        if hiss: total += 1; voiced_n += voiced
        if hiss and not voiced: run += 1; best = max(best, run)
        else: run = 0
    return {"voiceless_hiss_ms": int(round(best * step * 1000)), "hiss_ms": int(round(total * step * 1000)), "voiced_share_of_hiss": round(voiced_n / total, 2) if total else None}

rows = []
for man, voice in LISTS.items():
    p = os.path.join(AUD, man + ".json")
    if not os.path.exists(p): continue
    for k, v in json.load(open(p, encoding="utf-8")).items():
        ws = words(v["text"])
        for w, known in WORDS.items():
            if w not in ws or (w in ONLY and v["text"] not in ONLY[w]) or any(x not in have for x in ws): continue
            i = ws.index(w)
            if i == len(ws) - 1: continue  # the last word of a line: a final z loses its voicing anyway
            f = os.path.join(AUD, v["file"])
            pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-af", "apad=pad_dur=0.3", "-ar", "16000", "-ac", "1", "-f", "s16le", "-"], capture_output=True).stdout
            seg = align(pcm, ws)
            if len(seg) != len(ws): print(voice, v["text"], "— the words could not be aligned"); continue
            (_, a0, a1), (_, b0, b1) = seg[i], seg[i + 1]
            m = measure(f, a0 + 0.5 * (a1 - a0), b0 + 0.5 * (b1 - b0))
            rows.append({"voice": voice, "text": v["text"], "file": v["file"], "word": w, "last_sound": known, **m})
rows.sort(key=lambda r: (r["voice"], r["last_sound"] != "?", r["last_sound"], r["text"]))
for r in rows:
    print("%-8s %-34s %-7s %-10s longest voiceless hiss %3d ms   hiss %3d ms   voiced share %s" % (r["voice"], r["text"], r["word"], r["last_sound"], r["voiceless_hiss_ms"], r["hiss_ms"], r["voiced_share_of_hiss"]))
if os.environ.get("OUT"): json.dump(rows, open(os.environ["OUT"], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
q = [r["voiced_share_of_hiss"] or 0 for r in rows if r["last_sound"] == "?"]
vl = [r["voiced_share_of_hiss"] or 0 for r in rows if r["last_sound"].startswith(("s", "sh"))]
vd = [r["voiced_share_of_hiss"] or 0 for r in rows if r["last_sound"].startswith("z")]
print("voiced share of the hiss — close: %s … %s (%d clips) | known voiceless: %s … %s (%d) | known z: %s … %s (%d)" % (
    min(q) if q else "-", max(q) if q else "-", len(q), min(vl) if vl else "-", max(vl) if vl else "-", len(vl), min(vd) if vd else "-", max(vd) if vd else "-", len(vd)))
ok = bool(q) and bool(vl) and min(q) > max(vl)
print("OK  every close is more voiced than every voiceless reference" if ok else "LOOK  a close is not clearly apart from the voiceless references")
sys.exit(0 if ok else 1)
