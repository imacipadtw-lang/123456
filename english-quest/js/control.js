/* Final Gate + Mission Control: the six gate badges light up, the child says the final line and gets a certificate; live board for
   parents.  (The FRIEND secret letters and their decoder were removed on 2026-12-04 — the teacher: on the big screen everybody
   sees the answer, so it has no use.) */
(function () {
  { const e = document.querySelector(".gate-badge .emb"); if (e) e.remove(); const b = document.createElement("div"); b.className = "big-emb big-emb-plain"; b.innerHTML = '<img src="' + ((window.TC_SCHOOL && TC_SCHOOL.emblem) || "") + '" alt="土城國小校徽">'; /* the address comes from content.js: the classroom edition puts the picture itself there */ document.body.append(b); }
  "use strict";
  const { h, $, sleep } = TC;
  TC.gate = 7;
  const GATES = [1, 2, 3, 4, 5, 6].map((g) => Object.assign({ n: g }, TC_CONTENT.gates[g]));
  TC.setAIPill();

  /* ---------- route map ---------- */
  function drawRoute() {
    const pts = [[60, 150]].concat(GATES.map((g, i) => [190 + i * 150, i % 2 ? 175 : 70])).concat([[1140, 120]]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ");
    $("#route").innerHTML = `<svg viewBox="0 0 1200 270" xmlns="http://www.w3.org/2000/svg">
      <path d="${d}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-dasharray="14 12"/>
      <g font-family="Fredoka,sans-serif" font-weight="700" text-anchor="middle">
        <circle cx="60" cy="150" r="34" fill="#2ee6b6"/><text x="60" y="158" font-size="22" fill="#0a1633">TPE</text><text x="60" y="210" font-size="20" fill="#fff">START</text>
        ${GATES.map((g, i) => { const [x, y] = pts[i + 1]; return `<circle cx="${x}" cy="${y}" r="40" fill="${g.color}"/><text x="${x}" y="${y + 9}" font-size="28" fill="#0a1633">${g.n}</text><text x="${x}" y="${y + 70}" font-size="21" fill="#fff">${g.city}</text>`; }).join("")}
        <circle cx="1140" cy="120" r="44" fill="#ffc83d"/><text x="1140" y="130" font-size="32">🏁</text><text x="1140" y="196" font-size="20" fill="#fff">GOAL</text>
      </g>
      <text id="plane" font-size="48" x="0" y="0">✈️<animateMotion dur="14s" repeatCount="indefinite" rotate="auto" path="${d}"/></text>
    </svg>`;
  }
  drawRoute();
  $("#bbO").innerHTML = TC.ollieSVG();

  /* ---------- live stats (Google Sheet sync if set, otherwise this device's log) ---------- */
  function localState() {
    let log = []; try { log = JSON.parse(localStorage.getItem("tc_log")) || []; } catch (e) {}
    const kids = {}; let lines = 0;
    log.forEach((r) => {
      if (r.type === "line") lines++;
      if (!r.kid) return;
      const k = (kids[r.kid] = kids[r.kid] || { name: r.name, grade: r.grade, gates: [], final: false });
      if (r.type === "complete" && r.gate >= 1 && r.gate <= 6 && !k.gates.includes(+r.gate)) k.gates.push(+r.gate);
      if (r.type === "final") k.final = true;
    });
    return { kids, lines };
  }
  let state = localState(), srcText = "";
  async function refresh() {
    if (TC.cfg.syncUrl) {
      try {
        const u = TC.cfg.syncUrl + (TC.cfg.syncUrl.includes("?") ? "&" : "?") + "action=state&t=" + Date.now();
        state = await (await fetch(u)).json(); srcText = "資料來源：Google 試算表即時同步 · " + new Date().toLocaleTimeString();
      } catch (e) { state = localState(); srcText = "⚠ 同步讀取失敗，暫時顯示本機紀錄"; }
    } else { state = localState(); srcText = "資料來源：這台電腦的紀錄（在 ⚙ 設定同步網址即可匯整 6 間教室）"; }
    render();
  }
  function render() {
    const kids = Object.entries(state.kids || {});
    $("#sKids").textContent = kids.filter(([, k]) => k.final).length;
    $("#sLines").textContent = state.lines || 0;
    $("#sStamps").textContent = kids.reduce((a, [, k]) => a + (k.final ? 6 : (k.gates || []).length), 0);
    const stamps = +$("#sStamps").textContent, total = Math.max(1, Object.keys(TC.roster()).length || 28) * 6;
    $("#bbKids").textContent = $("#sKids").textContent; $("#bbLines").textContent = $("#sLines").textContent; $("#bbStamps").textContent = stamps;
    $("#bbBar").style.width = Math.min(100, (stamps / total) * 100) + "%";
    const b = $("#board"); b.innerHTML = "";
    kids.sort((a, z) => a[0].localeCompare(z[0])).forEach(([id, k]) => {
      const col = TC.mkKid(id, k.name || id, +k.grade || 3).color;
      const EMB = { 1: "kart", 2: "rainbow", 3: "mystegg", 4: "mic", 5: "gift", 6: "trophy" };
      const done = k.final ? [1, 2, 3, 4, 5, 6] : (k.gates || []);
      const dots = h("div", { class: "dots" }, ...GATES.map((g) => done.includes(g.n) ? Object.assign(TC.badgeEl(g.n, "emb"), { title: g.city }) : h("i", { title: g.city })));
      b.append(h("div", { class: "kc" + (k.final ? " fin" : "") }, h("div", { class: "av", style: `background:${col}` }, (k.name || "?")[0]), h("div", {}, h("b", {}, `${id} ${k.name || ""} ${k.final ? "🏆" : ""}`), dots)));
    });
    if (!kids.length) b.append(h("div", { class: "zh", style: "font-size:2rem;color:var(--ink2)" }, "還沒有資料。孩子完成關卡後會出現在這裡。"));
    $("#boardSrc").textContent = srcText;
  }
  refresh(); setInterval(refresh, 5000);
  document.querySelectorAll(".tabs button").forEach((bt) => bt.onclick = () => {
    document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === bt));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("hidden", v.id !== bt.dataset.v));
  });

  /* ---------- the finish ---------- */
  let busy = false;
  TC.onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!busy) startFinal(); else TC.teacherOK(); }
    else if (e.key === "Escape") reset();
  };
  async function startFinal() {
    TC.ac();
    if (busy) return;
    const kid = { id: "p" + Date.now().toString(36), name: "", level: TC.cfg.level, grade: [0, 2, 4, 6][TC.cfg.level], color: "#ffc83d" };
    busy = true; TC.kid = kid; TC.stats = { lines: 0, stars: 0, turns: 0 };
    $("#kidChip").classList.remove("hidden"); $("#kAv").textContent = "★"; $("#kAv").style.background = kid.color; $("#kName").textContent = "PLAYER";
    if (TC.cfg.listen) await TC.Mic.init();
    document.body.classList.add("playing");
    $("#attract").classList.add("hidden"); $("#fin").classList.remove("hidden"); document.body.classList.add("finale");
    // the six gates the child has been through: their badges light up one by one
    const fb = $("#finBadges"); fb.innerHTML = "";
    const cells = GATES.map((g) => h("div", { class: "fb", title: g.city }, TC.badgeEl(g.n, "emb")));
    cells.forEach((c) => fb.append(c));
    TC.sfx("fanfare"); const hello = TC.speak("Hello!");
    for (const c of cells) { await sleep(280); if (!busy) return; c.classList.add("on"); TC.sfx("coin"); }
    TC.confetti(200); TC.sfx("levelup");
    await hello; await sleep(700);
    if (!busy) return;
    const F = TC_CONTENT.finalLine;
    await TC.ask({ teacher: "Who are we? We are…", tzh: "我們是什麼？", say: F.say, keys: F.keys, word: "friend", zh: "我們是好朋友！" });
    TC.hideTalk();
    if (!busy) return;
    TC.log({ type: "final" });
    await certificate(kid);
    reset();
  }

  /** 3-2-1 smile! — a webcam photo for the certificate (kept on this computer only) */
  async function takePhoto() {
    let st = null;
    try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 } } }); } catch (e) { return null; }
    const v = h("video", { playsinline: "", muted: "", style: "width:62vh;height:62vh;object-fit:cover;border-radius:50%;border:1.2vh solid #ffc83d;transform:scaleX(-1);box-shadow:0 0 6vh rgba(255,200,61,.6)" });
    const num = h("div", { style: "font-size:16vh;font-weight:700;color:#ffc83d;text-shadow:0 1vh 0 rgba(0,0,0,.3)" }, "3");
    const ov = h("div", { class: "overlay" }, h("div", { class: "zh", style: "font-size:4rem;font-weight:700" }, "📸 Smile! 笑一個！"), v, num);
    document.body.append(ov); v.srcObject = st; try { await v.play(); } catch (e) {}
    for (const n of ["3", "2", "1"]) { num.textContent = n; TC.sfx("tick"); await sleep(800); }
    num.textContent = "😁"; TC.sfx("click");
    const c = document.createElement("canvas"); c.width = c.height = 600; const x = c.getContext("2d");
    const s = Math.min(v.videoWidth, v.videoHeight) || 600; x.translate(600, 0); x.scale(-1, 1);
    try { x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 600, 600); } catch (e) {}
    st.getTracks().forEach((t) => t.stop());
    ov.animate([{ background: "rgba(255,255,255,1)" }, { background: "rgba(5,10,25,.72)" }], { duration: 400 });
    await sleep(500); ov.remove();
    return c.toDataURL("image/jpeg", 0.85);
  }
  async function certificate(kid) {
    const d = new Date(), date = `${d.getFullYear()} / ${d.getMonth() + 1} / ${d.getDate()}`;
    const photo = await takePhoto();
    const next = h("button", { class: "big-btn go" }, "NEXT ▶");
    const ptsLine = h("b", { class: "pts-line" }, "\u00a0");
    const bonusBox = h("div", { class: "pz-box" }, h("b", {}, "＋🍪"), h("span", { class: "zh" }, TC.PRIZE_RULE[1]));
    const BONUS = TC.PRIZE_BONUS; // 80 points or more = one more snack (the teacher, 2026-12-11; until then more than 100)
    // the teacher (or the child) taps the total of the six stickers: the certificate fills it in and shows the prize
    const pick = h("div", { class: "pts-pick zh" }, h("span", {}, "貼紙合計幾點？"), ...[60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180].map((n) => h("button", { type: "button", "data-n": n, onclick: (e) => {
      TC.ac(); ptsLine.textContent = String(n); ptsLine.classList.add("set"); bonusBox.classList.toggle("on", n >= BONUS); bonusBox.classList.toggle("off", n < BONUS);
      pick.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === e.currentTarget)); TC.sfx(n >= BONUS ? "fanfare" : "coin"); if (n >= BONUS) TC.confetti(160);
    } }, String(n))));
    const ov = h("div", { class: "overlay" },
      h("div", { class: "cert" },
        h("div", { class: "ow", html: TC.ollieSVG() }),
        photo ? h("img", { class: "ph", src: photo, alt: "" }) : h("div", { class: "ph ph-o", html: TC.ollieSVG() }),
        h("img", { class: "cert-emb", src: (window.TC_SCHOOL && TC_SCHOOL.emblem) || "", alt: "土城國小校徽" }),
        h("div", { class: "k1" }, "南投縣草屯鎮土城國民小學 · TUCHENG ELEMENTARY SCHOOL · ENGLISH DAY"),
        h("h1", {}, "World English Traveler"),
        h("div", { class: "zh sub" }, "環遊世界英語小達人"),
        h("p", { class: "k2" }, "This certificate is proudly presented to　", h("span", { class: "zh" }, "茲頒發給")),
        h("div", { class: "nm nm-line" }, "\u00a0"),
        h("p", { class: "why" }, "for speaking English at all six gates!"),
        h("p", { class: "zh why" }, "勇敢開口說英文，完成六關挑戰！"),
        h("div", { class: "st" }, ...GATES.map((g) => h("div", { class: "cg", style: `--c:${g.color}` }, TC.badgeEl(g.n, "cb"), h("b", {}, g.city)))),
        h("p", { class: "motto" }, "“We are friends!”"),
        // prizes (the teacher, 2026-12-11): gates 1–6 cleared = a snack (零食) and a drink; a total of 80 points or more = one more snack
        h("div", { class: "cert-prize" },
          h("div", { class: "cert-pts" }, "🎟 ", h("span", { class: "zh" }, "點數貼紙合計 "), ptsLine, h("span", { class: "zh" }, " 點")),
          h("div", { class: "pz-box on" }, h("b", {}, "🍪＋🥤"), h("span", { class: "zh" }, TC.PRIZE_RULE[0])),
          bonusBox),
        h("div", { class: "ft" }, h("span", {}, date), h("span", { class: "zh" }, "南投縣草屯鎮土城國民小學 · 運動會英語日"), h("span", { class: "by" }, h("i", {}), h("span", { class: "zh" }, "頒發人 Presented by")))),
      pick,
      h("div", { class: "res-actions" }, h("button", { class: "big-btn", onclick: () => print() }, "🖨 ", h("span", { class: "zh" }, "列印獎狀")), next));
    document.body.append(ov); TC.sfx("fanfare"); TC.confetti(260); TC.ollie("cheer");
    await TC.speak("Great! Friends!");
    await new Promise((r) => { next.onclick = r; TC.pending = r; });
    ov.remove(); TC.ollie("idle");
  }
  function reset() {
    busy = false; TC.ASR.stop(); TC.hideTalk(); TC.kid = null;
    document.querySelectorAll(".overlay").forEach((o) => o.remove());
    $("#kidChip").classList.add("hidden"); $("#fin").classList.add("hidden"); $("#attract").classList.remove("hidden"); document.body.classList.remove("finale"); document.body.classList.remove("playing");
    refresh();
  }

  $("#startBtn").onclick = startFinal;
  $("#setBtn").onclick = () => TC.openSettings();
  $("#okBtn").onclick = () => TC.teacherOK();
  $("#hearBtn").onclick = () => TC.hearModel();
  { const sb = $("#sayBtn"); if (sb) sb.onclick = () => { TC.ac(); TC.sayAgain(); }; } // 🦉 念題目
  $("#skipBtn").onclick = () => TC.skipTurn();
})();
