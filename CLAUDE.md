# Project rules (土城國小 English Day)

- The app lives in `english-quest/` (static HTML/JS, no build step).
- **Held upright, a phone or tablet is asked to turn sideways** (the teacher, 2027-01-02: 「附件網頁打開後的網頁全部要符合手機跟
  電腦屏幕規格」 — the reviewers of her doctoral application open the gates from her portfolio page on their phones).
  `station.html`, `opening.html` and `control.html` are landscape stages sized by the screen (`html{font-size:min(1.62vh,.92vw)}`)
  and were unreadable upright; each now ends with `#turnMe`, shown only for `(orientation:portrait) and (max-width:1100px)`.
  Sideways they play as before (844×390 and 1180×820 looked at). The home page keeps its own upright layout (home-fit.js).
  Not changed: `guide.html`, `credits.html` (about 55 px wider than an upright phone) and the A4 card pages.
- **"© IHC 製作" at the bottom centre of every page** (the teacher, 2027-01-02: 「在我每一個網頁都順便加上 IHC 製作小字在最下面
  中間用版權符號C圈圈」). `english-quest/ihc-mark.js` draws it (fixed, cannot be tapped, takes no room, not printed, only at
  the end of a page that scrolls, not inside an iframe; light letters on a dark background). Every page of `english-quest/`
  and `tools/phd-research/index.html` has `<script src="ihc-mark.js"></script>` just before `</body>` — keep exactly this
  form (tools/build_classroom.py then puts it inside the classroom edition); the file is in `js/offline.js` FILES. A new
  page needs the same line. When recording or taking screenshots for teaching material, add `?nomark` to the address.
  Not added: `downloads/online-shortcut.html` (a file people save), the root `index.html` (it only forwards), `deploy/`
  (the claude.ai backup copies). The same file is `ihc-mark.js` in imacipadtw-lang/teachers — change both together.
  Checked 2027-01-02: offline_version `--check` OK, check_html OK, pages.js all ok, home-fit.js all ok; offline.js: 30 PASS,
  then the run was stopped by a time limit in its last step (not a failure of the game).
- BACK ONLINE since 2027-01-02 (the teacher: 「請你把那個運動會的那個恢復，運動會的那一個主頁恢復到 GitHub，這樣他們可以連接上去」 — the
  reviewers of her doctoral application open it from her portfolio page, https://imacipadtw-lang.github.io/teachers/portfolio/ ):
  `.github/workflows/pages.yml` publishes `english-quest/`, the root `index.html` that leads to it, and the research assistant
  `tools/phd-research/index.html` (the teacher said yes to that page on 2027-01-01), and since 2027-01-03 the trip page
  `kansai-2027/index.html` + `trip.js` (the teacher: 「你要把行程放在GitHub 上面，這樣子我老公才能看到」; its original is the claude.ai
  artifact https://claude.ai/artifact/KRUsmqjfFBYLdxk2PZW78R — change both together). Also since 2027-01-03 the Chinese-Japanese face-to-face
  translator `kansai-2027/talk/` (the teacher: 「你可以把這個翻譯軟體直接做成一個 GitHub 嗎？」; its link is at the bottom left and in the
  翻譯 tab of the trip page, on GitHub and on claude.ai; notes in `kansai-2027/README.md`; raise `V` in its `sw.js` after any change). NOTHING ELSE is published: `picture-books/`,
  `備份/`, `tools/` stay offline until the teacher asks. History: the whole site was taken down on 2026-12-21
  (the teacher: 「請下架 … 並更改為不公開 私人」; only a 「此網站已下架」 notice was online until 2027-01-02). Making the repository
  private and unpublishing Pages are repository settings the session cannot change (HTTP 403 "Repository settings writes are not
  permitted"): the teacher does them on GitHub.
- **Every screen has two addresses** — main on GitHub Pages and a backup on claude.ai — kept in `english-quest/js/links.js`
  and shown on `links.html`, the guide and the gate host cards. After every change: commit, push this branch
  (GitHub Pages updates automatically via `.github/workflows/pages.yml`), **and** republish the claude.ai backup
  (see `deploy/publish-claude.md`; one version of the backup holds at most 512 files) to the same URL.
- English pronunciation: every line the games speak is a clip made with the school's ElevenLabs account, model
  `eleven_multilingual_v2`. SIX voices (the teacher, 2026-12-04: 「要不同人的聲音，不要都同一個人」), three women and three men, one pair
  for every two gates — gates 1–2 "Bella - Professional, Bright, Warm" + "Liam - Energetic, Social Media Creator" (the two FULL sets:
  `el-words.json`, `ai-sentences.json`; `m-words.json`, `m-sentences.json`, files under `assets/audio/m/`, page list `voice-m.js`),
  gates 3–4 "Jessica - Playful, Bright, Warm" + "Chris - Charming, Down-to-Earth", gates 5–6 "Matilda - Knowledgable, Professional" +
  "Brian - Deep, Resonant and Comforting" (`v-f2.json`, `v-m2.json`, `v-f3.json`, `v-m3.json`, files under `assets/audio/v/<voice>/`;
  each holds every clip its two gates can speak; the pages load ONE list, `voice-x.js`, with the loudness gains — both lists are made
  by `python3 tools/pack_voice.py`). `TC.voiceOf(role, gate)` in `js/core.js` decides: in the odd gate of a pair Ollie's lines are the
  woman's voice and the 🔊 model answer the man's; in the even gate the other way round; praise takes either voice of the pair; a line
  a voice has no clip for is spoken by Bella or Liam. A line must NEVER fall back to the browser's robotic computer voice.
  These are AI voices: `credits.html`, the guide and the README must say so and never call them human recordings ("AI 語音" — NO software names on any page, setting, document or download a person sees: no ElevenLabs, model name, recogniser names, Wikimedia, WebGL, GitHub / Claude labels — the teacher, 2026-12-18: 「這些使用的軟體名稱的字眼要刪除 不要呈現」; the voices' first names Bella … Brian, the font's licence notice and the addresses themselves stay; code comments, tools and the audio lists keep the names); the game and show
  screens carry no voice label (the teacher does not want one on the big screen). The Wikimedia human recordings were REMOVED on
  2026-12-04 (the teacher: everything comes from the school's own ElevenLabs account) — do not bring them back.
  A new spoken line needs a clip in every voice that can speak it: `node tools/need_audio.js` must report 0 missing and
  `node tools/need_audio.js --voices` must show every voice complete (`node tools/prune_audio.js` lists clips no screen uses);
  `tools/verify_sentences.py` (with `MANIFEST=<manifest>.json`) must be run on new clips; report honestly which clips the recogniser
  could not confirm. The second recogniser is `tools/verify_whisper.py` (faster-whisper, small.en; package and model live outside
  the repo). A recogniser writes the same text for both readings of a TWO-READING word, so a line with one (bow, minute, read —
  and later live, lead, wind, tear, record, present, use …) needs its row in `READINGS` of `tools/verify_readings.py`; the z / s of
  "close" (the verb / "near") is measured by `tools/verify_voicing.py`. The day's raw results are kept in
  `tools/el-checks-<date>.json` (2026-12-08: 702 clips, none unconfirmed by both recognisers). The lone word "Close." could not be
  confirmed as the verb; no gate said it (only the practice book's 低年級 listening check of gate 3 could — it now says the whole
  command): its two clips were removed on 2026-12-08 and `close` left the ACT table of
  `js/puzzles.js` — do not make it a 低年級 word again without a clip that is confirmed. A line is ONE clip of the WHOLE line (2026-12-08): a comma line such as "Yes, I'm done." or "Can you close the
  door, please?" has its own clip — never two pieces with a gap (`TC.voicePieces` in `js/core.js` looks for the whole line first) —
  and the answer word needs no clip of its own (Ollie never says it alone). The account (2026-12-08, read with the ElevenLabs
  connector's `account_get_usage`): Creator plan, 121,002 credits a month, 15,367 used (3,408 before the 225 clips of that day), next refill 2027-01-07; the clips up to
  2026-12-04 were made on the Starter plan. `tools/add_el_batch.py` writes the plan into each clip's licence line (`EL_PLAN`, default
  "Creator"); `tools/el-batches-*.json` keep what was generated and how each clip was chosen. `node tools/prune_audio.js --apply`
  removes the clips no screen says any more from all eight lists (run `python3 tools/pack_voice.py` after it).
- The venue has no microphone and children do not carry the passport booklet: the microphone stays off by default, nothing may
  depend on listening or loudness, and no step may need the booklet. The level (低／中／高年級) is chosen on the home page.
- Content (the teacher's decision, November 2026): in every gate every sentence comes from the school booklet 《校園生活英語》 units (1)–(9)
  (the teacher's photographs); only the shortest, easiest lines, each with its "(unit)-line" in `js/content.js`. The children must
  never get stuck in front of guests, but the CHILD always says the line first (the teacher, 2026-11-21): Ollie asks the question
  and never reads the answer by himself — he models it only when the teacher presses 🔊 聽示範 (or H). No automatic model, no timer.
  When he models, he reads only the whole sentence, never the answer word on its own first (the teacher, 2026-11-21): `TC.model` in
  `js/core.js` plays just the sentence (its clip, or its pieces in order) — the standalone answer-word clip was removed.
- THREE QUESTIONS per visit (the principal, through the teacher, 2026-12-18: 「把時間限制去除，但是每個人要闖三題，然後三題要從十幾題
  隨機挑出來，因為題庫題目太少，後面的學生都知道答案了」「每三題一張刮刮卡…4-6題題目要不一樣 7-9題也不一樣」): every computer is moved
  ONCE to `cfg.rounds = 3`, no clock (`TC.cfg.q3` in `js/core.js`); the clock shows 「⭐ 每人 3 題」. One START = one child's three
  cards dealt from the gate's DECK (`TC.deal` / `TC.dealt` in `js/core.js`, kept in localStorage `tc_deck_<gate>`): the gate's own
  questions + its gift-box sentences + its word puzzle, shuffled, dealt three by three, a new deck only when it is used up (the
  last two visits' cards at its end, oldest first); a card a level cannot have (低年級: a box without `low`, the puzzle) waits for
  the next visit; every visit has at least one of the gate's own questions (gate 4: a monster). Each game takes `api.deal` when
  set (gate 2's finale is a card; gate 6 reads its dealt pages in story order); `js/station.js` then plays the dealt puzzle and
  boxes (each box forced to its sentence; the puzzle row's `alt` lists other right orders — gate 4: "Take your textbooks out.",
  the teacher 2026-12-18; the end mark then stands after the finished tiles, 🔊 reads the booklet order: `modelSay`) and goes to the scratch card — no opening line, no review game; `TC.pace.oneMore()` is
  false (no finale question; gate 3's alarm wakes Ollie). NO step has a time limit in 每人 3 題 (`TC.deckOn()`; the teacher, 2026-12-18: 「每一題都不要有固定時間…只要按下做得好才換下一題」「其他關卡也都要改，不要有秒數時間的限制」): gate 3 低年級's action, Freeze! and eyes-closed steps wait for 做得好 ✓ (`hold` in `js/games/g3-tpr.js`, `.tpr-done`; no countdown on the ring), the say-it-after-Ollie pause of gates 1, 2, 4 after ⏭ waits for 做得好 ✓ (`TC.holdDone`, `.hold-done` in `css/core.css`; both buttons just above #tdock), `TC.actionBuddy` stays until 做好了 ✓, and the scratch card never scratches itself (`card.auto = 0`) — and ONLY A FINGER opens it (`card.finger`, the teacher 2026-12-18: 「要等小孩用手指頭在大屏幕上刮開」; the mouse works too): Enter, ⏭ and 🔊 only wiggle it (`.sc-win.nudge`) until it is open, then go on; `deck.js` checks it stays shut through Enter and ⏭. Enter and ⏭ end each of the other waits; with a clock (⚙) the old seconds stay, so the older suites (`?t=`) see the old timing. Cards per gate (中／高年級): 13, 11, 15, 12, 9, 9 — three visits in a
  row never share a card; 低年級 gates 5 and 6 have seven, so only two visits in a row differ (say so). `?t=<n>` in an address
  (all the older suites) keeps the clock / fixed numbers on that page. `node tools/tests/deck.js <base> [classroom dir]` must end
  with "OK  three questions per visit, a scratch card after each three, and the next visits get other questions".
- (until 2026-12-17) One visit = 30 SECONDS (the teacher, 2026-12-16: 「改成每關30秒 優化一下」「您秒數都要設定成30秒倒數的版面」「無論如何30秒就出現刮刮卡」
  「把最精華有趣互動動畫精彩的畫面留下來 每關30秒」; until then 6 minutes, below): `TC.cfg.gateTime` defaults to 30, and every computer
  is moved to 30 s ONCE (`TC.cfg.t30` in `js/core.js`; quick mode is switched off with it — what the teacher sets in ⚙ afterwards
  stays). ⚙ 每關時間: 30 秒（建議）· 1 分鐘 · 6 分鐘 · 5:00–10:00 · 不計時. A clock of `TC.PACE.SHORT` (60) seconds or less is a SHORT
  visit (`TC.pace.short`): only the heart of the gate — the boarding pass (shorter), NO opening line, the gate's own questions with
  their animations (at least TWO — `TC.PACE.SMIN`, the teacher, 2026-12-17: 「至少兩題」 — gate 4 then asks a monster and a bonus
  picture by turns, gate 5 低年級 lets the child answer before Ollie's chant; one more only while `SGO` × what one question of this group took still fits, the last `STAIL`
  seconds of the gate's finale may be cut; gate 2's finale question, gate 3's wake-up call and gate 6's last page only while
  `TC.pace.oneMore()`; gate 3 has no title card), the gate's finale while there is time — and NO word puzzle, gift box or review
  game. At 0:00 the scratch card comes WHATEVER is on the screen: `js/station.js` looks at the clock every 0.1 s and CUTS the
  visit (`doCut` → `TC.cutAll()`: the question, Ollie's voice, the action screen and everything over the scene go; `TC.cutOff`
  makes the engine inert for the gate's own code — `TC.ask`, `speak`, `model`, `waitAction`, `clapBanner`, the puzzle, the box,
  the action buddy and `extraRound` end at once, `TC.setDemo` takes nothing unless forced — and the gate's code sees
  `api.aborted` in its own view of api (`gapi`) and ends as for Esc; the flow waits at most 0.4 s for it). ⏩ 現在收尾 (the only
  button of the clock menu in a short visit) cuts the same way. A gate that is done before 0:00 shows `.final-count` (a big
  number that hops every second with a tick, confetti in the last three; nothing on it catches a tap); Enter, ⏭ and 🔊 bring
  the card at once — not in its first 1.2 s (a second press of the last ✓ must not skip it). The clock: mint → amber at 0:10 →
  red and pulsing (`#clock.final`) at 0:05 → ⏱ 0:00 (never "+m:ss"), painted every 0.25 s. The card scratches itself after
  `SCARD` 8 s and shows its points `SSTAY` 5 s; the stamp's "⏱ 這一關用了" is the gate's own time (≤ 0:30). After the card only
  "… points!" and "Great!" speak (`opt.ending`). `node tools/tests/pace.js <base>` part E must pass (every gate × level: a group
  that answers, one that answers NOTHING, and for 中年級 ⏩ at 12 s and 🔊 on the countdown: the card at 29.7–30.7 s of the clock
  or within 1 s of the press, a question (gate 3 低年級: a command Ollie led; gate 4 and a silent group: the monster), no puzzle,
  box or review game, nothing of the gate on the screen or heard over the card and the stamp, the clock at 0:00).
  Simulated (2026-12-16, a robot, not children: `GATES=1,2,3,4,5,6 LEVELS=1,2,3 QD=<5000|14000|30000> TD=3000 T=30 OK=0 JOBS=3
  node tools/tests/timing.js <base>` — `OK=0`: nobody taps the card or the stamp, it scratches and closes by itself; 54 visits;
  run again on 2026-12-17 with SMIN 2): the card 30.2–31.1 s after the robot's START tap (its own lag included), the stamp
  40.8–45.1 s; a fast group (5 s per question) TWO questions in every gate and level (gate 3 低年級: three actions Ollie led;
  gate 4: a monster and a bonus picture), an ordinary (14 s) one two in gates 1–3 and 6 (高年級 and gates 4–5 mostly one: the
  first question and its animation take the 30 s), a slow (30 s) one ONE; the big countdown once (0.3 s). In the guide's table (section 4) say "simulated" — real children were not timed.
  A robot that answers AT ONCE gets more (e2e, 2026-12-16): gate 2 five questions + the finale, gate 3 中年級 four commands + the
  wake-up call, gate 4 two monsters, gate 6 three pages — so the documents say "time permitting, the next question", never "one
  more"; gate 4's bonus pictures (after three monsters) never come in 30 s. 低年級 gate 3: Ollie leads, ✓ ends each action
  screen (6 s without it) — nobody pressing: two commands + the nap; ✓ at once: six + the nap + the clapping. The suites that
  play without the clock can play 30-second visits too: `T=30 node tools/tests/e2e.js`, `T=30 XR=0 node tools/tests/touch.js`
  and `T=30 XR=0 node tools/tests/demo-button.js` (with T ≤ 60 it asks for no gift box, word tiles or review game — a short
  visit has none — and for no letter in 低年級 gate 3).
- The 6-MINUTE visit (⚙ 6 分鐘; the default from 2026-12-08 to 2026-12-15 — the teacher, 2026-12-08: 「抓定時間6分鐘一個關卡」; the day
  before it was 6 min 30 s: 「每一關要6.5分鐘 6關要40分鐘 請重新拿捏出題 不少不多剛剛好」) and the other long clocks: one press of START is
  one GROUP's visit to the gate, and the gate fits itself to the clock — `TC.pace` in `js/core.js` (`?t=<seconds>` for one page;
  quick mode has no clock). Before every question a gate asks
  `TC.pace.more(done, { tail, min, keep, unit })`: it measures how long the last three questions took and goes on only while the ending
  still fits (always at least four questions; `unit` = the seconds one question of that gate takes an ordinary group, which scales
  the cost of the ending — the `PACE` table in `js/core.js`). A gate asks its whole list ONCE, in a new order, and never starts a
  second round (see "Nothing is asked twice"): a slow group is asked fewer questions (gate 6 reads the story in its order and leaves
  middle pages out when late). The ending in `js/station.js` follows the clock too: the word puzzle only when it fits (a slow
  中／高年級 group gets it after its gift boxes when the whole puzzle still fits), the gift boxes that fit, and then — while the clock
  still has time — the REVIEW GAMES (複習小遊戲; the teacher, 2026-12-13: 「想辦法設計到每一個關卡都要到操作到六分鐘才可以停止。如果六
  分鐘還沒有到，就繼續出題目，出到完成為止…整個畫面就不要停，不需要提早結束」「遊戲方式可以變化…原則就是要非常簡單，不要現場練不出
  來。就算他練不出來，也要有一個機制來處理…題目的範圍不能超過手冊的範圍」): `TC.extraRound` in `js/puzzles.js` ("Extra games")
  plays games with the gate's OWN lines and words until the scratch card is due — 🎧 Listen & Tap (Ollie says a line, no subtitle;
  three cards with a picture and the words; a wrong card shakes and drops out; after 8 s one wrong card leaves by itself, after
  15 s the other and the right one waves), 🧩 word order (中／高年級, lines of 3–5 words, no "Say it!" after it), 🙌 do it with
  Ollie (中／高年級: an easy word of the gate, gate 3 the whole command), and for 低年級 the big ↔ small letter of a letter the gate
  does NOT ask (only the letter, no word). Enter / ⏭ solves a game, 🔊 shows it (`TC.pending`, `TC.setDemo`); when the time is up
  a game nobody finishes ends by itself (listen & tap and the letter 18 s after they began, the word order 15 s after the last
  touch or 25 s after it came). Each game adds a star (the round counts them itself: `api.progress`). The scratch card and the
  stamp always; the stamp is meant to be up about 12 s before the time ends (`TC.PACE.STAMP`; 30 s until 2026-12-13). No review
  game without the clock (⚙ 不計時), in quick mode or after ⏩ 現在收尾 (pressed DURING a review game it ends that game and the scratch
  card follows — tried for all four kinds on 2026-12-13); `?xr=<n>` plays n of them without the clock (tests). `#clock` counts down (mint → amber
  at 1:30 → red at 0:30 → "+m:ss"); a tap on it: ⏩ 現在收尾 (`TC.pace.wrapUp()`), ＋1 分鐘, －1 分鐘 (the action screen `.ab` — about 7 s —
  lies over `#clock`, as it always did; 🔊 / ⏭ of `#tdock` stay above it: the guide says so). The header shows ONE star and a
  number (`api.progress`), never a row of dots — a row pushed the school name and the clock out of the header.
  `node tools/tests/pace.js <base>` must pass (a short clock: the stamp near its end; no clock: the fixed numbers and no review
  game; the clock menu; the six-minute clock with instant answers: the list once, the two boxes, then the review games until the
  stamp near the end — about six minutes). The other suites play WITHOUT the clock (`t=0` in their addresses; `T=360 node …` plays with it). Times of real children are not
  measured: say "simulated" for the figures in the guide (a robot that waits 5 / 14 / 30 s per question and plays the review
  games itself — a listening card after 0.6 × that time, 3 s per word tile, the action screen 6 s; 2026-12-13, with the review
  games, alone on the machine — `GATES=1,2,3,4,5,6 LEVELS=<L> QD=<ms> TD=3000 T=360 JOBS=3 node tools/tests/timing.js <base>`, QD
  14000 and 30000 for 低／中／高年級 and 5000 for 中年級, 85 min in all: ALL 42 visits stamped at 5:41–5:52, the scratch card at
  5:24–5:41 (a review game or a box is never cut off); review games: the fast 中年級 group 13–25 (gate 2's list and boxes were done
  at 2:00), the ordinary groups 0–12, the slow ones 0–6; 低年級 gate 3 (Ollie leads the twelve actions and the nap; it stamped at
  3:10 before) 12 / 6; the ordinary 高年級 group had the puzzle in gates 4 and 6 — gate 6 after its box, the puzzle after all).
  With the scratch card scratched at once (the teacher's Enter) the stamp comes about 30 s before the end (pace.js A: 87–92 s of a
  120 s clock); the robot's card took 7–24 s (its finger and OK ▶, or the card scratched itself after 14 s). The robot's DONE time
  is its own lag, not the game's: its touch events (CDP) wait for a frame, and gate 5 draws about 7–9 frames a second in the
  headless test browser (no GPU; gates 1–4 and 6 20–29 during the card, measured one page alone) — with three gate-5 pages at
  once its finger on the card took about 55 s, so gate 5's cards scratched themselves and DONE came 20–53 s after the stamp.
  Nothing covers DONE: `elementFromPoint` at its centre is the button from the moment the stamp is up, also while the clock runs
  out (checked 2026-12-13). Whether gate 5 is smooth on a classroom computer is NOT known: the teacher is asked to look at it in
  the rehearsal. A fast group runs out of questions: since 2026-12-13 the review games fill its time (games with the
  gate's own lines, not new questions); NEW booklet sentences would still be better, and none of the booklet lines ON RECORD is left (117 lines gathered from
  the game's history; the booklet photos are not in the repo): each one the game does not use is a form of a game line or repeats
  one in meaning or key word (Could you please turn off the fan? → Okay. / Can you close the door, please? → Sure., Could you give
  me a hand? → Of course., Wear your mask! / gate 4's mask, Drink lots of water. / gate 1's water, No running! Please walk. /
  gate 3's Please walk. — see "Nothing is asked twice" G); "Pretty good!", "Two minutes left." and "No, thanks!" (named in the
  guide on 2026-12-08) have no booklet number on record. New lines need photos of the booklet pages from the teacher. The robot's "DONE" time is the robot's own lag, not the game's. ONE press of DONE ✓ (or Enter)
  is enough at any moment (2026-12-08): a press before Ollie has said "Great!" (he ends about 2.2–2.6 s after the stamp comes up)
  is remembered — the button stays down and the screen leaves as soon as he has said it (measured: gone 2.2–2.4 s after the stamp
  came up; until that day an early press did NOTHING and had to be repeated); START ignores taps for 1.2 s after the stamp screen
  leaves, so an impatient second tap cannot begin the next visit.
- Questions per play (the teacher, 2026-12-07: 「題目太少 請出簡單的題目每個關卡多個三題」; 2026-12-08: 「題目不能重複」). WITH the clock every
  gate asks its own list once: gate 1 nine situations, gate 2 eight questions (one answer each) + the finale, gate 3 twelve commands +
  the nap, gate 4 five monsters + four BONUS pictures (fan, hands, mask, nurse — the letters with only one word), gate 5 six lines (2026-12-17: "Great work!" removed — the teacher: 「小的對大的不能說辛苦你了 要換別的或刪除」),
  gate 6 seven pages. WITHOUT the clock (⚙ 不計時) the fixed numbers: eight, all eight + the finale, eight + the nap, three monsters +
  three bonus pictures (no bonus in quick mode), all six, all seven pages. WITH the clock, after the list, the puzzle and the
  boxes: the review games of the gate (`TC.extraDeck`: 18–31 per gate × level — 低年級 listen & tap + letters, 中／高年級 listen &
  tap + word order + action, gate 3 中／高年級 action + word order, gate 4 no word order). (2026-12-12: gate 2 lost "How are you guys doing? →
  Great!", gate 5 "Let's take a rest!", gate 6 "Time to wake up!" and "Close your eyes and rest." — each said again what another
  line says, see "Nothing is asked twice" G.) The ending: 🧩 a word puzzle in gates 1, 4, 5, 6 only (中／高年級); 🎁 gift boxes —
  three in gates 1 and 3, two in gates 2, 4 and 5, one in gate 6 (中／高年級); 低年級 opens only the boxes with an easy word (`low`):
  three in gate 1, two in gates 2–4, one in gate 5, none in gate 6 (`TC.boxPool` in `js/puzzles.js`; `TC.pace.ending` keeps no
  time for a puzzle or a box the gate does not have). A further new line needs its clips first (credits: the teacher adds them at
  elevenlabs.io → Subscription) — never a computer voice.
- Nothing is asked twice (the teacher, 2026-12-08: 「請確認題目不能重複 有老師反映題目有重複」) — the rules stand at the top of
  `js/content.js`: A) a sentence the child says belongs to ONE place in the whole game — one gate's questions, OR one gate's 🧩 word
  puzzle (`TC_CONTENT.sentences[g]`: one sentence), OR one gate's 🎁 gift boxes (`TC_CONTENT.boxes[g]`: three); the puzzle and the
  boxes never take a line the gate has just asked. B) Ollie's host lines (gate 2's questions, gate 6's page lines, gate 3's "It's
  quiet time.") are nobody's answer, and no host line serves two questions; only his helper lines come back (What do you say? · What
  do we do? · Tell Ollie! · Your turn! · What is it? · What are they? · What's in the box? · Say it! · Open a box! · the praise ·
  Give him a big hand! · Welcome! · Hi, everyone!). "Hi, everyone!" is his opening line at every gate (`TC_CONTENT.opener`) and NOT
  a question any more. C) 高年級: no blank word twice in the whole game — the blank is a row's `w`, or its `blank` when another word
  is hidden (gate 1's "Thank you for listening." hides "Thank", because gate 3 hides "listen"). D) 低年級: inside a gate no letter
  twice, in the whole game no easy word twice (a row's `low` = a key of the ACT table in `js/puzzles.js`; gate 3 asks no letters —
  the children copy Ollie). E) Every list is asked ONCE: no second round for a fast group. The review games (2026-12-13) are no list of
  questions: games with the gate's own lines, easy words, commands and picture words (never another gate's — gate 4 never water,
  teeth, lunchbox, drink or brush), and letters the gate does not ask; no review game twice before the gate's whole deck of them
  was played (a very fast group then starts the deck again, in a new order: the screen never stands still before the time is up).
  `node tools/tests/extra.js <base>` (about 25 minutes) must end with "OK  the review games are this gate's own, simple, never
  stuck, and in reach of the teacher's buttons"; `no-repeat.js` checks them as X while it plays. F) Two forms of one word count as one
  word in C and D (listen / listening, answer / answers, bye / goodbye — so gate 6's last page is "you" for 低年級, gate 2 has
  "bye"). Gate 4: each monster asks ONE of its two cards (`ask: true` in `words`), the other is only fed; gate 5's last chorus chants
  its lines once more (not questions). `node tools/tests/no-repeat.js <base>` must pass: it checks the data, then PLAYS every gate
  × level with the clock and writes down everything that is asked (about forty minutes: every visit lasts its six minutes; without `<base>` only the data).
  A new sentence, blank word or easy word must be new to the WHOLE game. Since 2026-12-12 (the teacher: 「確認一下每一關的題目不能
  一樣，因為聽說一到六關有的題目是有重複的，如果有重複直接改掉，而且題目要非常簡單，因為現場都有家長在看，不能出錯」「你要非常注意，孩子只會
  小冊子中手冊裡面的英文，不能範圍絕對不能超過這本冊子，而且題目要非常簡單」) also: G) NOT EVEN THE SAME MEANING — two lines that ask
  or say the same thing in other words are one question asked twice: that day "How are you guys doing? → Great!" and the box
  "Hey, what's up?" (= gate 2's "How are you today?"), "Let's take a rest!" (= gate 6's "Take a break."), "Time to wake up!" and
  "Close your eyes and rest." (= gate 3's nap), the puzzles "Come in, please." (= gate 1's "May I come in?") and "Everyone, please
  have a seat." (= "Sit down!") and the boxes "Hand in your homework.", "I don't know the answer.", "Are you feeling alright?",
  "Don't forget your mask." went; the test fails when two lines of ONE booklet item ("(unit)-line") are in two gates, unless the
  pair is in its SAME_ITEM_OK with the reason (opposite answers, a question and its answer, a picture word and a command …) — two
  lines of different items that mean the same thing need a person's eye. H) ONLY THE BOOKLET — every sentence has its
  "(unit)-line"; every 低年級 easy word is a word of a booklet line (of the game's lines, or of BOOKLET_WORDS in the test: run
  (5)-10, eyes and rest (6)-6); the Final Gate's "We are friends!" is the one line without a booklet number. I) 低年級 — every
  easy word that is asked has its own picture beside the letter (the first of its three in ACT), its own row of three and its own
  action text (2026-12-12: gate 2 showed 👍 beside three letters — now good 👍, yes ⭕, done 🎉; morning 🌅 (the sun is "day");
  gate 4's light, door, table and nurse show their own card drawing first; wash the soap; help 🤕 (🤝 is the Final Gate's
  "friend")), and a gift-box word has a 3D action that no other easy word of its gate has (`js/ollie3d.js` WORD). J) 高年級 —
  the wrong word of a blank is picked from the gate's words (`TC.wrongWords` in `js/core.js`, the practice book likewise); a
  row's `fits` lists the words of its gate that would ALSO make a right sentence ("Okay." for "Can you close the door, please?",
  "…sounds good!" for "…sounds fun!", "Check your work!", "Clean your hands…") and they are never offered — a new line needs
  its `fits` checked against every word of its gate.
- 🦉 念題目 (the teacher, 2026-12-07: 「老師可按英語句子代替自己發音 要多一個按鈕讓老師按以自動念句子」): the question bar has
  ✓ / 🦉 / 🔊 / ⏭. 🦉 (key R, `TC.sayAgain`) = Ollie says HIS line again, never the answer. A tap on an English sentence says it
  (`data-say` on the scene sentences of gates 2, 3, 5, 6, the gift box and the 📋 rows; the Teacher line = the question again; the
  child's sentence = the same as 🔊, and nothing while a 高年級 blank is open). Only lines with a clip — never a computer voice.
  The 📋 list of a gate (`#helpBtn` in `js/station.js`, `.tlist` in `css/core.css`) is ONE page: a wide card, tight rows, the
  ✕ 關閉 Close button in its HEAD (2026-12-08: with the rows of the endings the list had grown to 14–19 rows and the close button
  was out of sight below the screen). `node tools/tests/say-line.js <base> [classroom dir]` must pass (🦉, R, the tapped lines,
  two 📋 rows, every gate × level; it fails when the list scrolls, a row is off the screen or the close button is out of reach).
- Lively screens and sounds (the teacher, 2026-12-07: 「動畫非常可愛吸引人」「3D-5D可愛極了的活潑畫面」「音效要討小孩喜歡的方式」):
  `js/fx.js` (own code; `station.html` and `control.html` only, not the home page) — a ring and a burst of stars/hearts under every
  finger, a big star that flies to the counter on a right answer, jelly buttons, floating lights with parallax, words that hop
  in; nothing in it may catch a tap (`pointer-events:none`). The show pages (home, gates, Final Gate, opening show) do NOT follow
  the computer's "reduce motion" setting (2026-12-08; Windows: 動畫效果 off → a browser reports `prefers-reduced-motion`): until that
  day `css/core.css` then cut every animation to 0.01 s, and an ENDLESS animation of 0.01 s is a flicker from frame to frame
  (measured with the setting emulated: 111 at gate 1's first question, the hint of ✓ / 🔊 among them; `js/fx.js` and the turning of
  the 3D campus were off). Whether a classroom computer has the setting off is NOT known — so it must not matter: every classroom
  shows the same lively game. Still pictures on request only: `?calm=1` in the address (`TC.calm` in `js/core.js` puts `calm` on
  `<html>`, remembered for the tab, `?calm=0` ends it; every rule for it is written `html.calm …`; the backup launcher has the same
  switch inline). Never write `@media (prefers-reduced-motion…)` or `matchMedia("(prefers-reduced-motion…)")` in a show page or
  its scripts (the practice book keeps its own), and never shorten an endless animation — stop it (`animation:none` or
  `animation-iteration-count:1`). `node tools/tests/motion.js <base>` (about four minutes: every show page as an ordinary
  computer, with the setting emulated and with `?calm=1`) must end with "OK  the system's \"reduce motion\" changes nothing, and
  ?calm=1 is calm". The sound effects
  (`TC.sfx` in `js/core.js`) are synthesised toy sounds — glockenspiel, xylophone, bubble pops, slide whistle, a soft "uh-oh" for
  a wrong tap (never a buzzer); while a voice clip plays the effects step back to 60 % (`duck` in `TC.quiet`) so the English stays
  clear. Nobody can listen to them in the build environment: say so, and let the teacher judge by ear.
- 🔊 聽示範 on EVERY screen (the teacher, 2026-12-07: 「不要只有跳過按鈕 每一個畫面都要有示範按鈕 避免學生答不出來的時候可以按下示範鈕過關」):
  the question bar has ✓ / 🦉 / 🔊 / ⏭; on every other screen of a gate `#tdock` (🔊 聽示範 + ⏭ 跳過, `station.html`) sits in the SAME
  bottom-right corner — it leaves only when the bar's own 🔊 is really on the screen (`#talk.in`, set in `js/station.js`), and on
  the boarding pass, the stamp and the settings (nothing is asked there). 🔊 does the step for a stuck child: `TC.hearModel` in
  `js/core.js` — a question: Ollie reads the whole sentence (高年級: the right word lights up and fills the blank first; 低年級: the
  right letter is pressed); a step without the bar registers its own demonstration with `TC.setDemo(fn)` (word tiles walk into
  place, a gift box opens, gate 4's monster is fed the two right cards, the scratch card scratches itself, the action screen says
  the word again); between two questions the last line is said once more. Nothing a child taps may lie under the two buttons
  (gate 4's card row and gate 5's pads end before them). A new kind of screen needs its `TC.setDemo`, and
  `node tools/tests/demo-button.js <base> [classroom dir]` (only the teacher's buttons are pressed, every gate × level; with `XR`
  review games, default 6 — every kind) must pass.
- Waiting, and style names (2026-12-08; found by playing as a group that does NOT answer — every other robot answers at once,
  so nothing that only happens after WAITING had ever been looked at): (1) gate 6 — nine seconds without an answer the question
  bar puts its hint class `glow` on ✓ 說得好 and 🔊 聽示範; gate 6's own sheet had a bare `.glow{opacity:0;transform:scale(.2)}`
  for a light in one story picture, so the two buttons shrank to a fifth and went invisible exactly when a child was stuck (there
  since 2026-11-20; Enter / H on a keyboard still worked); (2) gate 4 — fourteen seconds without a tap (or two wrong cards) the
  monster gets its own class `hint`; a left-over `.hint{opacity:.85;…}` of `css/core.css` (its line was removed in November) made
  the monster see-through; (3) gate 4 — the globe and the balloon stood on the monster's speech bubble and its "0 / 2" plate;
  (4) gate 6 — a bare `.spk{width:6em;height:6em}` (story sparkles) caught the word label of a tapped toy (`toy-fx word spk`):
  a 389 px white square in that gate (since 2026-12-04); (5) every gate — the hint of ✓ 說得好 showed NOTHING: its animation moved
  only `box-shadow`, and the button's own 3D shadow is `!important` — an animation never moves a property that is `!important`
  (🔊 聽示範 did pulse; `glowHear` stood twice in `css/core.css` with different steps, only the last one counts). Both buttons
  now run `glowHint` (`filter`: brighter + a white halo); (6) gate 5 — in the finale the four dancers show the first four lines'
  pictures; when "Please be quiet!" was the fourth (one play in eight), its floating "Shh" letters rose in under the star toy:
  `setRow` in `js/games/g5-chant.js` now marks that place `data-toys-clear`, and the star steps aside — the picture is unchanged
  (a first fix that moved the letters to the left was taken back before it was published: see "Pictures" below).
  The rules: a script's style sheet never has a bare class rule for a name
  another script may put on ITS things — write it under the script's own root (`.g6 .spk`, `.scene .glow`; gates 1–5 are scoped
  throughout, gate 6 still has global one-class rules for its story pictures: its look is approved, do not rescope it wholesale —
  the test guards the names); `css/core.css` keeps no rule for a name a game uses as a passing state, and no dead rules; toys
  never lie over words — the element goes into the `clear` list of its set (`SETS` in `js/toys.js`), or, when it pops up
  (invisible first, then growing), into the set's `room` list: its place is kept free from the moment it is in the page, so
  the toys have stepped aside before it shows (gate 4: `room: ".g4 .bubble,.g4 .slots"` — the game takes both out of the page
  when they have faded, and the globe and the balloon come back for the question). When words that are part of a picture
  (gate 5's "Shh") meet a toy, the TOY steps aside (`data-toys-clear` on the picture's box); the picture is never changed for it.
  An animation that has to be SEEN (a hint, a pulse) moves `filter`, `transform` or `opacity` — never a property the element
  sets with `!important`, never a `transform` on an inline box; an animation name is defined once, and its `@keyframes` are on
  every page that runs it.
  `node tools/tests/css-scope.js <base>` (half a minute: reads every style sheet of every page as the browser has it; a pair that
  is MEANT goes into its `SHARED` table with the reason; it also fails on an animation name with two different `@keyframes` and on
  a rule that runs an animation the page has no `@keyframes` for — `NO_SCREEN` names a script that is loaded for its tables only) and `node tools/tests/slow-child.js <base> [classroom dir]` (about 35 minutes
  with two plays at a time, 19 plays: on every kind of screen it waits until the screen shows nothing more by itself — the bar's hint after
  9 s, gate 4's two hints after 14 / 28 s, the scratch card that scratches itself after 14 s, the first listening game of the review games (`XR`, default 6: a wrong
  card leaves after 8 s, the other after 15 s, the right one waves) — and then presses only the
  teacher's buttons; after the bar's hint both buttons must visibly move, and EVERY animation that runs anywhere during the play
  is looked at once: it fails when all it moves is `!important` on its element or it only transforms an inline box;
  `GATES=4,6 LEVELS=2 FINAL=0` in front to choose) must pass. A look at the hint in which the page's animation clock
  (`document.timeline`) moved less than half a second is looked at again, up to three times, and listed as "(not a failure)":
  the browser drew no frame (2026-12-10: two such failures in one run with two plays in one browser, none in the same plays one
  at a time; a probe saw the first page's clock stand still for moments whenever a second page started in the same browser, never
  with one page alone). A button that stays still while the clock moves is still a failure; `LOOKS=1` prints every look. A new timer, hint or passing state needs its
  place in `slow-child.js`.
- Gates 7–8 (Holiday Party, Hello, America!) were REMOVED on 2026-11-24 (the teacher: 「先刪除第七關節日大派對跟第八關美國文化」);
  the game has SIX gates, all from the booklet. Their code is only in git history (added in commit 85eca9a).
- Levels: 低年級 = big/small letters and "Ollie says a word, do the action" only (no booklet sentence in the question bar);
  (Every gate screen has the 低／中／高年級 switch at the top, usable at any time; the home campus flags 1–6 link to the gates.)
  中年級 = booklet sentences shown in full, never a blank — the child reads the sentence out;
  高年級 = booklet answer sentences with the answer word blank and two word buttons — tap the right word, then read it out.
  The question and its answer buttons are NEVER on the same line (the teacher, 2026-12-04: 「不要在同一行會很混亂」「題目答案分兩行」):
  高年級 sentence (+ Chinese) on one line, 👆 and the two word buttons on the next; 低年級 picture + letter + 的小寫／大寫是哪一個？ on
  one line, 👆 and the three letter buttons on the next. A long 高年級 sentence shrinks by up to 20 % so its WORDS stay on one line;
  where the Chinese does not fit beside them it drops to a line of its own (so since 2026-12-04; measured 2026-12-08 at 1920×1080:
  the bar is 395 px, up to 505 px with that extra line; 中年級 309 px, 375 px when a line wraps) — the toys under a tall bar are
  put away until it leaves.
- The home page (and the backup launcher) is ONE screen with exactly the SIX gates (3 tiles left, 3 right, the 3D campus between them) plus the level buttons; nothing else can be
  tapped there — no tools, no opening / Final Gate tiles — and nothing scrolls (`node tools/tests/home-fit.js` expects 6). The one exception, on the
  main site's home page only (the teacher, 2026-12-13: 「這畫面上面做一個離線版的按鈕」 — she could not find the offline version): the
  📥 離線版 button at the right end of the header, which opens a panel that saves the WHOLE game into the browser (Cache Storage;
  `sw.js` answers from it without a network). The list is `english-quest/js/offline.js` (pages, scripts, pictures, fonts, the
  audio manifests and every clip of all six voices and the toys); its VERSION is a fingerprint of every file's bytes, written by
  `python3 tools/offline_version.py` into `js/offline.js` and the `importScripts` line of `sw.js` — run it after ANY change
  to a file of the copy (it also fails when a page refers to a local file that is not in the list); `--check` must say OK before
  pushing. A computer that saved the copy takes an update only WHOLE: the new service worker downloads every file, checks the
  fingerprint, and fails its install otherwise (the old copy stays); a saved copy is never mixed with network answers. A
  computer that never pressed the button gets what it got before (the core files, Bella's clips and the toy words' clips — NOT the
  other five voices: an <audio> asks with `Range: bytes=0-`, GitHub Pages answers 206, and a cache keeps only whole 200
  answers; measured on the live site 2026-12-13 — the old sw.js was the same). The
  button is green for this version, ORANGE and pulsing for an older one (the teacher, 2026-12-16: 「如果那個教室的電腦還沒有更新
  30秒版的 請提醒重新下載」): 「舊版！請重新下載」 when the copy was saved before the 30-second version went online (`T30` in
  `index.html`, 2026-12-16 07:12 UTC), else 「有新版，請重新下載」; the panel's button then reads 「① 重新下載」 — keep the words
  short and plain (the teacher: 「解說不要太複雜這樣老師們看不懂」); from a file:// page it only says that the page needs no network.
  The panel's ② 放到桌面 (the teacher, 2026-12-13: 「它也會自動放在桌面…讓他們老師能夠在離線的時候點桌面就能夠進去離線版」)
  installs the site as an app (`app.webmanifest`: 「土城國小英語闖關」, the emblem `tucheng-emblem-192.png` / `-512.png`, its own
  window) and waits for ① — the app window uses the same saved copy. No page can put anything on the desktop, into the
  favourites or the bookmarks by itself: the browser's own 「安裝」 window asks (`beforeinstallprompt`, `prompt()` from the tap,
  once); Chrome on Windows then makes a desktop shortcut with the icon (Chromium's windows_pwa_integration doc), Edge lists the
  app in edge://apps (詳細資訊 → 建立桌面捷徑, Microsoft's support page); Chrome offers it only after a tap and about 30 s on the
  page (web.dev install criteria), never again once installed. The panel says how to install by hand and that favourites need
  Ctrl+D. `node tools/tests/install.js` must pass after a change to the panel, the manifest or its icons (the manifest and icons,
  ② before and after ①, the offer, every message for Chrome / Edge / installed / inside the app, the start address with no
  network); the real 「安裝」 window and the Windows desktop cannot be seen in the test browser — say so.
  The backup launcher has no such button: `js/offline.js`, `app.webmanifest` and `tucheng-emblem-512.png` are not published there.
  `node tools/tests/home-fit.js` checks that the button and its panel fit beside everything at 14 sizes (also with the panel's
  longest messages), `touch.js` opens and closes it with a finger, and
  `node tools/tests/offline.js` (its own server, about ten minutes) must end with "OK  the offline copy saves, plays without a
  network, and is replaced only whole" after any change to the code of `sw.js` or `js/offline.js` (not the version line alone,
  which `offline_version.py` rewrites after every change of a file) or to the home page's button. No copyright
  or telephone line there: one was added on 2026-12-03 and the teacher had it removed the next day (it is only a game for the day). Its header shows
  the school emblem BIG (a 3D medal that turns 360°, `TC.coin3d`) and the 3D Ollie; the teacher wants emblems large, never tiny. The other
  pages (`control.html`, `opening.html`, `quest-card.html`, `guide.html`, `teacher-cards.html`, `links.html`, `credits.html`)
  are opened by address. The printable card (`quest-card.html`) has SIX sticker places (the teacher, 2026-11-22: 闖關只有六關)
  and NO letter boxes: per gate only its number and country (1 美國 … 6 法國), nothing inside the circles; Ollie on the card; one bottom line
  「六個章都蓋滿，就可以到終點站領取小獎品！」.
- Classroom edition (the teacher, 2026-11-21: the day must not depend on the network, and the files must not spread): after a
  change, also rebuild the single-file classroom edition — `python3 tools/build_classroom.py <dir outside the repo>` (one
  self-contained HTML per gate, all six, with only that gate's questions, plus Final Gate and opening show) — check it with
  `node tools/tests/room-fit.js <dir>` and send the ZIP to the teacher. The suites that take a classroom dir (`demo-button`, `touch`,
  `say-line`, `slow-child`, `toy-words`) check the classroom files INSTEAD of the online pages when it is given: run each once
  without it and once with it (2026-12-12). Every game screen must fit ONE page of the big screen:
  no scrolling, no button off the screen. Every badge that goes home carries the tag 「回首頁 HOME」.
  The classroom build obfuscates + minifies the game's own code (the teacher, 2026-11-21: harder to peek at or copy once the files
  are out) via `tools/obfuscate.js` (javascript-obfuscator; `npm i -g javascript-obfuscator`); only CODE files go through it — the
  question data, the audio manifests and the base64 sound blob are left alone. Each file gets its own `identifiersPrefix` so the
  per-file string-array helpers don't collide across the many `<script>` blocks on one page, and `renameGlobals` stays off so the
  files still talk through `TC` / `window.*`. `python3 tools/build_classroom.py <dir> --no-obfuscate` skips it for debugging. The
  ONLINE versions (GitHub Pages, claude.ai backup) are NOT obfuscated.
- Prizes (the teacher, 2026-11-21): a child (a parent may come along) plays only the gates of their OWN level; the six gates give six
  point stickers (10 / 20 / 30 points, one per gate). The rule since 2026-12-11 (the teacher: 「每一關的刮刮卡改成寫 1-6關過關：
  零食+飲料 如果80點以上加一份零食」): gates 1–6 cleared = a snack (零食) and a drink; a total of 80 points or MORE (80 counts) = one
  more snack — until then 點心 + drink, and more than 100 = one more 小點心. Say 零食 in the pages (not 點心／小點心, not 餅乾). The two
  lines live in ONE place, `TC.PRIZE_RULE` / `TC.PRIZE_BONUS` in `js/scratch.js` (the card and the Final Gate's certificate use them;
  `control.html`'s start screen, the host cards, the guide, the README and `tools/build_classroom.py` repeat the words). The cards
  come EVENLY (the teacher, 2026-12-11: 「10 點 20點 30點 出現的機率平均一點」): `TC.pointsFor` deals each gate's cards in rounds of
  three — one 10, one 20, one 30, a new random order each round, never the same card twice in a row — kept in
  localStorage `tc_points` so a reload goes on with the round; since 2026-12-16 (the teacher: 「刮刮卡要平均分配 不要每次都一樣」)
  ONE round serves every gate of a computer (until then one per gate, `tc_points_<gate>`: a teacher trying several gates on one
  computer drew each gate's first card on its own and could see 30, 30, 30; a classroom shows one gate, so there nothing changed) (until then: a free pick among the two values the card
  before did not show — a third each as well, but one screen could give 10, 20, 10, 20 …). Six cards of a third each reach 80 in
  722 of the 729 equally likely sets (99.0 %; only 60 and 70 miss), so the guide asks for 56 snacks for 28 children.
  `node tools/tests/points.js <base> [classroom dir]` checks the rounds, a reload, the card's words and the Final Gate's 70 / 80.
  The FRIEND secret letters were REMOVED on 2026-12-04 (the teacher: 「friend這個機制拿掉」 — on the big screen everybody sees the
  answer, so it has no use): no letter on the stamp of a gate, no decoding at the Final Gate, no letter slide in the opening
  show (its sixth slide is the points sticker) — do not bring them back. The Final Gate is START → the six gate badges light up →
  the child says "We are friends!" → certificate; its point buttons go 60…180.
- More than one session may work on this branch: `git fetch` and merge before pushing, never force-push, and keep the other
  session's flow decisions unless the teacher says otherwise.
- Backups (the teacher, 2026-12-13: 「你要不要做一個備份？我真的很怕這一份資料不見」, then 「你再做一份，然後一樣是放在
  GitHub 好了。然後寫個備份兩個字」): `python3 tools/make_backup.py <dir outside the repo>` makes the FULL backup
  土城英語日-完整備份-<date>.zip (every file of HEAD but `備份/`, `修改紀錄-git.bundle` with every branch but gh-pages,
  請先讀我.txt) and checks it (the files = HEAD byte for byte, the bundle clones to HEAD and passes fsck); it stays OFF
  GitHub (her computer, a USB stick, her own Google Drive — no link to her Drive in the repo). The copy ON GitHub is the
  folder `備份/` on this branch: `python3 tools/make_backup.py --in-repo` writes 備份/土城英語日-備份-<date>.zip (the same
  files, no bundle — the history is the repository; about 16 MB) and 備份/README.md, then commit and push them; the root
  README's 「備份」 section points there. A Release (HTTP 403 "Creating, editing, or deleting releases is not permitted for
  this session type") and a tag (git push: HTTP 403) were refused on 2026-12-13 — do not try other ways. Every copy in
  `備份/` stays in the history for ever: make one only when the teacher asks for a backup on GitHub, never replace one, and
  never put the classroom edition into any backup: the repository is PUBLIC.
- Pictures (the teacher, 2026-12-10: 「圖案你都要自己畫過，然後確認沒有做著作權侵權的問題 而你畫的時候要修改的話要先經過我的同意」
  「盡量保持原來這麼棒的成品的樣子」): every picture of the game is drawn by us, in code, and NO picture may be changed — redrawn,
  recoloured, moved within its drawing, replaced or removed — without the teacher's consent FIRST: describe the change (with a
  before / after picture where it helps) and wait for a yes. Fixes that do not touch a drawing (a toy that steps aside, a button,
  a timer, a test) go on as before. Do not argue "fair use" for anything: the game is on the public internet, so everything in it
  must be our own or licensed.
- Emoji (the teacher, 2026-12-10: 「如果你覺得有疑慮的自動都換成沒有版權的CC 不用再問我了」 — her consent for the doubtful
  pictures; our own drawings were chosen over CC pictures: no author line, no licence terms). An emoji is text that each
  computer draws with its OWN emoji font (Windows: Segoe UI Emoji) — nothing of anyone else's is shipped — but one newer than
  that font is an EMPTY BOX: the bubbles, the toothbrush and the window (Emoji 13–14) are missing on every Windows 10, Emoji
  12.0 before Windows 10 1903, Emoji 11.0 on Android 8. So no emoji newer than Emoji 11.0 (2018) is written in any page,
  script or style sheet (not even in a comment: write the name), and the pictures of the 低年級 action words (ACT in
  `js/puzzles.js`: beside the letter, round Ollie, in the gift box) are our own drawings — `"@name"`, drawn by `TC.propNode` /
  `TC.propHTML` — or emoji of Emoji 5.0 (2017) and older. On 2026-12-10 bubbles → `p-hands`, toothbrush → `p-brush`, window
  → `p-window`, bandage → `rq-bandage`, soap → `tpr-soap`, sponge → `tpr-cloth`, tooth → `p-teeth`, the health worker →
  `p-nurse`, standing person / chair → `pose-stand` / `pose-sit` (all existing drawings, unchanged); the juice box of the prize
  lines → 🥤. `python3 tools/audit_assets.py` checks both rules. The drawings the action words use are in `js/art.js` (the
  fourteen `p-*` of gate 4, `tpr-cloth` / `tpr-soap` of gate 3 and `rq-bandage` of gate 1 were MOVED there word for word —
  a classroom file carries only its own gate's script; the moved pictures were compared before / after: identical but for
  the numbering of their internal ids); `node tools/tests/low-level.js` and `room-fit.js` fail when one is not drawn. The
  label 🧩 (句子拼拼看, Emoji 11.0) stays: it shows on every Windows 10 since 1809 and every Windows 11.
- Artwork is original (drawn in code in `english-quest/js/art.js`); no third-party images. The pictures look 3D (the teacher,
  2026-12-04: 「角色圖案都比較3D一點」): round shading and a light/shadow relief pass in `TC.art` (scene backgrounds stay flat). First-aid things carry a PURPLE cross
  (the teacher, 2026-12-04: first green, then 「十字改成紫色」) — never a red cross on white, which is a protected emblem.
  `js/toys.js` (own code and art) puts tappable toys in the background of every gate scene and the START screen (a ball into
  the hoop in gate 3's gym; globes, balloons, stars, a gift box, a drum, a big red push-button that spin 360°): for fun only —
  their counter has NO prize meaning. Their effects are synthesised, but every tap (toy, scene thing, START picture, the
  picture out of the gift box, gate 3's hoop and pennant) shows the thing's English word big + Chinese small and SAYS it (the teacher,
  2026-12-04: 「點下去要出現英語發音還有英語單字」): the `WORDS` table in `js/toys.js` (between /*WORDS*/ … /*END*/), each word an
  ElevenLabs clip — 62 new ones in ONE voice each (Bella or Liam; `assets/audio/toy/`, `toy-words.json` → `toy-voice.js` by
  `pack_voice.py`; packed with `--packed-toy` for the backup) or a word the game already has in both voices. Never a computer voice;
  the word waits while Ollie talks and `TC.quiet` stops it when he starts. A new word needs its clip (`node tools/need_audio.js`
  checks it) and `node tools/tests/toy-words.js <base> [classroom dir]` must pass (a thing counts as reachable only where a
  finger-sized place round the point is free; the word label must keep its shape — two lines high, no word outside its box; gate 3's hoop must show and say "hoop" with its ball put away too — 高年級: the ball
  is under the tall bar at every question; gate 6's three listeners leave when the story starts, so their words are checked behind
  the START screen). The teacher, 2026-12-04: everything
  that answers a tap carries a STRONG hint — a tapping hand (`TC.tapHint`, js/art.js) beside every toy (never on a button, the
  teacher bar or a character's face: `SETS[…].clear` / `.hands`), one hand hopping between the scene things, one (not tappable)
  on the home campus; things children WANT to tap, drawn 3D (the gym hoop is a 3D board/rim/net in `g3-tpr.js`); and every scene
  thing its OWN little story in the `ACT` table (tap the mug → the guest lifts it and drinks; clock → cuckoo; door → knock and a
  child peeks; apple → a bite …), never one shared pop. Ollie in real 3D (360°, a finger can
  spin him) is `english-quest/js/ollie3d.js`: our own small WebGL renderer, model and animations — no 3D library, no downloaded
  model. It carries a copy of the school emblem made by `python3 tools/embed_emblem.py` (run it again if the emblem SVG changes)
  and falls back to the flat picture where WebGL is missing. New actions go into its `A` table (and `WORD` for 低年級 words).
- The school itself is in the game (the teacher, 2026-11-21): `english-quest/js/campus3d.js` is our own 3D model of the campus
  (track, classroom block, footbridge, big trees, solar roof, banana grove, paddies, greenhouses, mountains) built with the kit of
  `ollie3d.js`; it turns 360° and carries the six numbered gate flags (links to the gates). It sits in the middle of the home page (and of
  the backup launcher) with the six gates round it, and on the first slide of the opening show. It was modelled after the real layout seen in a public
  aerial video; no frame of that video may be used. A tap on the home campus (not a drag, not a flag) plays a surprise
  (the teacher, 2026-11-24; on 2026-11-26 the fireworks and the gold medal were replaced by the school's own features, English × AI):
  ENGLISH (seven ABC blocks spell TUCHENG, turn round to ENGLISH, booklet greetings pop up in bubbles), AI (a drone flies round the
  campus and labels ten real places in English + Chinese, ending with Tucheng Elementary School; the teacher, 2026-12-01:
  no 「土城特色」/「英語」 wording on screen, simple captions like the others — 🔤 字母積木變變變！ ABC! and 🤖 空拍機出動！ AI, find our school!), rain + rainbow, a relay race with confetti, a hot-air balloon, the school
  bell (Westminster chime, synthesised) with dancing flags, Ollie flying past — a different one each tap (`surprise: true`); sound
  effects only, nothing spoken. Pictures should be lively: props and badges turn a full 360° (`.turn360`).
- Practice before the day (the teacher, 2026-11-26): `practice.html` + `js/practice.js` is a quick listening / speaking practice book
  (not a game) with every line of the six gates, in a deliberately DIFFERENT picture style (ink doodles on notebook paper) so the
  day keeps its surprise; 高年級 there has the four steps listen → pick the word → say it covered → check. Its 低年級 cards follow
  the gates (gate 3 and the gate-6 ending: no letter, copy Ollie — those cards and their listening check say the WHOLE line, never
  the lone word: "close" has no lone-word clip). `node tools/tests/practice.js <base>` checks it.
  The Word question bank for 低年級／中年級 (for 怡伶老師's lessons) is made by `node tools/practice_docx.js <base> <out.docx>` and kept
  as `english-quest/downloads/question-bank-low-mid.docx`; it describes each gate as the game code runs it (rounds, who speaks
  first, gate 4 asks only letters with two words), so rebuild and re-check it whenever a gate's content or flow changes.
  The review list for Blooket / Gimkit (the teacher, 2026-12-01: `downloads/review-sentences-en-zh.txt`, English TAB Chinese) and its
  MP3 pack (`downloads/review-sentences-mp3.zip`, Bella + Liam) are made by `python3 tools/review_pack.py` from `js/content.js`
  (every line the six gates use, in the gates' order; each needs a whole-line clip in both voices and a Chinese line in the tool's
  table); `python3 tools/review_pack.py --check` must say OK before pushing — a changed sentence makes both files stale.
- Touch screens (the teacher, 2026-12-02: the classrooms' big screens are touch screens, the six teachers test them): everything a
  child or host does must work with a finger alone. `node tools/tests/touch.js <base> [dir with the classroom files]` plays the home
  page, every gate and the Final Gate with touch events only (no mouse, no keyboard) and fails if the page saw a mouse pointer.
  For the teachers: `english-quest/downloads/online-shortcut.html` (one file for the desktop, buttons to the ONLINE pages) and the
  classroom edition, one file per classroom, made by `python3 tools/pack_classroom.py <built dir> <out dir outside the repo>`
  (never committed). Which gate is in which classroom (the teacher, 2026-12-16: 「請寫上一年級教室第一關以此類推」): gate N in
  the N年級教室 — gate 1 一年級教室 … gate 6 六年級教室 (until then, 2026-12-02: 1 五年級, 2 六年級, 3 三年級, 4 四年級,
  5 一年級, 6 二年級). The files are named 一年級教室-第1關-教室大救援.html …; each gate's `room` in `js/content.js` shows
  「（N年級教室）」 under the gate number on the home tiles, the backup launcher, the gate's header and its START screen.
- Sources (the teacher, 2026-12-04: 「確定不會有著作權問題嗎」): everything in the game is our own or licensed — art, code, music and
  effects made for it (no third-party library, image or tune; the bell is the 1793 Westminster chime, synthesised), the school's own
  booklet sentences and emblem, ElevenLabs AI voices from the school's paid plan and Fredoka (OFL), all listed on
  `credits.html`. `python3 tools/audit_assets.py` must pass: every sound, picture and font file has a recorded
  source and no page loads code from another site. Anything new (picture, sound, font, library) needs its source and licence in
  `credits.html` first; never add characters, logos, songs or pictures from elsewhere.
- Traditional Chinese only (the teacher, 2026-12-12: 「你要用繁體字，以後不要用簡體字」): every Chinese word in the pages, scripts,
  documents, downloads, commit messages and replies to the teacher is Traditional Chinese in Taiwan usage (點選、螢幕、程式 — not
  點擊、屏幕、程序). `python3 tools/audit_assets.py` fails on a Simplified character (`tools/simplified-chars.txt`, made from
  OpenCC's tables; a character it flags by mistake goes into `ALLOW` with the reason); wording it cannot judge.
- Before pushing: `python3 tools/check_html.py` must say OK (the tags of every page are balanced: on 2026-12-08 the guide's gates
  table had lost its `</table>` — no error, but the browser showed the sections in the wrong order); load every page in headless
  Chromium with no errors (`node tools/tests/pages.js`: 16 pages with gates 1–6, 6 host cards,
  6 sticker places); play at least one gate
  end to end (`node tools/tests/e2e.js <base> <gates, default 1–6> <levels 1,2,3>`; with `SLOW=4500 FAKE_TTS=1` in front it taps the 高年級 word buttons,
  presses 🔊 so every model line plays, and lists the lines a computer voice had to read — there must be none);
  `node tools/tests/opening.js <base>` does the same for the opening show; `node tools/tests/no-repeat.js <base>` must end with
  "OK  nothing is asked twice (data + played)"; `node tools/tests/extra.js <base>` with "OK  the review games are this gate's own,
  simple, never stuck, and in reach of the teacher's buttons"; `node tools/tests/css-scope.js <base>` must end with "OK  every global style rule
  belongs to the module that owns the name"; after a change to a gate's flow, timers, hints or styles also
  `node tools/tests/slow-child.js <base>` ("OK  the teacher's buttons stay in reach however long a group waits") and
  `node tools/tests/motion.js <base>` ("OK  the system's "reduce motion" changes nothing, and ?calm=1 is calm"); `python3 tools/offline_version.py --check` must say OK (the
  📥 離線版 copy lists every file a page uses, and its version is the fingerprint of the files as they are).
