/* The Word question bank for 低年級 and 中年級 (the teacher, 2026-11-26: for 怡伶老師's lessons, so that the children can say the
   lines in front of the parents on the day). Built from the same data as the games (js/content.js, via practice.html), and
   it describes each gate the way the game code runs it (rounds per gate, who speaks first, what 低年級 do in gate 3 …),
   so check this file again whenever a game's flow changes.
   usage: node tools/practice_docx.js <baseUrl of english-quest, e.g. http://localhost:8767> <out.docx>   (needs a static server) */
const { chromium } = require("playwright"), fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, HeadingLevel, BorderStyle,
  LevelFormat, Header, Footer, PageNumber, PageBreak, ExternalHyperlink } = require("docx");
const [base, out] = [process.argv[2] || "http://localhost:8767", process.argv[3] || "題庫.docx"];
const LINK = "https://imacipadtw-lang.github.io/123456/english-quest/practice.html";

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto(base + "/practice.html"); await p.waitForTimeout(800);
  const D = await p.evaluate(() => {
    const C = TC_CONTENT, low = (w) => TC.lowAction(w);
    // 🧩 Sentence Builder = the gate's OWN puzzle sentence (中／高年級); 🎁 Mystery Box = the gate's OWN three box sentences
    // (js/content.js, 2026-12-08: none of them is a question of any gate)
    const pool = (g) => (C.sentences[g] || []).map((x) => ({ text: x.s, zh: x.zh, w: x.w, lowKey: x.w, no: x.no, box: false, order: true }))
      .concat(((C.boxes || {})[g] || []).map((x) => ({ text: x.text, zh: x.zh, w: x.w, lowKey: x.low || x.w, hasLow: !!x.low, no: x.no, box: true, order: false })))
      .map((o) => Object.assign(o, { low: low(o.lowKey).w, lowzh: low(o.lowKey).zh }));
    // gate 4: only letters with two or more words get a monster (g4-monster.js eligibleLetters); of a monster's two pictures the
    // one marked `ask` gets the question (the other is only fed); the words whose letter has no monster are wrong-choice cards
    // in the monster rounds and the BONUS pictures (bonusPictures)
    const n4 = {}; C.gates[4].words.forEach((w) => (n4[w.L] = (n4[w.L] || 0) + 1));
    return {
      chapters: window.TC_PRACTICE.chapters.map((ch) => ({ id: ch.id, title: ch.title, desc: ch.desc,
        items: ch.items.map((it) => { const lo = window.TC_PRACTICE.low(it); return { id: it.id, kind: it.kind, extra: it.extra || "", lv: it.lv || null, noAbc: !!it.noAbc, no: it.no || "", q: it.q, qzh: it.qzh, a: it.a, azh: it.azh, sit: it.sit, low: lo.w, lowzh: lo.zh }; }) })),
      pool: { 1: pool(1), 2: pool(2), 3: pool(3), 4: pool(4), 5: pool(5), 6: pool(6) },
      g4ask: C.gates[4].words.filter((w) => n4[w.L] >= 2 && w.ask).map((w) => w.w),
      g4fed: C.gates[4].words.filter((w) => n4[w.L] >= 2 && !w.ask).map((w) => w.w),
      size: { 1: C.gates[1].scenes.length, 2: C.gates[2].qa.length, 3: C.gates[3].actions.length, 5: C.gates[5].lines.length, 6: C.gates[6].pages.length },
      q2: new Set(C.gates[2].qa.map((x) => x.t)).size, // gate 2: every row has its own question
      g4bonus: C.gates[4].words.filter((w) => n4[w.L] < 2).map((w) => w.w),
      quiet: C.gates[3].quiet.say, wake: C.gates[3].wake.say
    };
  });
  await b.close();
  const CH = D.chapters, S = D.size;

  /* ---------- look ---------- */
  const ZH = "Microsoft JhengHei", EN = "Arial", NAVY = "1F3A6E", GOLD = "B8860B", PAGE_W = 11906, M = 1134, W = PAGE_W - 2 * M; // A4, 2 cm margins
  const t = (text, o = {}) => new TextRun({ text, font: { ascii: o.en ? EN : ZH, hAnsi: o.en ? EN : ZH, eastAsia: ZH }, size: o.size || 22, bold: o.bold, color: o.color, italics: o.it });
  const para = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], spacing: { before: o.before || 0, after: o.after == null ? 80 : o.after, line: 300 }, alignment: o.align, keepNext: o.keepNext, numbering: o.bullet ? { reference: "dots", level: 0 } : undefined });
  const border = { style: BorderStyle.SINGLE, size: 4, color: "9AA6C8" }, borders = { top: border, bottom: border, left: border, right: border };
  const cell = (children, width, o = {}) => new TableCell({ width: { size: width, type: WidthType.DXA }, borders, margins: { top: 60, bottom: 60, left: 90, right: 90 },
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: "auto" } : undefined, children: (Array.isArray(children) ? children : [children]).map((c) => (c instanceof Paragraph ? c : para(c, { after: 20 }))) });
  const table = (cols, head, rows) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cols,
    rows: [new TableRow({ tableHeader: true, children: head.map((hd, i) => cell(t(hd, { bold: true, size: 20, color: "FFFFFF" }), cols[i], { fill: NAVY })) })]
      .concat(rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, cols[i], { fill: ri % 2 ? "F4F6FB" : undefined })) }))) });
  const en = (s, size = 24) => t(s, { en: true, bold: true, size });
  const zhSmall = (s) => t(s, { size: 19, color: "555555" });
  const two = (enText, zhText, size) => [para(en(enText, size), { after: 10 }), para(zhSmall(zhText || ""), { after: 10 })];
  const H1 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t(s, { size: 34, bold: true, color: NAVY })], spacing: { before: 120, after: 120 }, keepNext: true });
  const H2 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(s, { size: 27, bold: true, color: NAVY })], spacing: { before: 280, after: 60 }, keepNext: true });
  const note = (s) => para(t(s, { size: 20, color: "555555" }), { keepNext: true });
  const day = (s) => para([t("當天：", { size: 20, bold: true, color: GOLD }), t(s, { size: 20, color: "333333" })], { keepNext: true });
  const ref = (no) => t(no || "—", { en: true, size: 19, color: "555555" });
  const num = (n) => t(String(n), { en: true });
  const pair = (L) => para(en(L.toUpperCase() + "  ↔  " + L.toLowerCase(), 28));
  const gOf = (ch) => (/^g\d$/.test(ch.id) ? +ch.id.slice(1) : 0);

  /* what happens at each gate on the day, per level (from the game code). A gate is ONE group's visit of 30 SECONDS since
     2026-12-16 (the teacher: 「改成每關30秒」「無論如何30秒就出現刮刮卡」「把最精華有趣互動動畫精彩的畫面留下來」; TC.pace.short
     in js/core.js): no opening line, the gate's own questions in a new order — at least one, one more only while most of a
     question still fits — then the gate's finale while there is time; at 0:00 the scratch card comes whatever is on the screen.
     No word puzzle, gift box or review game (those come with a longer clock of ⚙ 每關時間, such as 6 分鐘). Simulated
     (2026-12-16, a robot, not children): a fast group 1–2 questions, an ordinary or slow one 1; 低年級 gate 3 three actions. */
  const CLOCK = "一組一關 30 秒，倒數到 0 就出刮刮卡：";
  const SIX = "（⚙ 每關時間改成 6 分鐘時：每一題各出一次，時間夠就全部出完。）";
  const DAY2 = { hi: "⚙ 每關時間改成 6 分鐘時，每一關一開始歐力會說這一句；30 秒的回合沒有這一句。這不是題目：孩子揮揮手就可以。",
    g1: `${CLOCK}從這 ${S[1]} 題隨機出 2 題（第 2 題來不及答完，到 0 一樣出刮刮卡），答得快、時間還夠就再出下一題；每一組抽到的不一樣，所以整份都要練。時間夠的話最後是派對和拍手。${SIX}`,
    g2: `${CLOCK}從第 1–${S[2]} 題隨機問 2 題（第 2 題來不及答完，到 0 一樣出刮刮卡），答得快、時間還夠就再問下一題；第 ${S[2] + 1} 題（壓軸題）也是時間夠才有。${SIX}`,
    g3: `${CLOCK}從第 1–${S[3]} 題隨機出 2 題（答得快、時間還夠就再出下一題）：孩子用英文下指令，歐力照著做。接著是午休：歐力說完第 ${S[3] + 1} 題就睡著了，時間夠的話孩子說第 ${S[3] + 2} 題把他叫醒（不夠就由鬧鐘叫醒）。${SIX}`,
    g4: `${CLOCK}先出 1 隻怪獸（一隻連餵食帶回答要十幾到二十幾秒），再出 1 題加碼題（圖片直接出現），答得快、時間還夠再輪流出下一隻怪獸、下一題加碼題：怪獸說「我只吃 /W/ 開頭的東西」，孩子從圖卡中點出 2 個這個字母開頭的東西餵牠，再回答其中一個是什麼（下表第 1–${D.g4ask.length} 題；每隻怪獸固定問這一個，另一個 ${D.g4fed.join("、")} 只餵不問）。加碼題（第 ${D.g4ask.length + 1}–${D.g4ask.length + D.g4bonus.length} 題，圖片直接出現，孩子回答它是什麼）30 秒的回合裡接在每隻怪獸後面；⚙ 改成 6 分鐘時排在三隻怪獸之後。`,
    g5: `${CLOCK}從這 ${S[5]} 句隨機出 2 句（答得快、時間還夠就再出下一句）。中年級：孩子先唸，然後大家跟歐力一起唸、跟著節奏跳；時間夠的話最後是大合唱，把唸過的句子再一起唸一遍。${SIX}`,
    g6: `${CLOCK}故事從第 1 頁開始（一定有），答得快、時間還夠就接著翻下一頁；時間不夠時中間的頁會跳過，最後一頁也是時間夠才有；時間夠的話最後歐力說 Have a nice day!，大家可以一起說。（⚙ 每關時間改成 6 分鐘時：${S[6]} 頁依序出現，時間不夠時中間幾頁會跳過。）`,
    final: "六關都過了，到終點登機門。" };
  const DAY1 = { hi: "⚙ 每關時間改成 6 分鐘時，每一關一開始歐力會說這一句；30 秒的回合沒有這一句。這不是題目（不用配對字母）：孩子揮揮手就可以。",
    g1: `${CLOCK}從這 ${S[1]} 題隨機出 2 題（第 2 題來不及答完，到 0 一樣出刮刮卡），答得快、時間還夠就再出下一題；每一組抽到的不一樣，所以整份都要練。${SIX}`,
    g2: `${CLOCK}從第 1–${S[2]} 題隨機問 2 題（第 2 題來不及答完，到 0 一樣出刮刮卡），答得快、時間還夠就再問下一題；第 ${S[2] + 1} 題也是時間夠才有。${SIX}`,
    g3: `低年級這一關是「歐力說」：不用配對字母。歐力說一句（例如 Stand up!）並做動作，大家跟著做。${CLOCK}從第 1–${S[3]} 題隨機出：大家跟著做完、關主老師按 ✓ 就換下一句（沒人按，每句 6 秒後自己往下），所以 30 秒裡大約 2–6 句；時間夠的話最後是午休：閉上眼睛不動，歐力會自己大喊 Wake up, everyone! 起床。${SIX}`,
    g4: `${CLOCK}先出 1 隻怪獸（一隻連餵食帶回答要十幾到二十幾秒），再出 1 題加碼題（圖片直接出現），答得快、時間還夠再輪流出下一隻怪獸、下一題加碼題：怪獸只吃某個字母開頭的東西，孩子點圖卡餵牠，每吃一個，歐力就說出它的英文；吃完再用其中一個字做字母配對和動作（下表第 1–${D.g4ask.length} 個，每隻怪獸固定是這一個）。加碼題（第 ${D.g4ask.length + 1}–${D.g4ask.length + D.g4bonus.length} 個，圖片直接出現，做字母配對和動作）30 秒的回合裡接在每隻怪獸後面；⚙ 改成 6 分鐘時排在三隻怪獸之後。`,
    g5: `${CLOCK}從這 ${S[5]} 句隨機出 2 句（時間還夠就再出下一句）。孩子先做字母配對＋動作，然後大家跟歐力一起跟著節奏唸、跳舞（⚙ 改成 6 分鐘時是歐力先唸、大家跳舞，然後才輪到孩子）；時間夠的話最後是大合唱。${SIX}`,
    g6: `${CLOCK}故事從第 1 頁開始（一定有），時間還夠就接著翻下一頁；時間不夠時中間的頁會跳過，最後一頁也是時間夠才有；時間夠的話最後歐力說 Have a nice day!，大家可以一起說、揮揮手。（⚙ 每關時間改成 6 分鐘時：${S[6]} 頁依序出現，時間不夠時中間幾頁會跳過。）`,
    final: "六關都過了，到終點登機門。" };

  /* ---------- the opening page ---------- */
  const body = [];
  body.push(new Paragraph({ children: [t("運動會英語闖關　題庫", { size: 44, bold: true, color: NAVY })], spacing: { after: 60 } }));
  body.push(para(t("低年級・中年級　課堂練習用", { size: 28, bold: true, color: GOLD }), { after: 60 }));
  body.push(para(t("南投縣草屯鎮土城國民小學　運動會英語日（115 年 12 月 19 日）", { size: 21, color: "555555" }), { after: 200 }));
  body.push(H2("校長的期待"));
  body.push(para(t("運動會當天，孩子要在家長面前自己把英文唸出來。這份題庫收錄六關會出現的每一句，請在課堂上先讓孩子練熟。"), { after: 120 }));
  body.push(H2("當天怎麼進行"));
  const bullet = (runs) => body.push(para(runs, { bullet: true }));
  bullet([t("一組一關 30 秒", { bold: true }), t("（115 年 12 月 16 日起）：一組孩子一起進教室，螢幕右上角從 0:30 倒數。歐力（大螢幕上的機器貓頭鷹）直接出這一關的題目：至少兩題（第 2 題來不及答完，到 0 一樣出刮刮卡），答得快、時間還夠就再出下一題，再來是這一關的結尾動畫（時間夠才有）。題目是隨機抽的，每一組都不一樣，所以整份都要練。倒數到 0，不管做到哪裡都出刮刮卡。")]);
  bullet([t("孩子先說", { bold: true }), t("：歐力只問問題，不會先唸答案；關主老師需要時才按「🔊 聽示範」。課堂練習時也請讓孩子先說，說不出來再給示範。")]);
  bullet([t("中年級：", { bold: true }), t("畫面上整句都看得到，孩子看著唸出來，不用填空。")]);
  bullet([t("低年級：", { bold: true }), t("不用說句子。歐力說 "), en("Find the small letter!", 22), t("（或 "), en("Find the big letter!", 22), t("），孩子從三個字母中點出對的那一個；接著歐力說一個單字並做動作，孩子跟著說、跟著做。第 3 關例外，見第二部分。")]);
  bullet([t("⚙ 改成 6 分鐘時", { bold: true }), t("（關主老師可以在 ⚙「每關時間」改；12 月 8 日到 15 日是這樣）：每一關一開始歐力會說 "), en("Hi, everyone!", 22), t(" 跟大家打招呼（不是題目，孩子揮揮手就可以）；題目各出一次，答得慢的組少出幾題（至少 4 題）。拿點數之前還有 "), t("🎁 神秘禮物盒", { bold: true }), t("（三個盒子選一個打開，中年級唸出裡面的句子，低年級是一個單字；時間夠會多開一、兩個；第 6 關低年級沒有禮物盒）；第 1、4、5、6 關中年級時間夠的話另外還有 "), t("🧩 句子拼拼看", { bold: true }), t("（把字卡排成一句再唸）。都做完還有時間，就玩這一關的 "), t("複習小遊戲", { bold: true }), t("，玩到時間快到：🎧 聽歐力說，從三張卡片點出對的；🧩 排句子、🙌 跟歐力做動作（中年級）；🔤 找大小寫（低年級，是這一關沒考的字母）。用的都是這一關表上的句子和單字，不是新題目。30 秒的回合沒有這些。")]);
  bullet([t("題目不重複", { bold: true }), t("：每一句只在一個地方出現（某一關的題目、句子拼拼看或禮物盒），同一句不會在兩關都考，意思一樣的兩句也只留一句；低年級的單字也都不一樣，同一關裡不會出現兩次同一個字母。")]);
  bullet([t("題目全部來自《校園生活英語》護照，表格最右欄是護照的「單元-句號」，例如 (4)-7。終點的 We are friends! 不在護照裡。")]);
  body.push(H2("線上練習本（可以聽聲音跟讀）"));
  body.push(para([new ExternalHyperlink({ link: LINK, children: [new TextRun({ text: LINK, style: "Hyperlink", font: EN, size: 20 })] })], { after: 40 }));
  body.push(note("每一句都可以按 🔊 聽男生或女生的聲音（ElevenLabs 的 AI 語音，不是真人錄音），也有 1 分鐘的聽力小測驗。網頁上的圖和當天大螢幕上的不一樣，當天還有驚喜。"));
  body.push(H2("建議練法（每關約 5 分鐘）"));
  ["老師唸「歐力問」那一句（或播網頁上的 🔊）。", "孩子自己說「孩子說」那一句；說不出來再給示範，再請他說一次。", "全班一起說一次，再請 2～3 位孩子單獨說，練習在大家面前開口。"]
    .forEach((s) => bullet(t(s)));

  /* ---------- 中年級 ---------- */
  body.push(new Paragraph({ children: [new PageBreak()] }));
  body.push(H1("一、中年級（3–4 年級）：看整句唸出來"));
  body.push(note("每一關的題目都在下面。「孩子說」那一欄請練到能自己唸出來。"));
  const cols = [620, 2150, 3016, 3016, 800];
  CH.forEach((ch) => {
    const g = gOf(ch);
    body.push(H2(ch.title)); body.push(day(DAY2[ch.id] || ""));
    let main = ch.items.filter((it) => !it.extra && it.kind !== "order");
    if (g === 4) main = main.slice().sort((a, b2) => (D.g4ask.includes(b2.id) ? 1 : 0) - (D.g4ask.includes(a.id) ? 1 : 0)); // the askable ones first
    const rows = main.map((it, i) => {
      if (it.id === "hi") return [num(i + 1), t(it.sit || "每一關一開始"), two(it.q, "歐力說", 21), [para(t("（不用回答）", { bold: true }), { after: 10 }), para(zhSmall("這不是題目，揮揮手就可以"), { after: 10 })], ref(it.no)];
      if (it.kind === "listen") return [num(i + 1), t("午休時間到了。"), two(it.q, "歐力說", 20), [para(t("（不用說話）", { bold: true }), { after: 10 }), para(zhSmall("歐力說完就睡著了，下一題把他叫醒"), { after: 10 })], ref(it.no)];
      if (it.id === "ending") return [num(i + 1), t(it.sit), para(t("歐力說，大家一起說：")), two(it.a, it.azh, 25), ref(it.no)];
      const off = g === 4 && !D.g4ask.includes(it.id);
      return [num(i + 1), t((off ? "（加碼題）" : "") + (it.sit || "")), it.q ? two(it.q, it.qzh, 21) : para(t(it.qzh || "")), two(it.a, it.azh, 25), ref(it.no)];
    });
    body.push(table(cols, ["題", "情境", "歐力問", "孩子說", "護照"], rows));
    if (g) {
      const nb = D.pool[g].filter((o) => o.box).length, np = D.pool[g].filter((o) => o.order).length, CN = ["", "一", "兩", "三", "四"];
      body.push(para(t("⚙ 每關時間改成 6 分鐘時才有的活動（30 秒的回合沒有；有沒有也看時間）：" + (np ? "🧩 句子拼拼看是有 🧩 的那一句；" : "") + "🎁 神秘禮物盒是有 🎁 的" + (nb > 1 ? CN[nb] + "句，孩子選一個盒子打開（時間夠會開到 " + nb + " 個）" : "那一句，孩子打開一個盒子") + "。" + (nb + np > 1 ? "這" + CN[nb + np] + "句" : "這一句") + "不是任何一關的題目。", { size: 20, color: "555555" }), { before: 120, keepNext: true }));
      body.push(table([620, 5182, 2000, 1000, 800], ["", "孩子說", "意思", "會出現在", "護照"],
        D.pool[g].map((o, i) => [num(i + 1), para(en(o.text, 25)), t(o.zh), t([o.box ? "🎁" : "", o.order ? "🧩" : ""].join(" ").trim()), ref(o.no)])));
    }
  });

  /* ---------- 低年級 ---------- */
  body.push(new Paragraph({ children: [new PageBreak()] }));
  body.push(H1("二、低年級（1–2 年級）：大小寫字母＋聽單字做動作"));
  body.push(note("低年級不用說句子。每一題有兩步：① 歐力說 Find the small letter!（或 Find the big letter!），孩子從三個字母中點出它的小寫（或大寫）；② 歐力說一個單字並做動作，孩子跟著說、跟著做。當天先出現大寫還是小寫是隨機的（L 和 I 一定先出現大寫，因為小寫 l 和大寫 I 長得很像），兩種都要練。"));
  const lcols = [620, 2700, 1700, 1900, 2682];
  CH.forEach((ch) => {
    const g = gOf(ch);
    let items = ch.items.filter((it) => !it.extra && it.kind !== "order");
    if (g === 4) items = items.slice().sort((a, b2) => (D.g4ask.includes(b2.id) ? 1 : 0) - (D.g4ask.includes(a.id) ? 1 : 0)); // the monsters' words first, then the bonus pictures
    body.push(H2(ch.title)); body.push(day(DAY1[ch.id] || ""));
    const rows = items.map((it, i) => {
      const L = it.low.charAt(0), n = i + 1;
      if (it.id === "hi") return [num(n), t(it.sit || "每一關一開始"), para(t("（不用配對）")), two(it.q, "歐力說的話", 22), t("揮揮手，跟歐力打招呼！（不是題目）")];
      if (g === 3 && it.kind === "listen") return [num(n), t("午休時間到了。"), para(t("（不用配對）")), two(D.quiet, "歐力說的話", 19), t("閉上眼睛，安靜不動，等歐力大喊起床。")];
      if (g === 3 && it.id === "wake") return [num(n), t("午休結束。"), para(t("（不用配對）")), two(D.wake, "歐力自己大喊", 22), t("張開眼睛，伸個大懶腰！")];
      if (g === 3) return [num(n), t(it.sit || ""), para(t("（不用配對）")), two(it.a, "歐力說的話", 22), t("跟著歐力做：" + it.lowzh)];
      if (it.id === "ending") return [num(n), t(it.sit), para(t("（不用配對）")), two(it.a, "歐力說的話", 22), t("跟著歐力一起說，揮揮手！")];
      return [num(n), t((g === 4 && !D.g4ask.includes(it.id) ? "（加碼題）" : "") + (it.sit || "")), pair(L), two(it.low, "", 26), t(it.lowzh)];
    });
    body.push(table(lcols, ["題", "情境", "大小寫配對", g === 3 ? "歐力說" : "歐力說的單字", "一起做的動作"], rows));
    if (g) {
      // 低年級 opens only the boxes that have an easy word (js/content.js `low`; js/puzzles.js TC.boxPool)
      const seen = new Set(), box = D.pool[g].filter((o) => o.box && o.hasLow && !seen.has(o.low) && seen.add(o.low)); // (低年級 has no word puzzle)
      if (!box.length) body.push(para(t("🎁 神秘禮物盒：這一關低年級沒有禮物盒（⚙ 改成 6 分鐘時：題目說完，時間還有就玩複習小遊戲，再刮刮卡、蓋章）。", { size: 20, color: "555555" }), { before: 120 }));
      else {
        body.push(para(t("🎁 神秘禮物盒（⚙ 每關時間改成 6 分鐘時才有，30 秒的回合沒有）：過關前選一個盒子打開，裡面是下面" + (box.length > 1 ? "其中一個字" : "這個字") + "（先配對字母，再跟歐力說、做動作）" + (box.length > 1 ? "；時間夠會開到 " + box.length + " 個，每一盒的字都不一樣。" : "。"), { size: 20, color: "555555" }), { before: 120, keepNext: true }));
        body.push(table([620, 2700, 1700, 1900, 2682], ["", "", "大小寫配對", "盒子裡的字", "一起做的動作"], box.map((o, i) => [num(i + 1), t("🎁 神秘禮物盒"), pair(o.low.charAt(0)), two(o.low, "", 26), t(o.lowzh)])));
      }
    }
  });
  body.push(para(t("依 115 年 12 月 17 日的闖關內容整理（每關 30 秒、題目隨機抽、不重複、只用小冊子的英文）；題目若有更動，會再更新這份題庫。", { size: 18, color: "777777" }), { before: 240 }));

  const doc = new Document({
    creator: "土城國小英語闖關", title: "運動會英語闖關 題庫（低年級・中年級）",
    styles: { default: { document: { run: { font: ZH, size: 22 } } },
      paragraphStyles: [{ id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: ZH, size: 34, bold: true, color: NAVY }, paragraph: { spacing: { before: 120, after: 120 }, keepNext: true, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: ZH, size: 27, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 60 }, keepNext: true, outlineLevel: 1 } }] },
    numbering: { config: [{ reference: "dots", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 260 } } } }] }] },
    sections: [{ properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: M, bottom: M, left: M, right: M } } },
      headers: { default: new Header({ children: [para(t("土城國小　運動會英語闖關題庫（低年級・中年級）", { size: 17, color: "888888" }), { align: AlignmentType.RIGHT })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "888888" })] })] }) },
      children: body }]
  });
  fs.writeFileSync(out, await Packer.toBuffer(doc));
  console.log("written " + out + " (" + CH.reduce((s, c) => s + c.items.length, 0) + " items; gate-4 askable: " + D.g4ask.join(",") + ")");
})();
