/* =====================================================================
   Content for the six gates — 《Campus English @ Tucheng 校園生活英語》, units (1)–(9)
   ---------------------------------------------------------------------
   Every sentence comes from the school's own classroom-English booklet, which the children already know
   (the teacher's photographs of all nine units, November 2026):
     (1) Greeting 打招呼 · (2) Time to begin 開始上課 · (3) During the Class 上課中 · (4) Question 提問 ·
     (5) Giving Feedback / End of the Class 給回饋、課程結束 · (6) Lunch Time & Nap Time 午餐與午休 ·
     (7) When Students Are Sick 學生生病時 · (8) Speech 上台朗讀或說故事 · (9) Others 其他.
   "no" = "(unit)-line" so a teacher can check each sentence in the booklet.
   Only the shortest, easiest lines are used: the children know the booklet, but they must not get stuck in
   front of parents and guests.  The child says the line first; Ollie models it only when the teacher presses 🔊 聽示範.

   One theme per gate (the principal's wish: situations, dialogue, TPR, phonics, song & dance, story):
     1 situations  2 dialogue  3 TPR actions  4 phonics  5 chant (sing & dance)  6 story
   Each gate has its own game engine, found by `key`; code must never hard-code gate numbers.

   Levels:  1 = 低年級 (grades 1–2): big and small letters + do the action with Ollie (no sentence to say)
            2 = 中年級 (grades 3–4): the whole sentence is shown — the child reads it out
            3 = 高年級 (grades 5–6): the answer sentence has one blank — tap the right word, then say it
   "say" = the sentence shown on screen · "w" = the key word (the blank) · "keys" = words the AI accepts
   (the microphone is off at the venue; the teacher presses ✓).
   "blank" = 高年級: the word that is hidden when it is NOT "w" ("w" also names the scene's picture and animation, so it
   stays): gate 1's "Thank you for listening." hides "Thank", because gate 3 hides "listen" in "Please listen carefully."
   "low" = 低年級: the easy word of this question (a key of the ACT table in js/puzzles.js: word → action); the letter
   that is asked is its first letter.
   "fits" = 高年級: other words of the gate that would ALSO make a right sentence in the blank — they are never offered as the
   wrong word (2026-12-12, 「不能出錯」: the wrong word is picked from the gate's words, and "Okay." is as right as "Sure."
   for "Can you close the door, please?", "Yeah, that sounds good!" as right as "…fun!"; TC.wrongWords in js/core.js).
   Ollie's praise lines are booklet (5)-1..3: Good job! Well done! Awesome! Excellent! That's right! You got it!

   NO QUESTION TWICE (the teacher, 2026-12-08: 「請確認題目不能重複 有老師反映題目有重複」) — the rules of this file,
   checked by `node tools/tests/no-repeat.js`:
     · a sentence the child says belongs to ONE place only: one gate's question list, OR one gate's word puzzle, OR
       one gate's gift boxes — never two (so "Thank you for listening." is in gate 1 and nowhere else);
     · a line Ollie says to ask a question (gate 2's host lines, gate 6's "Class is over.") is not a child's sentence
       anywhere else; only Ollie's helper lines come back: What do you say? · What do we do? · Tell Ollie! · Your turn! ·
       What is it? · What are they? · What's in the box? · Say it! · Open a box! · the praise · Give him a big hand! ·
       Welcome! · Hi, everyone!
     · 高年級: no blank word (the word the child taps) twice in the whole game — so gate 4 asks only ONE picture of each
       monster (the one marked `ask`), and gate 1's "Thank you for listening." hides "Thank" because gate 3 hides "listen";
       two forms of one word count as the same word (listen / listening, answer / answers, bye / goodbye);
     · 低年級: inside one gate (its questions and its gift boxes) no letter is asked twice, and in the whole game no easy
       word is asked twice — two forms of one word count as one, so gate 2 has "bye" and gate 6's last page "you",
       not "goodbye" (gate 3 asks no letters there: the children copy Ollie);
     · the gates ask their list ONCE — there is no second round for a fast group (js/games/*.js);
     · NOT EVEN THE SAME MEANING (the teacher, 2026-12-12: 「確認一下每一關的題目不能一樣…如果有重複直接改掉，而且題目要非常
       簡單，因為現場都有家長在看，不能出錯」): two lines that ask or say the same thing are one question asked twice, whether
       they are lines of ONE booklet item ("May I come in?" / "Come in, please." (4)-14, "Wake up, everyone!" / "Time to wake
       up!" (6)-7, "Take a break." / "Let's take a rest!" (5)-14) or of two ("Sit down!" (2)-1 / "Everyone, please have a
       seat." (2)-2, "How are you today?" (1)-1 / "How are you guys doing?" (1)-6 / "Hey, what's up?" (1)-2, "Are you okay?"
       (4)-3 / "Are you feeling alright?" (7)-3) — so one of them was removed. tools/tests/no-repeat.js fails when two lines
       of one booklet item are in two gates, unless the pair is in its SAME_ITEM_OK with the reason; two lines of different
       items that mean the same thing need a person's eye (no test can judge a meaning);
     · ONLY THE BOOKLET (the teacher, 2026-12-12: 「孩子只會小冊子中手冊裡面的英文，不能範圍絕對不能超過這本冊子」): every sentence
       has its "(unit)-line", and every 低年級 easy word is a word of a booklet line (tools/tests/no-repeat.js lists them);
     · 低年級: no two easy words show the same picture row or the same action text, and the gift-box words also have an action
       of their own in their gate (js/puzzles.js ACT, js/ollie3d.js WORD).
   ===================================================================== */
window.TC_SCHOOL = { zh: "南投縣草屯鎮土城國民小學", en: "Tucheng Elementary School", emblem: "assets/img/tucheng-emblem.svg" };
window.TC_CONTENT = {
  finalLine: { say: "We are friends!", keys: [["friend", "friends"]], no: "" },
  praise: ["Good job!", "Well done!", "Awesome!", "Excellent!", "That's right!", "You got it!"],   // booklet (5)-1, 2, 3
  clap: { say: "Give him a big hand!", zh: "請大家給他一個掌聲！", no: "(5)-4" },
  /* Ollie's opening line at every gate, booklet (1)-5 "T: Hi everyone."  It is NOT a question any more (2026-12-08: the same
     "Hi, everyone! → Hi, Ollie!" at the start of all six gates was one of the repeats the teachers saw): Ollie says it, the
     children may wave or answer as they like, and the game starts. */
  opener: { say: "Hi, everyone!", zh: "大家好！", no: "(1)-5" },

  gates: {
    /* ---------------- Gate 1 · Classroom Rescue — SITUATIONS ---------------- */
    1: {
      key: "rescue", title: "Classroom Rescue", zh: "教室大救援", city: "San Diego", room: "一年級教室", color: "#ff9a2e",
      genre: "情境題 Situations", passport: "護照 (2) 開始上課、(4) 提問、(6)–(9) 的短句",
      teacher: "What do you say?", tzh: "這時候要說什麼？",
      // img = the situation picture the game draws; the child says the sentence Ollie needs
      scenes: [
        { w: "late", low: "sorry", img: "sit-late", say: "Sorry, I am late.", zh: "遲到了，要說對不起", no: "(2)-6", keys: [["late"]] },
        { w: "in", low: "come", img: "sit-in", say: "May I come in?", zh: "想進教室", no: "(4)-14", keys: [["in"]] },
        { w: "restroom", low: "go", img: "sit-restroom", say: "May I go to the restroom?", zh: "想上廁所", no: "(4)-7", keys: [["restroom", "bathroom"]] },
        { w: "water", low: "water", img: "sit-water", say: "May I get a drink of water?", zh: "想喝水", no: "(4)-9", keys: [["water"]] },
        { w: "lunchbox", low: "lunch", img: "sit-lunchbox", say: "I forgot my lunchbox.", zh: "忘記帶便當", no: "(6)-5", keys: [["lunchbox", "lunch", "box"]] },
        { w: "hurt", low: "hurt", img: "sit-hurt", say: "I'm hurt.", zh: "受傷了", no: "(7)-1", keys: [["hurt"]] },
        { w: "idea", low: "idea", img: "sit-idea", say: "I have an idea.", zh: "想到一個好主意", no: "(9)-4", keys: [["idea"]] },
        // 2026-12-08: "Thank you for your help." is the host's line in gate 2, so here Ollie offers his help instead
        { w: "help", low: "me", img: "sit-help", say: "May I help you?", zh: "同學的書掉了，想幫他撿", no: "(9)-2", keys: [["help"]] },
        { w: "listening", blank: "thank", low: "thank", img: "sit-listening", say: "Thank you for listening.", zh: "上台說完故事", no: "(8)-3", keys: [["listening", "listen", "thank"]] }
      ]
    },

    /* ---------------- Gate 2 · Ollie Talk Show — DIALOGUE ---------------- */
    2: {
      key: "talk", title: "Ollie Talk Show", zh: "歐力脫口秀", city: "Tokyo", room: "二年級教室", color: "#4cc9ff",
      genre: "對話 Dialogue", passport: "護照 (1) 打招呼、(2) 開始上課、(4) 提問、(5) 給回饋",
      teacher: "", tzh: "",
      // the greetings the children say every day.  t = what the host (Ollie) says, say = the guest's answer.
      // Every host line is asked once: no two rows may have the same t, and no t is a child's sentence of another gate.
      // (2026-12-12: "How are you guys doing? → Great!" was removed — the same question as "How are you today?", and a 高年級
      //  "Okay!" in its blank would have been right too)
      qa: [
        { t: "Good morning, everyone.", tzh: "大家早安", say: "Good morning!", zh: "早安", w: "morning", low: "morning", keys: [["morning"]], no: "(1)-5", img: "talk-morning" },
        { t: "How are you today?", tzh: "你今天好嗎？", say: "I'm good, thanks!", zh: "我很好，謝謝", w: "good", low: "good", keys: [["good", "great", "okay"]], no: "(1)-1", img: "talk-good" },
        { t: "Are we ready?", tzh: "大家準備好了嗎？", say: "Yes!", zh: "準備好了", w: "yes", low: "yes", keys: [["yes", "ready"]], fits: ["sure", "okay"], no: "(2)-8", img: "talk-ready" },
        { t: "Are you okay?", tzh: "你還好嗎？", say: "I'm okay.", zh: "我還好", w: "okay", low: "okay", keys: [["okay", "ok"]], fits: ["good"], no: "(4)-3", img: "talk-okay" },
        { t: "Thank you for your help.", tzh: "謝謝你的幫忙", say: "You're welcome.", zh: "不客氣", w: "welcome", low: "welcome", keys: [["welcome"]], fits: ["good"], no: "(5)-9", img: "talk-welcome" },
        { t: "Goodbye, everyone.", tzh: "大家再見", say: "Goodbye!", zh: "再見", w: "goodbye", low: "bye", keys: [["goodbye", "bye"]], no: "(5)-21", img: "talk-bye" },
        { t: "Can you close the door, please?", tzh: "可以請你把門關上嗎？", say: "Sure.", zh: "當然可以", w: "sure", low: "sure", keys: [["sure", "yes"]], fits: ["okay"], no: "(5)-19", img: "talk-sure" },
        { t: "Are you finished?", tzh: "你做完了嗎？", say: "Yes, I'm done.", zh: "是的，我做完了", w: "done", low: "done", keys: [["done", "yes"]], no: "(4)-5", img: "talk-done" }
      ],
      finale: { t: "Wanna play basketball?", tzh: "要打籃球嗎？", say: "Yeah, that sounds fun!", zh: "好啊，聽起來很有趣！", w: "fun", low: "fun", keys: [["fun", "yeah"]], fits: ["good", "okay"], no: "(1)-3", img: "talk-basketball" }
    },

    /* ---------------- Gate 3 · Ollie Says — TPR ACTIONS ---------------- */
    3: {
      key: "tpr", title: "Ollie Says", zh: "歐力說", city: "Sydney", room: "三年級教室", color: "#2ee6b6",
      genre: "動作 TPR", passport: "護照 (2) 開始上課、(3) 上課中、(5) 給回饋、(6) 午休",
      teacher: "", tzh: "",
      // the classroom commands of every lesson.  id = Ollie's 3D action in js/ollie3d.js; w = the word shown big
      // (wash / clean / brush moved out on 2026-12-08: they are the pages of gate 6's story)
      actions: [
        { id: "stand", w: "stand", say: "Stand up!", zh: "起立", no: "(2)-1" },
        { id: "attention", w: "attention", say: "Attention!", zh: "立正", no: "(2)-1" },
        { id: "bow", w: "bow", say: "Bow!", zh: "敬禮", no: "(2)-1" },
        { id: "sit", w: "sit", say: "Sit down!", zh: "坐下", no: "(2)-1" },
        { id: "clap", w: "clap", say: "Clap your hands!", zh: "拍手", no: "(3)-8" },
        { id: "raise", w: "raise", say: "Raise your hand!", zh: "舉手", no: "(3)-8" },
        { id: "down", w: "down", say: "Put your hands down!", zh: "手放下", no: "(3)-8" },
        { id: "open", w: "open", say: "Open your books!", zh: "把書本打開", no: "(3)-6" },
        { id: "close", w: "close", say: "Close your books!", zh: "把書本闔上", no: "(3)-6" },
        { id: "look", w: "look", say: "Look at the picture!", zh: "看這張圖片", no: "(3)-2" },
        { id: "listen", w: "listen", say: "Please listen carefully.", zh: "請仔細聽", no: "(3)-14" },
        { id: "walk", w: "walk", say: "Please walk.", zh: "請用走的，不要跑", no: "(5)-10" }
      ],
      // the surprise at the end: everybody freezes, then wakes up with a bang
      // (Ollie says only the first half of (6)-6; the second half, "Close your eyes and rest.", is in no gate)
      quiet: { say: "It's quiet time.", zh: "午休時間：閉上眼睛，不要動", no: "(6)-6", w: "quiet" },
      // 高年級 blank: "everyone" (since 2026-12-08; gate 6's page "Time to wake up!" — the same booklet line (6)-7 — was removed
      // on 2026-12-12, and so was its "Close your eyes and rest.": the nap here is the only one of the game)
      wake: { say: "Wake up, everyone!", zh: "大家起床囉！", no: "(6)-7", w: "everyone" }
    },

    /* ---------------- Gate 4 · Sound Monsters — PHONICS ---------------- */
    4: {
      key: "monster", title: "Sound Monsters", zh: "音節怪獸", city: "Vancouver", room: "四年級教室", color: "#9b6bff",
      genre: "字母與發音 Phonics", passport: "護照 (2)–(4)、(6)、(7) 的單字",
      teacher: "What is it?", tzh: "這是什麼？",
      // every word is a thing from the booklet; the monster only eats words that START with its letter sound.
      // ask: of the two pictures a monster eats, THIS one gets the question "What is it?" (all three levels). The other
      // picture is only fed to the monster: its word is asked in another gate (water and lunchbox in gate 1, teeth and
      // brush in gate 6), and nothing is asked twice in the game (2026-12-08). The last four words (fan, hands, mask,
      // nurse — the only word of their letter) are the BONUS pictures and are always asked.
      words: [
        { w: "water", L: "w", img: "p-water", zh: "水", no: "(4)-9" }, { w: "window", L: "w", img: "p-window", zh: "窗戶", no: "(2)-3", ask: true },
        { w: "table", L: "t", img: "p-table", zh: "桌子", no: "(6)-3", ask: true }, { w: "teeth", L: "t", img: "p-teeth", zh: "牙齒", no: "(6)-4" },
        { w: "lunchbox", L: "l", img: "p-lunchbox", zh: "便當盒", no: "(6)-5" }, { w: "light", L: "l", img: "p-light", zh: "電燈", no: "(2)-4", ask: true },
        { w: "door", L: "d", img: "p-door", zh: "門", no: "(2)-3", ask: true }, { w: "drink", L: "d", img: "p-drink", zh: "飲料", no: "(4)-9" },
        { w: "book", L: "b", img: "p-book", zh: "書", no: "(2)-10", ask: true }, { w: "brush", L: "b", img: "p-brush", zh: "牙刷", no: "(6)-4" },
        { w: "fan", L: "f", img: "p-fan", zh: "電扇", no: "(2)-4" }, { w: "hands", L: "h", img: "p-hands", zh: "雙手", no: "(3)-8" },
        { w: "mask", L: "m", img: "p-mask", zh: "口罩", no: "(6)-2" }, { w: "nurse", L: "n", img: "p-nurse", zh: "護理師", no: "(7)-2" }
      ]
    },

    /* ---------------- Gate 5 · Classroom Beat — CHANT (sing & dance) ---------------- */
    5: {
      key: "chant", title: "Classroom Beat", zh: "教室節奏派對", city: "Cairo", room: "五年級教室", color: "#ff5fa2",
      genre: "唱跳 Chant & Dance", passport: "護照 (1) 打招呼、(3) 上課中、(5) 給回饋與下課",
      teacher: "", tzh: "",
      // a chant of short classroom lines — none of them is a question of another gate (the wash / clean / brush / wake-up lines
      // of the first versions belong to gate 6's story; "Let's take a rest!" was removed on 2026-12-12 — the same booklet line
      // (5)-14 as gate 6's "Take a break."); "Great work!" was removed on 2026-12-17 (the teacher: 「小的對大的不能說辛苦你了 要換別的或刪除」 —
      // it is what a teacher says to a pupil, and the children said it to Ollie).  w = the last word of the line (lit up in the lyric); move = the dance
      lines: [
        { say: "Let's go!", w: "go", low: "run", zh: "出發囉", no: "(1)-3", move: "run" },
        { say: "That's all for today!", w: "today", low: "today", zh: "今天就到這裡", no: "(5)-20", move: "bow" },
        { say: "One minute left!", w: "left", low: "one", zh: "剩下一分鐘", no: "(5)-16", move: "clock" },
        { say: "Please be quiet!", w: "quiet", low: "quiet", zh: "請安靜", no: "(3)-5", move: "quiet" },
        { say: "Check your answers!", w: "answers", low: "check", zh: "檢查答案", no: "(5)-8", move: "check", fits: ["English"] },
        { say: "Fantastic!", w: "fantastic", low: "yeah", zh: "太精彩了", no: "(5)-2", move: "cheer" }
      ]
    },

    /* ---------------- Gate 6 · Storybook Day — STORY ---------------- */
    6: {
      key: "story", title: "Storybook Day", zh: "校園一天故事書", city: "Paris", room: "六年級教室", color: "#ffc83d",
      genre: "故事 Story", passport: "護照 (5)–(7)：一天的校園生活",
      teacher: "What do we do?", tzh: "接下來做什麼？",
      // a pop-up book of one school day; every page the child says the line of the page (t overrides the question)
      // (2026-12-12: "Time to wake up!" and "Close your eyes and rest." were removed — gate 3 already wakes up and naps with
      //  the same booklet lines (6)-7 and (6)-6; the story starts on the way to school)
      pages: [
        { w: "hurry", low: "late", img: "st-hurry", say: "Hurry up!", zh: "上學快遲到了，快一點", no: "(5)-12" },
        { w: "wash", low: "wash", img: "st-wash", say: "Wash your hands before lunch.", zh: "吃飯前先洗手", no: "(6)-1", fits: ["clean"] },
        { w: "clean", low: "clean", img: "st-clean", say: "Clean up your table.", zh: "清理餐桌", no: "(6)-3", fits: ["wash"] },
        { w: "teeth", low: "brush", img: "st-brush", say: "Brush your teeth.", zh: "吃飽了去刷牙", no: "(6)-4" },
        { w: "break", low: "play", img: "st-break", say: "Take a break.", zh: "下課休息一下", no: "(5)-14" },
        // 2026-12-08: "I'm hurt." is gate 1's line and "Goodbye!" gate 2's — here the child asks the friend, and says see you
        { w: "matter", low: "help", img: "st-hurt", t: "What do you say?", tzh: "同學受傷了，要怎麼關心他？", say: "What's the matter?", zh: "怎麼了？", no: "(7)-3", keys: [["matter"]] },
        // 低年級: "you" (See YOU next time) — "bye" is gate 2's easy word, and "goodbye" would be the same word again
        { w: "time", low: "you", img: "st-bye", t: "Class is over.", tzh: "下課了", say: "See you next time.", zh: "下次見", no: "(5)-21", keys: [["time", "see"]], fits: ["break"] }
      ],
      ending: { say: "Have a nice day!", zh: "祝你有美好的一天", no: "(5)-22" }
    }
  }
};

/* The ending of a visit has its OWN sentences (2026-12-08): none of them is a question of any gate, and none is in two gates.
   🧩 Sentence Builder (中／高年級): the one sentence of the gate — tap the word cards into order, then read it.  Gates 2 and 3
   have none since 2026-12-12: "Come in, please." was gate 1's "May I come in?" again (both (4)-14), and "Everyone, please
   have a seat." was gate 3's "Sit down!" again — the booklet has no other short line that is new to the whole game. */
window.TC_CONTENT.sentences = {
  1: [{ no: "(4)-12", s: "Is it my turn?", zh: "輪到我了嗎？", w: "turn", keys: [["turn"]] }],
  2: [],
  3: [],
  4: [{ no: "(2)-9", s: "Take out your textbooks.", alt: ["Take your textbooks out."], zh: "把課本拿出來。", w: "textbooks", // alt (the teacher, 2026-12-18): the other order is right too
        keys: [["textbooks", "textbook"]] }],
  5: [{ no: "(3)-4", s: "Please speak English.", zh: "請說英語。", w: "English", keys: [["english"]] }],
  6: [{ no: "(5)-6", s: "Remember to do your homework.", zh: "記得寫回家作業。", w: "remember", keys: [["remember"]] }]
};

/* 🎁 Mystery Box (children do not bring passports): one to three sentences per gate, one in each gift box that is opened — a
   visit opens one box, up to three when the clock leaves time, never the same sentence twice.  低年級: the box holds the easy
   word `low` instead (its picture, the letter question, the action); a box WITHOUT `low` is not opened for 低年級 (2026-12-12:
   the booklet has no further easy word that is new to the whole game, new to that gate and has an action of its own there).
   "no" is the source in the school booklet; it is never shown to children.
   2026-12-12 (the teacher: 「確認一下每一關的題目不能一樣…如果有重複直接改掉，而且題目要非常簡單」「孩子只會小冊子…裡面的英文，
   不能範圍絕對不能超過這本冊子」): removed "Hand in your homework." (gate 6's puzzle is about homework too), "I don't know the
   answer." (gate 5 says "Check your answers!"), "Are you feeling alright?" (= gate 2's "Are you okay?"), "Don't forget your
   mask." (gate 4's "Don't forget to write your name." and its mask picture); the 低年級 words that are not in the booklet
   (eat, two, afternoon, spoon, story) and the ones that repeated a word or an action (please / thank you, hi / bye, wake and
   everyone after gate 3's nap, hurry / run, eyes / picture, teeth) were replaced; later that day "Hey, what's up?" went too
   (= gate 2's own question "How are you today?"), so gate 2 has two boxes. */
window.TC_CONTENT.boxes = {
  1: [ { no: "(4)-13", text: "I don't understand.", zh: "我聽不懂。", w: "understand", low: "no", keys: [["understand"]] },
       { no: "(4)-13", text: "Could you say that again?", zh: "可以請你再說一次嗎？", w: "again", low: "day", keys: [["again"]] },
       { no: "(4)-5", text: "No, not yet.", zh: "還沒有。", w: "yet", low: "ready", keys: [["yet", "not"]] } ],
  2: [ { no: "(9)-2", text: "Yes, please.", zh: "好的，麻煩你。", w: "please", low: "please", keys: [["please", "yes"]], fits: ["sure", "okay"] },
       { no: "(5)-5", text: "No problem.", zh: "沒問題。", w: "problem", low: "rest", keys: [["problem"]] } ],
  3: [ { no: "(3)-12", text: "Please come to the front.", zh: "請到前面來。", w: "front", low: "hi", keys: [["front"]] },
       { no: "(3)-13", text: "Please go back to your seat.", zh: "請回到座位。", w: "back", low: "excellent", keys: [["back", "seat"]] },
       { no: "(3)-9", text: "Please repeat after me.", zh: "請跟我念一遍。", w: "repeat", keys: [["repeat"]] } ],
  4: [ { no: "(2)-12", text: "Please turn to the next page.", zh: "請翻到下一頁。", w: "page", low: "awesome", keys: [["page"]] },
       { no: "(5)-7", text: "Don't forget to write your name.", zh: "別忘了寫名字。", w: "name", low: "eyes", keys: [["name"]] } ],
  5: [ { no: "(3)-7", text: "Let's read together.", zh: "我們一起念。", w: "read", keys: [["read"]] },
       { no: "(4)-4", text: "I have a question.", zh: "我有問題。", w: "question", low: "break", keys: [["question"]] } ],
  6: [ { no: "(7)-3", text: "You look a little sick.", zh: "你看起來有點不舒服。", w: "sick", keys: [["sick"]] } ]
};

/* One list of "host asks → child says" lines per gate, used by the 📋 popup, the guide and the gate host cards,
   so the printed scripts always match the games.
   row = { t, tzh, say, word, low, zh, no, kind: "hello" | "q" | "extra" | "last" }
   (hello = Ollie's opening line, not a question; extra = the ending: 🧩 the word puzzle (box: false), 🎁 the three gift-box
   sentences (box: true); low = the 低年級 easy word as the child sees it, "" where 低年級 has no letter question) */
window.TC_SCRIPT = function (gate) {
  const C = window.TC_CONTENT, G = C.gates[gate], O = C.opener, rows = [];
  const LOWW = { thank: "thank you" }, lowW = (k) => (k ? LOWW[k] || k : ""); // the ACT table of js/puzzles.js shows "thank" as "thank you"
  rows.push({ kind: "hello", t: O.say, tzh: O.zh, say: "（歐力的開場白，不是題目）", word: "", low: "", zh: "孩子可以揮揮手或自己回應", no: O.no });
  const q = (r) => rows.push(Object.assign({ kind: "q" }, r, { low: lowW(r.low) }));
  if (G.key === "rescue") G.scenes.forEach((x) => q({ t: G.teacher, tzh: G.tzh, say: x.say, word: x.blank || x.w, low: x.low, zh: x.zh, no: x.no })); // word = the 高年級 blank
  if (G.key === "talk") { G.qa.forEach((x) => q({ t: x.t, tzh: x.tzh, say: x.say, word: x.w, low: x.low, zh: x.zh, no: x.no })); rows.push({ kind: "last", t: G.finale.t, tzh: G.finale.tzh, say: G.finale.say, word: G.finale.w, low: lowW(G.finale.low), zh: G.finale.zh, no: G.finale.no }); }
  if (G.key === "tpr") {
    G.actions.forEach((x) => q({ t: x.say, tzh: x.zh, say: x.say, word: x.w, zh: x.zh, no: x.no })); // 低年級 copy Ollie; 中／高年級 say the command
    rows.push({ kind: "last", t: G.quiet.say, tzh: G.quiet.zh, say: "（閉眼不動）→ " + G.wake.say, word: "", low: "", zh: "午休靜止，再突然起床", no: G.quiet.no + "、" + G.wake.no });
  }
  // the same sentence the game shows: "They're teeth." for plurals, "It's water." for uncountable words
  const itIs = (w) => /^(teeth|hands)$/.test(w) ? "They're " + w + "." : "It's " + (/^(water)$/.test(w) ? "" : /^[aeiou]/.test(w) ? "an " : "a ") + w + ".";
  // gate 4: of a monster's two pictures only the one marked `ask` gets "What is it?"; the bonus pictures (the only word of
  // their letter) are always asked. The row tells the host which two cards that monster eats.
  if (G.key === "monster") G.words.forEach((x) => {
    const pair = G.words.filter((y) => y.L === x.L), plural = /^(teeth|hands)$/.test(x.w);
    if (pair.length > 1 && !x.ask) return;
    q({ t: plural ? "What are they?" : G.teacher, tzh: plural ? "這些是什麼？" : G.tzh, say: itIs(x.w), word: x.w, low: x.w,
      zh: x.zh + (pair.length > 1 ? "（" + x.L.toUpperCase() + " 怪獸吃 " + pair.map((y) => y.w).join("、") + "）" : "（加碼題 BONUS）"), no: x.no });
  });
  if (G.key === "chant") G.lines.forEach((x) => q({ t: "Your turn!", tzh: x.zh, say: x.say, word: x.w, low: x.low, zh: x.zh, no: x.no }));
  if (G.key === "story") { G.pages.forEach((x) => q({ t: x.t || G.teacher, tzh: x.tzh || G.tzh, say: x.say, word: x.w, low: x.low, zh: x.zh, no: x.no })); rows.push({ kind: "last", t: G.ending.say, tzh: G.ending.zh, say: "（全班一起說）", word: "", low: "", zh: "故事結束，大家一起說", no: G.ending.no }); }
  (C.sentences[gate] || []).forEach((S) => rows.push({ kind: "extra", box: false, t: "Say it!", tzh: "句子拼拼看（中／高年級）：把單字排好再念", say: S.s, word: S.w, low: "", zh: "🧩 " + S.zh, no: S.no }));
  (C.boxes[gate] || []).forEach((B) => rows.push({ kind: "extra", box: true, t: "What's in the box?", tzh: "神秘禮物盒：盒子裡是哪一句？", say: B.text, word: B.w, low: lowW(B.low), zh: "🎁 " + B.zh, no: B.no }));
  return rows;
};
