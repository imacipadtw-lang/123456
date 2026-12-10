#!/usr/bin/env python3
"""Review material for the lessons before the day (the teacher, 2026-12-01: a list for Blooket / Gimkit, and the MP3s):

  english-quest/downloads/review-sentences-en-zh.txt   English <TAB> Chinese — every line the six gates use, in the gates' order
  english-quest/downloads/review-sentences-mp3.zip     the same lines as MP3 files: the woman's voice (Bella) and the man's (Liam)

Both are built from english-quest/js/content.js, so the list is exactly what the game asks (2026-12-08: no sentence
twice).  Every line must have a clip of the WHOLE line in both full voices, and a Chinese line in the ZH table below;
the tool stops when one is missing — so run it again whenever a gate's sentences change.

usage: python3 tools/review_pack.py            writes the two files
       python3 tools/review_pack.py --check    writes nothing; exit 1 when the files are not what the content gives now
"""
import hashlib, io, json, os, re, subprocess, sys, zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "english-quest")
AUD = os.path.join(ROOT, "assets", "audio")
OUT_TXT = os.path.join(ROOT, "downloads", "review-sentences-en-zh.txt")
OUT_ZIP = os.path.join(ROOT, "downloads", "review-sentences-mp3.zip")

# English line -> Chinese (Traditional). A line of the game that is not here stops the tool.
ZH = {
    "Hi, everyone!": "大家好！", "Welcome!": "歡迎！",
    # gate 1
    "What do you say?": "這時候要說什麼？", "Sorry, I am late.": "對不起，我遲到了。", "May I come in?": "我可以進來嗎？",
    "May I go to the restroom?": "我可以去上廁所嗎？", "May I get a drink of water?": "我可以去喝水嗎？",
    "I forgot my lunchbox.": "我忘了帶便當。", "I'm hurt.": "我受傷了。", "I have an idea.": "我有一個想法。",
    "May I help you?": "我可以幫你嗎？", "Thank you for listening.": "謝謝聆聽。", "Is it my turn?": "輪到我了嗎？",
    "I don't understand.": "我聽不懂。", "Could you say that again?": "可以請你再說一次嗎？", "No, not yet.": "還沒有。",
    # gate 2
    "Good morning, everyone.": "大家早安。", "Good morning!": "早安！", "How are you today?": "你今天好嗎？",
    "I'm good, thanks!": "我很好，謝謝！", "Are we ready?": "我們準備好了嗎？", "Yes!": "是的！", "Are you okay?": "你還好嗎？",
    "I'm okay.": "我還好。", "Thank you for your help.": "謝謝你的幫忙。", "You're welcome.": "不客氣。",
    "Goodbye, everyone.": "大家再見。", "Goodbye!": "再見！", "How are you guys doing?": "大家今天過得好嗎？", "Great!": "很棒！",
    "Can you close the door, please?": "可以請你把門關上嗎？", "Sure.": "當然可以。", "Are you finished?": "你做完了嗎？",
    "Yes, I'm done.": "是的，我做完了。", "Wanna play basketball?": "要不要打籃球？", "Yeah, that sounds fun!": "好啊，聽起來很好玩！",
    "Come in, please.": "請進。", "Yes, please.": "好的，麻煩你。", "No problem.": "沒問題。", "Hey, what's up?": "嘿，最近怎麼樣？",
    # gate 3
    "Tell Ollie!": "跟歐力說！", "Stand up!": "起立！", "Attention!": "立正！", "Bow!": "敬禮！", "Sit down!": "坐下！",
    "Clap your hands!": "拍拍手！", "Raise your hand!": "舉手！", "Put your hands down!": "把手放下！",
    "Open your books!": "把書本打開！", "Close your books!": "把書本闔上！", "Look at the picture!": "看這張圖！",
    "Please listen carefully.": "請仔細聽。", "Please walk.": "請用走的。", "It's quiet time.": "現在是午休的安靜時間。",
    "Ollie is sleeping!": "歐力睡著了！", "Wake him up!": "把他叫醒！", "Wake up, everyone!": "大家起床囉！",
    "Everyone, please have a seat.": "大家請坐。", "Please come to the front.": "請到前面來。",
    "Please go back to your seat.": "請回到座位。", "Please repeat after me.": "請跟我念一遍。",
    # gate 4
    "What is it?": "這是什麼？", "What are they?": "這些是什麼？", "It's a window.": "這是窗戶。", "It's a table.": "這是桌子。",
    "It's a light.": "這是電燈。", "It's a door.": "這是門。", "It's a book.": "這是書。", "It's a fan.": "這是電扇。",
    "It's a mask.": "這是口罩。", "It's a nurse.": "這是護理師。", "They're hands.": "這些是手。", "They're teeth.": "這些是牙齒。",
    "It's water.": "這是水。", "It's a lunchbox.": "這是便當盒。", "It's a drink.": "這是飲料。", "It's a brush.": "這是牙刷。",
    "Take out your textbooks.": "把課本拿出來。", "Hand in your homework.": "交作業。",
    "Please turn to the next page.": "請翻到下一頁。", "Don't forget to write your name.": "別忘了寫名字。",
    # gate 5
    "Your turn!": "換你了！", "Let's go!": "出發囉！", "Let's take a rest!": "我們休息一下！", "Great work!": "做得真好！",
    "That's all for today!": "今天就到這裡！", "One minute left!": "剩下一分鐘！", "Please be quiet!": "請安靜！",
    "Check your answers!": "檢查答案！", "Fantastic!": "太精彩了！", "Please speak English.": "請說英語。",
    "Let's read together.": "我們一起念。", "I have a question.": "我有問題。", "I don't know the answer.": "我不知道答案。",
    # gate 6
    "What do we do?": "我們要做什麼？", "Time to wake up!": "該起床了！", "Hurry up!": "快一點！",
    "Wash your hands before lunch.": "午餐前先洗手。", "Clean up your table.": "把桌子收拾乾淨。", "Brush your teeth.": "去刷牙。",
    "Close your eyes and rest.": "閉上眼睛休息。", "Take a break.": "休息一下。", "What's the matter?": "怎麼了？",
    "Class is over.": "下課了。", "See you next time.": "下次見。", "Have a nice day!": "祝你有美好的一天！",
    "Remember to do your homework.": "記得寫回家作業。", "Are you feeling alright?": "你身體還舒服嗎？",
    "You look a little sick.": "你看起來有點不舒服。", "Don't forget your mask.": "別忘了戴口罩。",
    # every gate
    "What's in the box?": "盒子裡是什麼？", "Open a box!": "打開一個盒子！", "Say it!": "說說看！",
    "Good job!": "做得好！", "Well done!": "做得很好！", "Awesome!": "太棒了！", "Excellent!": "非常好！",
    "That's right!": "答對了！", "You got it!": "你答對了！", "Give him a big hand!": "請大家給他一個掌聲！",
    "Find the small letter!": "找出小寫字母！", "Find the big letter!": "找出大寫字母！",
    # the Final Gate
    "Who are we?": "我們是誰？", "We are friends!": "我們是好朋友！",
}

# the content, read the way the pages read it
JS = r"""
global.window = global; eval(require("fs").readFileSync(process.argv[1], "utf8"));
const C = TC_CONTENT, out = [];
const add = (t) => { if (t && out.indexOf(t) < 0) out.push(t); };
add(C.opener.say); add("Welcome!");
for (const g of Object.keys(C.gates)) { const G = C.gates[g];
  add(G.teacher);
  if (G.key === "tpr") add("Tell Ollie!");
  if (G.key === "chant") add("Your turn!");
  (G.scenes || []).forEach((x) => add(x.say));
  (G.qa || []).forEach((x) => { add(x.t); add(x.say); }); if (G.finale) { add(G.finale.t); add(G.finale.say); }
  (G.actions || []).forEach((x) => add(x.say));
  if (G.quiet) { add(G.quiet.say); add("Ollie is sleeping!"); add("Wake him up!"); add(G.wake.say); }
  if (G.key === "monster") {  // only the pictures that are asked: one per monster (ask) and the letters with one word (bonus)
    const n = {}; G.words.forEach((w) => (n[w.L] = (n[w.L] || 0) + 1));
    const asked = G.words.filter((w) => w.ask || n[w.L] === 1), pl = (w) => /^(teeth|hands)$/.test(w.w);
    asked.filter((w) => !pl(w)).forEach((w) => add("It's " + (/^(water)$/.test(w.w) ? "" : /^[aeiou]/.test(w.w) ? "an " : "a ") + w.w + "."));
    if (asked.some(pl)) { add("What are they?"); asked.filter(pl).forEach((w) => add("They're " + w.w + ".")); }
  }
  (G.lines || []).forEach((x) => add(x.say));
  (G.pages || []).forEach((x) => { add(x.t); add(x.say); }); if (G.ending) add(G.ending.say);
  (C.sentences[g] || []).forEach((x) => add(x.s));
  ((C.boxes || {})[g] || []).forEach((x) => add(x.text));
}
["What's in the box?", "Open a box!", "Say it!"].forEach(add); C.praise.forEach(add); add(C.clap.say);
add("Find the small letter!"); add("Find the big letter!");
add("Who are we?"); add(C.finalLine.say);  // the Final Gate (js/control.js): "Who are we? We are…" -> "We are friends!"
console.log(JSON.stringify(out));
"""

norm = lambda t: re.sub(r"\s+", " ", re.sub(r"[^a-z0-9' -]", "", t.lower().replace("‘", "'").replace("’", "'"))).strip()


def build():
    lines = json.loads(subprocess.run(["node", "-e", JS, os.path.join(ROOT, "js", "content.js")], capture_output=True, text=True, check=True).stdout)
    no_zh = [t for t in lines if t not in ZH]
    if no_zh:
        sys.exit("no Chinese line in tools/review_pack.py for: " + " | ".join(no_zh))
    voices = {}
    for v, files in (("女聲 Bella", ["ai-sentences.json", "el-words.json"]), ("男聲 Liam", ["m-sentences.json", "m-words.json"])):
        clips = {}
        for f in files:
            for k, e in json.load(io.open(os.path.join(AUD, f), encoding="utf-8")).items():
                clips.setdefault(k, e)
        voices[v] = clips
    missing = [(v, t) for v in voices for t in lines if norm(t) not in voices[v]]
    if missing:
        sys.exit("no whole-line clip for: " + " | ".join("%s: %s" % m for m in missing))
    txt = "".join("%s\t%s\n" % (t, ZH[t]) for t in lines)
    note = "\n".join([
        "英文句子音檔（共 %d 句，女聲、男聲各一套）" % len(lines), "",
        "檔名開頭的號碼 = 「英中句子.txt」的第幾行。",
        "內容就是運動會英語闖關遊戲六關會用到的句子，依關卡順序排列（2026-12-08 版：小朋友要說的每一句，在六關裡只出現一次）。", "",
        "聲音來源：ElevenLabs 文字轉語音（AI 語音，不是真人錄音），模型 eleven_multilingual_v2。",
        "女聲：Bella - Professional, Bright, Warm（美式）；男聲：Liam - Energetic, Social Media Creator（美式）。",
        "用學校自己的 ElevenLabs 付費帳號產生，就是遊戲裡的同一批音檔；每一句都是整句一次唸完，沒有用單字拼接。", ""])
    files = [("英文句子音檔/英中句子.txt", txt.encode("utf-8")), ("英文句子音檔/說明.txt", note.encode("utf-8"))]
    for v, clips in voices.items():
        for i, t in enumerate(lines, 1):
            name = re.sub(r"[?!]", "", t).rstrip(".").strip()
            files.append(("英文句子音檔/%s/%03d %s.mp3" % (v, i, name), open(os.path.join(AUD, clips[norm(t)]["file"]), "rb").read()))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in files:  # fixed dates: the same content always gives the same ZIP
            zi = zipfile.ZipInfo(name, date_time=(2026, 12, 8, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
            z.writestr(zi, data)
    return lines, txt.encode("utf-8"), buf.getvalue()


if __name__ == "__main__":
    lines, txt, zp = build()
    sha = lambda b: hashlib.sha1(b).hexdigest()[:10]
    if "--check" in sys.argv:
        cur = [open(p, "rb").read() if os.path.exists(p) else b"" for p in (OUT_TXT, OUT_ZIP)]
        stale = [os.path.basename(p) for p, a, b in ((OUT_TXT, cur[0], txt), (OUT_ZIP, cur[1], zp)) if a != b]
        if stale:
            sys.exit("STALE (run python3 tools/review_pack.py): " + ", ".join(stale))
        print("OK  the review list and the MP3 pack match the content: %d lines, two voices" % len(lines))
    else:
        open(OUT_TXT, "wb").write(txt); open(OUT_ZIP, "wb").write(zp)
        print("%d lines -> %s (%s) and %s (%d files, %.1f MB, %s)" % (len(lines), os.path.relpath(OUT_TXT), sha(txt), os.path.relpath(OUT_ZIP), 2 + 2 * len(lines), len(zp) / 1e6, sha(zp)))
