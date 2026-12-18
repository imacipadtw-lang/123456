/* Every style rule stays in its own house (2026-12-08).
   What happened: gate 6 had a rule ".glow{opacity:0;transform:scale(.2)}" for the light in one story picture. The question
   bar puts the SAME class name on ✓ 說得好 and 🔊 聽示範 when a child has not answered for nine seconds (the hint) — so in
   gate 6 the teacher's two buttons shrank to a fifth and went invisible exactly when a child was stuck. No robot noticed
   for eighteen days: robots answer at once. The other way round, css/core.css still had ".hint{opacity:.85;…}" of a line
   that was removed in November, and gate 4 calls its monster's own hint "hint": the monster went see-through. And this
   test itself found the third: gate 6's ".spk{width:6em;height:6em}" (story sparkles) also caught the word label of a
   tapped toy ("toy-fx word spk") — in gate 6 the label was a 389 px white square.
   This test reads the style sheets as the browser has them, on every page, and looks at every rule that is GLOBAL (one
   compound selector with nothing in front of it: ".glow", ".kw.blank", "canvas.g6-fw"; a rule with an id belongs to that
   one element and a rule with an ancestor — ".scene .glow", ".g4 .card.glowc" — is in its own house):
     FAIL  a script's (or a page's own) global rule whose class names another script of the same page puts on ITS
           elements — class="…", class: "…", className = "…", classList.add("…"), or a name it hands to a helper and has
           a style or a selector for;
     FAIL  a global rule of css/core.css (the shared sheet) whose class names a script with styles of its own uses for a
           passing STATE of its things (classList.add / toggle): the shared rule then changes the thing in that state;
     FAIL  a script's global rule for a bare element ("button{…}");
     FAIL  a style sheet whose owner cannot be told (then the test has to learn the new way a script adds its styles);
   unless the pair stands in SHARED below, with the reason why it is meant.
   Not seen by this test: class names glued together in code ("toy-" + kind). Its other half is tests/slow-child.js,
   which waits like a group that does not answer and looks at the teacher's buttons.
   usage: node tools/tests/css-scope.js <baseUrl of english-quest>      ALL=1 in front lists every global rule too. */
const { chromium } = require("playwright");
const base = (process.argv[2] || "http://localhost:8767").replace(/\/$/, ""), ALL = !!process.env.ALL;

/* Meant: "<owner of the rule> <selector>" (for every other script) or "<owner> <selector> ~ <the other script>" → why. */
const SHARED = {
  "js/games/g3-tpr.js .tpr ~ js/toys.js": "\"tpr\" is gate 3's KEY in the toys' table (curKey === \"tpr\") and stands in its selectors; the toys put it on nothing",
  "js/puzzles.js .xr ~ js/core.js": "\"xr\" in js/core.js is the address parameter ?xr=<n> (the tests: so many review games) and stands in the selector with which TC.cutAll removes the review game's box at 0:00 of a 30-second visit (2026-12-16); js/core.js puts the class on nothing",
  "practice.html .act ~ js/puzzles.js":"the practice book's own green tip box; the action screen of js/puzzles.js (TC.actionBuddy, class \"act\") is only built by the question bar, which the practice book does not have",
};

function strings(src) { // the text of every string and template literal of a script; comments and code are left out
  const out = []; let i = 0; const n = src.length;
  const WORD_BEFORE_REGEX = /(?:^|[^\w$.])(?:return|typeof|case|in|of|void|delete|do|else|throw|yield|await)$/;
  function tpl() { let s = "";
    while (i < n) { const c = src[i];
      if (c === "\\") { s += src[i + 1] || ""; i += 2; continue; }
      if (c === "`") { i++; break; }
      if (c === "$" && src[i + 1] === "{") { i += 2; s += " "; code(true); continue; }
      s += c; i++; }
    out.push(s); }
  function code(inTpl) { let depth = 0, prev = "", tail = "";
    while (i < n) { const c = src[i], d = src[i + 1];
      if (c === "/" && d === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && d === "*") { const j = src.indexOf("*/", i + 2); i = j < 0 ? n : j + 2; continue; }
      if (c === '"' || c === "'") { let s = ""; i++; while (i < n && src[i] !== c && src[i] !== "\n") { if (src[i] === "\\") { s += src[i + 1] || ""; i += 2; } else s += src[i++]; } i++; out.push(s); prev = "s"; tail = ""; continue; }
      if (c === "`") { i++; tpl(); prev = "s"; tail = ""; continue; }
      if (c === "/" && (prev === "" || /[(,=:\[!&|?{};+\-*%<>~^]/.test(prev) || WORD_BEFORE_REGEX.test(tail))) { // a regular expression
        i++; let cls = false; while (i < n) { const e = src[i]; if (e === "\\") { i += 2; continue; } if (e === "\n") break; if (e === "[") cls = true; else if (e === "]") cls = false; else if (e === "/" && !cls) break; i++; }
        i++; prev = "r"; tail = ""; continue; }
      if (inTpl && c === "{") depth++;
      if (inTpl && c === "}") { if (!depth) { i++; return; } depth--; }
      if (!/\s/.test(c)) prev = c; tail = (tail + c).slice(-12); i++; } }
  code(false); return out; }
const NAME = /-?[A-Za-z_][\w-]*/g, quoted = (t) => (t.match(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g) || []).map((q) => q.slice(1, -1));
/** the text between an opening bracket at src[i - 1] and its partner */
const inParens = (src, i) => { let d = 1, j = i; while (j < src.length && d) { const c = src[j]; if (c === "(") d++; else if (c === ")") d--; else if (c === '"' || c === "'" || c === "`") { const e = src.indexOf(c, j + 1); j = e < 0 ? src.length : e; } j++; } return src.slice(i, j - 1); };
/** names a script puts on and takes off again: classList.add("a", "b"), classList.toggle("a", …) */
const stateNames = (src) => { const s = new Set(), re = /classList\.(?:add|toggle|replace)\(/g; let m;
  while ((m = re.exec(src))) quoted(inParens(src, re.lastIndex)).forEach((q) => (q.match(NAME) || []).forEach((w) => s.add(w))); return s; };
/** every class name a script (or a page's markup) puts on its own elements */
function puts(src, strs, sharedCss) { const s = new Set(), add = (t) => (String(t).match(NAME) || []).forEach((w) => s.add(w)); let m;
  // class="…" in markup and in template strings (what stands in ${…} inside the value counts too)
  const reA = /class\s*=\s*\\?(["'])/g;
  while ((m = reA.exec(src))) { const q = m[1]; let i = reA.lastIndex, depth = 0, val = "";
    while (i < src.length) { const c = src[i];
      if (c === "$" && src[i + 1] === "{") { depth++; i += 2; val += " "; continue; }
      if (depth) { if (c === "{") depth++; else if (c === "}") depth--; val += /[\w-]/.test(c) ? c : " "; i++; continue; }
      if (c === q || (c === "\\" && src[i + 1] === q) || c === "\n" || c === ">") break;
      val += c; i++; }
    add(val); }
  // class: "…", className = "…", className += "…", setAttribute("class", "…"): the strings of that expression
  const reB = /\bclass\s*:\s*|\bclassName\s*\+?=(?!=)\s*|setAttribute\(\s*["']class["']\s*,\s*/g;
  while ((m = reB.exec(src))) { let i = reB.lastIndex, d = 0, expr = "";
    while (i < src.length) { const c = src[i]; if (c === '"' || c === "'" || c === "`") { const e = src.indexOf(c, i + 1); if (e < 0) break; expr += src.slice(i, e + 1); i = e + 1; continue; }
      if (c === "(" || c === "[" || c === "{") d++; else if (c === ")" || c === "]" || c === "}") { if (!d) break; d--; } else if (!d && (c === "," || c === ";" || c === "\n")) break; expr += c; i++; if (expr.length > 600) break; } // (one expression, never the rest of the file)
    quoted(expr).forEach(add); }
  const reC = /classList\.(?:add|toggle|replace|remove|contains)\(/g; while ((m = reC.exec(src))) quoted(inParens(src, reC.lastIndex)).forEach(add);
  // a bare list of names handed to a helper — el("i", "toy-fx ring"), bit("fx-dot") — counts when the script has a style
  // or a selector for the name (".ring") or the shared sheet has
  const text = strs.join("\n"), has = (w) => new RegExp("\\." + w.replace(/[-]/g, "\\-") + "(?![\\w-])").test(text) || sharedCss.has(w); // (in its strings: "A.wave" in code is no selector)
  strs.forEach((t) => { if (/^\s*-?[A-Za-z_][\w-]*(\s+-?[A-Za-z_][\w-]*)*\s*$/.test(t)) (t.match(NAME) || []).forEach((w) => { if (!s.has(w) && has(w)) s.add(w); }); });
  return s; }
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status + " " + url); return r.text(); };
const DATA = /^(js\/content\.js|js\/links\.js|assets\/audio\/.*|sw\.js)$/; // question data and sound lists: no elements, no styles

/* A script that is loaded for its tables only: its screens are never built on that page, so the animations of those screens
   (their @keyframes stand in css/core.css, which the page does not load) are not looked up there (page → script → why). */
const NO_SCREEN = {
  "practice.html": { "js/puzzles.js": "the practice book takes the action table and the helpers of js/puzzles.js; it never opens the word puzzle or the gift boxes (.pz), whose pop and shake are in css/core.css" },
};

(async () => {
  const b = await chromium.launch(); let fail = 0; const said = new Set();
  const line = (ok, what, more) => { if (!ok) fail++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${more ? ": " + more : ""}`); };
  const pages = [1, 2, 3, 4, 5, 6].map((g) => ({ name: "gate " + g, url: `station.html?gate=${g}&lv=2&t=0`, game: g }))
    .concat([{ name: "Final Gate", url: "control.html" }, { name: "practice book", url: "practice.html" }, { name: "opening show", url: "opening.html" }, { name: "home", url: "index.html" }]);
  const cache = {}; let kfCount = 0; // (animation names of the page in hand)
  for (const pg of pages) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(`${base}/${pg.url}`); await p.waitForTimeout(2500);
    const got = await p.evaluate(() => {
      const sheets = [...document.styleSheets].map((s, i) => { const node = s.ownerNode, rules = [];
        const kf = [], runs = [];
        const walk = (list) => { for (const r of list) { if (r.cssRules && !r.selectorText) { if (/keyframes/i.test(r.constructor.name)) kf.push([r.name, r.cssText.replace(/\s+/g, " ").replace(/^@keyframes\s+\S+\s*/, "")]); else walk(r.cssRules); continue; }
          if (r.selectorText) { rules.push([r.selectorText, r.style.cssText.slice(0, 90)]); const an = r.style.animationName; if (an && an !== "none") runs.push([r.selectorText, an]); } } };
        try { walk(s.cssRules); } catch (e) {}
        return { i, href: s.href ? s.href.split("/").slice(-2).join("/") : "", id: node.id || "", raw: s.href ? "" : node.textContent, inHtml: !s.href && !!node.closest("head, body") && node.hasAttribute("data-from-html"), rules, kf, runs }; });
      return { sheets, scripts: [...document.scripts].map((s) => s.getAttribute("src") || ""), inline: [...document.scripts].filter((s) => !s.src).map((s) => s.textContent) };
    });
    // the modules of this page: the page itself (its markup, its own <style> and inline scripts) and every script it loads
    const pageName = pg.url.split("?")[0], html = cache[pageName] || (cache[pageName] = await get(`${base}/${pageName}`));
    const coreCss = cache["css/core.css"] || (cache["css/core.css"] = await get(`${base}/css/core.css`)), coreNames = new Set((coreCss.match(/\.-?[A-Za-z_][\w-]*/g) || []).map((x) => x.slice(1)));
    const mods = {}; // name → { src, css (the page's own), puts: names on its elements, st: names of passing states }
    { const markup = html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, " ").replace(/<script[^>]*>[\s\S]*?<\/script>/g, " "), code = got.inline.join("\n");
      const a = puts(markup, [], coreNames); puts(code, strings(code), coreNames).forEach((x) => a.add(x));
      mods[pageName] = { src: html, css: (html.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join("\n"), puts: a, st: stateNames(code), ids: new Set((html.match(/\bid\s*=\s*["'][\w-]+/g) || []).map((x) => x.replace(/^.*["']/, ""))) }; }
    for (const src of got.scripts.filter(Boolean)) {
      if (DATA.test(src)) continue;
      if (pg.game && /^js\/games\//.test(src) && !new RegExp("^js/games/g" + pg.game + "-").test(src)) continue; // the other five games are loaded but never built on this page
      const text = cache[src] || (cache[src] = await get(`${base}/${src}`)), strs = strings(text);
      mods[src] = { src: text, puts: puts(text, strs, coreNames), st: stateNames(text), ids: new Set((text.match(/\bid\s*[=:]\s*\\?["'][\w-]+|\.id\s*=\s*["'][\w-]+/g) || []).map((x) => x.replace(/^.*["']/, ""))) };
    }
    // who owns a style sheet: the file it came from, or the script that carries its text
    const ownerOf = (sh) => { if (sh.href) return sh.href.replace(/^.*\/(css\/)/, "$1");
      const raw = sh.raw, probes = []; for (let k = 1; k <= 9; k++) { const at = Math.floor((raw.length * k) / 10); const cut = raw.slice(at, at + 36); if (cut.length === 36 && !/\$\{/.test(cut)) probes.push(cut); }
      let best = "", bestN = 0; for (const [name, m] of Object.entries(mods)) { const hay = name === pageName ? m.css : m.src; const hit = probes.filter((q) => hay.includes(q) || hay.includes(q.replace(/\n/g, "\\n"))).length; if (hit > bestN) { bestN = hit; best = name; } }
      return bestN >= Math.max(1, Math.floor(probes.length / 3)) ? best : ""; };
    // the scripts whose things are styled by the shared sheet (they add no sheet of their own) share its names
    const owners = new Set(got.sheets.filter((sh) => sh.rules.length).map(ownerOf)), bad = [], seen = [];
    const meant = (key, other) => !!(SHARED[key] || SHARED[key + " ~ " + other]);
    // animation names (2026-12-08: css/core.css had "glowHear" twice with different steps — only the last one counts, everywhere):
    // a name is defined ONCE on a page, and every rule that runs an animation finds its @keyframes on that page
    { const defs = {}; got.sheets.forEach((sh) => sh.kf.forEach(([name, body]) => (defs[name] = defs[name] || []).push([ownerOf(sh) || sh.id || "style #" + sh.i, body])));
      Object.entries(defs).forEach(([name, list]) => { if (new Set(list.map((x) => x[1])).size > 1) bad.push(`the animation name "${name}" has ${list.length} different @keyframes (${[...new Set(list.map((x) => x[0]))].join(", ")}): only the last one counts, for every element`); });
      got.sheets.forEach((sh) => sh.runs.forEach(([sel, an]) => an.split(",").map((x) => x.trim()).forEach((name) => { if (name && name !== "none" && !/^var\(/.test(name) && !defs[name] && !(NO_SCREEN[pageName] || {})[ownerOf(sh)]) bad.push(`${ownerOf(sh) || sh.id || "a style sheet"} "${sel}" runs the animation "${name}", which has no @keyframes on this page`); })));
      kfCount = Object.keys(defs).length; }
    for (const sh of got.sheets) {
      if (!sh.rules.length) continue;
      const owner = ownerOf(sh);
      if (!owner) { bad.push(`a style sheet with no owner (${sh.id || "style #" + sh.i}: "${(sh.rules[0] || [""])[0]}" …)`); continue; }
      for (const [sel, css] of sh.rules) for (const part of sel.split(/,(?![^(]*\))/).map((x) => x.trim())) {
        const bare = part.replace(/\([^()]*(\([^()]*\))?[^()]*\)/g, "()"); // what stands in :not(…), :has(…) is no ancestor
        if (/[\s>+~]/.test(bare)) continue; // an ancestor or a sibling in front: in its own house
        const flat = bare.replace(/::?[\w-]+(\(\))?/g, "").replace(/\[[^\]]*\]/g, ""), names = (flat.match(/\.-?[A-Za-z_][\w-]*/g) || []).map((x) => x.slice(1)), ids = flat.match(/#[\w-]+/g) || [];
        seen.push(`${owner}\t${part}`);
        const key = `${owner} ${part}`;
        if (ids.length) { // a rule for ONE element: fine where the owner makes that element (the shared sheet: the page or a script does)
          const id = ids[0].slice(1), mine = owner === "css/core.css" || mods[owner].ids.has(id); // (the shared sheet serves every page: an id this page lacks is no trouble)
          if (!mine && !meant(key, "")) bad.push(`${owner} styles ${ids[0]}, an element it does not make: "${part}" {${css}}`);
          continue; }
        if (!names.length) { // a bare element: html, body, button, *
          if (owner !== "css/core.css" && owner !== pageName && !meant(key, "")) bad.push(`${owner} has a rule for every <${flat || "*"}> of the page: "${part}" {${css}}`);
          continue; }
        if (owner === "css/core.css") { // the shared sheet: a clash with the passing state of a script that has styles of its own
          for (const [name, m] of Object.entries(mods)) { if (!owners.has(name)) continue;
            if (names.every((x) => m.st.has(x)) && !meant(key, name)) bad.push(`css/core.css "${part}" {${css}} also catches a state ${name} puts on its own things (classList.add("${names.join(" ")}"))`); }
          continue; }
        for (const [name, m] of Object.entries(mods)) { if (name === owner) continue;
          if (owner === pageName && !owners.has(name)) continue; // a page's own sheet dresses the scripts that bring no sheet of their own (practice.js, control.js …)
          if (names.every((x) => m.puts.has(x)) && !meant(key, name)) bad.push(`${owner} "${part}" {${css}} also catches things of ${name}, which uses the name${names.length > 1 ? "s" : ""} ${names.map((x) => '"' + x + '"').join(" + ")} for its own`); }
      }
    }
    if (errs.length) bad.push("page error: " + errs[0]);
    if (ALL) seen.forEach((s) => { if (!said.has(s)) { said.add(s); console.log("  " + pg.name + "\t" + s); } });
    line(!bad.length, `${pg.name} (${got.sheets.filter((s) => s.rules.length).length} style sheets, ${seen.length} global rules, ${Object.keys(mods).length} modules, ${kfCount} animation names)`, [...new Set(bad)].join(" | "));
    await p.close();
  }
  await b.close();
  console.log(fail ? `\n${fail} page(s) with a rule out of its house` : "\nOK  every global style rule belongs to the module that owns the name");
  process.exit(fail ? 1 : 0);
})();
