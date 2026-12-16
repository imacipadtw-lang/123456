"""The classroom edition as the teachers get it: one file per classroom, named after the classroom and its gate.
Takes the files made by tools/build_classroom.py (they are copied unchanged — the SHA-1 of every copy is checked), gives
them the names below, writes a read-me with the classroom table and makes one ZIP of the lot.

Which gate is in which classroom (the teacher, 2026-12-16: gate N in the N年級教室; until then, 2026-12-02: 1 五年級, 2 六年級,
3 三年級, 4 四年級, 5 一年級, 6 二年級):
    gate 1 → 一年級教室    gate 2 → 二年級教室    gate 3 → 三年級教室
    gate 4 → 四年級教室    gate 5 → 五年級教室    gate 6 → 六年級教室
The same names are in js/content.js (each gate's `room`, shown under the gate number on the screens).

usage: python3 tools/pack_classroom.py <dir made by build_classroom.py> <out dir OUTSIDE the repo>
(the files must not spread: never commit the output)"""
import os, sys, shutil, zipfile, hashlib, datetime, subprocess, pathlib

ROOM = {1: "一年級教室", 2: "二年級教室", 3: "三年級教室", 4: "四年級教室", 5: "五年級教室", 6: "六年級教室"}
GATE = {1: ("gate1-classroom-rescue.html", "教室大救援"), 2: ("gate2-ollie-talk-show.html", "歐力脫口秀"), 3: ("gate3-ollie-says.html", "歐力說"),
        4: ("gate4-sound-monsters.html", "音節怪獸"), 5: ("gate5-classroom-beat.html", "教室節奏派對"), 6: ("gate6-storybook-day.html", "校園一天故事書")}
OTHER = {"final-gate.html": "終點登機門.html", "opening-show.html": "開場動畫.html"}
FOLDER = "英語闖關-無須連線版-各班教室"

src, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve()
repo = pathlib.Path(__file__).resolve().parent.parent
assert repo not in out.parents and out != repo, "the output must be outside the repository"
dst = out / FOLDER
shutil.rmtree(dst, ignore_errors=True); dst.mkdir(parents=True)
sha = lambda p: hashlib.sha1(p.read_bytes()).hexdigest()
names = {}
for g in sorted(GATE, key=lambda g: "一二三四五六".index(ROOM[g][0])):          # in the order of the grades
    f, zh = GATE[g]; names[g] = f"{ROOM[g]}-第{g}關-{zh}.html"
    shutil.copyfile(src / f, dst / names[g]); assert sha(src / f) == sha(dst / names[g])
for f, n in OTHER.items():
    shutil.copyfile(src / f, dst / n); assert sha(src / f) == sha(dst / n)
ver = subprocess.run(["git", "-C", str(repo), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
table = "\n".join(f"  {ROOM[g]}　→　第 {g} 關 {GATE[g][1]}　　檔案：{names[g]}" for g in names)
readme = f"""土城國小 運動會英語闖關 — 無須連線版（不用網路、不用安裝）

【哪一間教室放哪一個檔案】
{table}

  終點登機門.html、開場動畫.html：終點站和集合時用，不用放在各班教室。

【這是什麼】
每一個 .html 檔就是一關要用的全部東西，圖、動畫和聲音都在檔案裡。
存到教室電腦的桌面，點兩下就能玩；當天沒有網路也沒關係。

【怎麼放到教室電腦】
1. 把「您教室的那一個檔案」存到教室電腦的桌面（檔名最前面有寫年級）。
2. 在檔案上點兩下，會用瀏覽器開啟（建議 Chrome 或 Edge）。
3. 按鍵盤 F11 變成全螢幕（再按一次 F11 離開）。
4. 畫面如果只出現在電腦小螢幕、大螢幕沒有畫面：按 Windows 鍵＋P，選「同步顯示」。

【怎麼玩】
1. 開始畫面選年級（低年級／中年級／高年級），再按大大的 START。
   來闖關的孩子是幾年級就選幾年級，和教室是哪一班沒有關係。
2. 一組一關 30 秒（2026-12-16 起）：按 START 之後，右上角的 ⏱ 從 0:30 開始倒數，直接進遊戲，
   只玩這一關最精彩的畫面（這一關自己的題目和動畫，至少一題；時間夠就接著出下一題，再來是結尾動畫）。
   倒數到 0，不管做到哪裡都出刮刮卡（題目問到一半也一樣）；沒人刮，8 秒後自己刮開。
   提早玩完時，畫面中間會出現大大的倒數數字，到 0 再出刮刮卡（要馬上出：按 Enter、⏭ 或 🔊）。
   從按 START 到出現過關印章大約 40–45 秒（用自動程式模擬的，不是真的孩子），再加發貼紙和換組的時間。
   要提早收尾：點一下 ⏱ →「⏩ 現在收尾」。
   想改回一關 6 分鐘（題目出完還有句子拼拼看、禮物盒和複習小遊戲）：開始畫面右上角 ⚙ →「每關時間」選 6 分鐘，
   每一台電腦都要各改一次。
3. 歐力只問問題，孩子自己先說；說完老師按「✓ 說得好」。
   孩子不會說時，老師按「🔊 聽示範」，歐力才會念。出題和收尾的每個畫面，右下角都有「🔊 聽示範」和「⏭ 跳過」。
4. 「🦉 念題目」：歐力把題目再念一次（不會念答案）。直接點畫面上的英語句子，電視也會念那一句。
5. 這些按鈕都可以直接用手指點螢幕，也可以用滑鼠；鍵盤 Enter ＝ ✓，H ＝ 聽示範，R ＝ 念題目，N ＝ 跳過，Esc ＝ 重來。
6. 刮刮卡刮開、過關印章出來以後，先發貼紙，再按 DONE ✓ 回到開始畫面。
   蓋章畫面的 DONE 按一次就好：太早按（歐力還在說 Great!）時按鈕會先壓下去，等他說完（大約 2 秒）畫面就會自己換。

【觸控沒有反應時】
1. 用滑鼠點點看：滑鼠可以、手指不行，就是觸控的線或設定的問題，不是檔案壞掉。
2. 看大螢幕和電腦之間，除了影像線（HDMI），有沒有另外接一條 USB 觸控線。
3. 手指點的位置和反應的位置不一樣：Windows 的「控制台」→「平板電腦設定」→「設定」，照畫面指示點一下大螢幕。
4. 還是不行：請拍照或錄一小段影片傳給我。當天也可以改用滑鼠和鍵盤操作，活動照常進行。

【請不要外流】
這些檔案只放在教室電腦和老師的隨身碟就好。活動結束後可以從教室電腦刪除。

聲音是 ElevenLabs 的 AI 語音，不是真人錄音。圖案和程式是為這次活動自己做的。
字型 Fredoka（© 2016 The Fredoka Project Authors）依 SIL Open Font License 1.1 使用。
製作時間：{datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M')} UTC（版本 {ver}）
"""
(dst / "請先讀我.txt").write_bytes(("﻿" + readme).replace("\n", "\r\n").encode("utf-8"))
z = out / (FOLDER + ".zip")
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
    for n in sorted(os.listdir(dst)): f.write(dst / n, FOLDER + "/" + n)
print(f"{z.name}: {z.stat().st_size // 1024 // 1024} MB, {len(zipfile.ZipFile(z).namelist())} files")
for g in names: print(f"  {names[g]}   ({(dst / names[g]).stat().st_size / 1e6:.1f} MB)")
for n in OTHER.values(): print("  " + n)
