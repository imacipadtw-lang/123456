/* 中日面對面翻譯。沒有後端：辨識用瀏覽器的語音辨識，翻譯用公開的翻譯服務，常用句和語音都放在這個資料夾。 */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const UA = navigator.userAgent, ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1);

/* 從 LINE 點進來：LINE 裡面的瀏覽器不能用麥克風，換到手機自己的瀏覽器 */
if (/\bLine\//i.test(UA) && !/openExternalBrowser/.test(location.search)) { location.replace(location.pathname + '?openExternalBrowser=1'); }

/* ---------- 存在這支手機的東西 ---------- */
const KEY = 'kansai-talk', LIMIT = () => S.mail ? 50000 : 5000;
let S = { auto:true, say:true, slow:false, flip:null, mail:'', key:'', log:[], use:{ d:'', n:0 } };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const today = () => new Date().toLocaleDateString('sv');
const used = () => S.use.d === today() ? S.use.n : 0;
const count = n => { S.use = { d: today(), n: used() + n }; keep(); };

/* ---------- 常用句 ---------- */
const norm = s => String(s).toLowerCase().replace(/[\s，。、？！,.?!~～：:；;「」『』"'’-]/g, '').replace(/您/g, '你').replace(/臺/g, '台').replace(/^(不好意思|請問一下|請問)+(?=.{2})/, '');
const P = new Map(), ZH = new Map(), JA = new Map();
for (const g of window.PHRASES) for (const [id, zh, ja, ro, alt = []] of g.list) {
  const p = { id, zh, ja, ro }; P.set(id, p); JA.set(norm(ja), p);
  for (const z of [zh, ...alt]) if (!ZH.has(norm(z))) ZH.set(norm(z), p);
}
const grams = s => { const r = []; for (let i = 0; i < s.length - 1; i++) r.push(s.slice(i, i + 2)); return r; };
function alike(a, b) { const x = grams(a), y = grams(b), n = x.length + y.length; if (!n) return a === b ? 1 : 0; let c = 0; for (const g of x) { const i = y.indexOf(g); if (i >= 0) { c++; y.splice(i, 1); } } return 2 * c / n; }

/* ---------- 翻譯 ---------- */
const CODE = { zh:'zh-TW', ja:'ja' }, memo = new Map(), dev = {};
class Stop extends Error { constructor(why) { super(why); this.why = why; } }
/* 電腦版 Chrome／Edge 和新版 Android Chrome 有內建翻譯：拿來做「邊說邊翻」，也當備用 */
function warmDevice() {
  if (!('Translator' in self) || dev.asked) return; dev.asked = true;
  for (const [a, b] of [['zh', 'ja'], ['ja', 'zh']]) (async () => {
    try {
      const o = { sourceLanguage: a === 'zh' ? 'zh-Hant' : 'ja', targetLanguage: b === 'zh' ? 'zh-Hant' : 'ja' };
      if (await Translator.availability(o) === 'unavailable') return;
      dev[a] = await Translator.create(o);
    } catch {}
  })();
}
const tidy = (s, to) => { const d = document.createElement('textarea'); d.innerHTML = s; s = d.value.trim();
  return s.replace(/\?/g, '？').replace(/!/g, '！').replace(/([^\x00-\x7f]),\s*/g, to === 'ja' ? '$1、' : '$1，').replace(/([^\x00-\x7f])\.$/, '$1。'); };
function pieces(t) { const B = s => new TextEncoder().encode(s).length; if (B(t) <= 460) return [t];
  const r = []; let c = ''; for (const s of t.match(/[^。！？，、]+[。！？，、]?/g) || [t]) { if (B(c + s) > 460 && c) { r.push(c); c = ''; } c += s; while (B(c) > 460) { r.push(c.slice(0, 140)); c = c.slice(140); } } if (c) r.push(c); return r; }
async function online(t, from, to) {
  if (used() + t.length > LIMIT() + 400) throw new Stop('quota');
  const go = async () => { const c = new AbortController(), k = setTimeout(() => c.abort(), 9000);
    try { const r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(t) + '&langpair=' + CODE[from] + '%7C' + CODE[to] + (S.mail ? '&de=' + encodeURIComponent(S.mail) : ''), { signal: c.signal });
      const j = await r.json().catch(() => null);
      if (r.status === 429 || /MYMEMORY WARNING|USED ALL AVAILABLE/i.test(j?.responseData?.translatedText || '')) throw new Stop('quota');
      if (!r.ok || !j || +j.responseStatus !== 200) throw new Stop('net');
      return j; } finally { clearTimeout(k); } };
  let j; try { j = await go(); } catch (e) { if (e.why === 'quota') throw e; if (navigator.onLine === false) throw new Stop('net'); await new Promise(r => setTimeout(r, 500)); try { j = await go(); } catch (e) { throw e.why ? e : new Stop('net'); } }
  count(t.length);
  const mt = (Array.isArray(j.matches) ? j.matches : []).find(m => m['created-by'] === 'MT!' && m.translation);
  const out = tidy(mt ? mt.translation : j.responseData.translatedText || '', to);
  if (!out) throw new Stop('net'); return out;
}
async function translate(text, from, to, live) {
  const hit = (from === 'zh' ? ZH : JA).get(norm(text));
  if (hit) return { text: to === 'ja' ? hit.ja : hit.zh, id: hit.id };
  const k = from + '|' + text; if (memo.has(k)) return { text: memo.get(k) };
  if (live && dev[from]) { try { return { text: tidy(await dev[from].translate(text), to) }; } catch {} }
  let out; try { out = (await Promise.all(pieces(text).map(x => online(x, from, to)))).join(''); }
  catch (e) { if (live || !dev[from]) throw e; try { out = tidy(await dev[from].translate(text), to); } catch { throw e; } }
  memo.set(k, out); return { text: out };
}
/* 語音辨識常常沒有標點：補上問號，翻譯才不會把問句翻成直述句 */
const ASK = /(嗎|呢|幾點|多少錢?|哪裡|哪裏|哪邊|什麼|誰|怎麼[走用去搭開點]|幾分鐘|多久|多遠|幾號|有沒有|可不可以|能不能|好不好)$/;
const punct = (t, l) => { t = t.trim(); if (/[。？！?!…]$/.test(t)) return t.replace(/\?$/, '？').replace(/!$/, '！'); return t + ((l === 'zh' ? ASK.test(t) : /(か|かな|ですよね)$/.test(t)) ? '？' : '。'); };

/* ---------- 聲音 ---------- */
const player = new Audio(); player.preload = 'auto'; let sayNo = 0, primed = false;
const voices = () => 'speechSynthesis' in window ? speechSynthesis.getVoices() : [];
function pick(l) { const vs = voices().filter(v => l === 'ja' ? /^ja/i.test(v.lang) : /^(zh[-_](TW|Hant)|cmn[-_]Hant)/i.test(v.lang));
  const pts = v => (/premium|siri|natural|online|プレミアム|高音質|增強|進階/i.test(v.name) ? 4 : 0) + (/enhanced|拡張/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/kyoko|o-?ren|nanami|haruka|mei-?jia|美佳|hsiaochen|hsiaoyu/i.test(v.name) ? 1 : 0) - (/eloquence|compact|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 5 : 0);
  return vs.sort((a, b) => pts(b) - pts(a))[0] || null; }
function prime() { /* iPhone：第一次按按鈕時先「開聲音」，之後翻譯好才唸得出來 */
  if (primed) return; primed = true; warmDevice(); awake();
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {}
  try { player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; player.play().catch(() => {}); } catch {}
}
function hush() { sayNo++; try { speechSynthesis.cancel(); } catch {} try { player.pause(); player.onended = player.onerror = null; } catch {} mark(); }
const play = (src, rate) => new Promise((ok, no) => { player.onended = ok; player.onerror = no; player.onpause = () => { if (!player.ended) ok(); }; player.src = src; player.playbackRate = rate; player.defaultPlaybackRate = rate; player.play().catch(no); });
async function keyVoice(text) {
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/1zDn39fNfsYODLsGC75y?output_format=mp3_44100_64', { method:'POST', headers:{ 'xi-api-key': S.key, 'content-type':'application/json' }, body: JSON.stringify({ text, model_id:'eleven_flash_v2_5', language_code:'ja' }) });
  if (!r.ok) throw new Stop(r.status === 401 || r.status === 403 ? 'key' : 'net'); return URL.createObjectURL(await r.blob());
}
const speech = (text, l) => new Promise(ok => {
  if (!('speechSynthesis' in window)) return ok(false);
  const u = new SpeechSynthesisUtterance(text), v = pick(l); u.lang = l === 'ja' ? 'ja-JP' : 'zh-TW'; if (v) u.voice = v; u.rate = (S.slow ? .78 : .96); let on = false;
  u.onstart = () => on = true; u.onend = () => ok(true); u.onerror = () => ok(on);
  speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(() => { if (!on && !speechSynthesis.speaking) ok(false); }, 2500); setTimeout(() => ok(on), 5000 + text.length * 420);
});
async function speak(text, l, id) { /* 回傳 false＝被打斷 */
  hush(); const me = ++sayNo; mark('say', l === 'ja' ? 'you' : 'me'); let done = false;
  if (l === 'ja' && id) { try { await play('audio/' + id + '.mp3', S.slow ? .85 : 1); done = true; } catch {} }
  if (!done && me === sayNo && l === 'ja' && S.key) { try { const u = await keyVoice(text); if (me === sayNo) await play(u, S.slow ? .85 : 1); URL.revokeObjectURL(u); done = true; } catch (e) { if (e.why === 'key') toast('語音金鑰不能用，先用手機的聲音。請到「更多 → 設定」檢查。'); } }
  if (!done && me === sayNo && !await speech(text, l) && me === sayNo) toast(l === 'ja' ? '這支手機沒有日文的聲音，請把手機上的日文給對方看。' : '這支手機沒有中文的聲音，請看螢幕上的字。');
  if (me !== sayNo) return false; mark(); return true;
}

/* ---------- 畫面 ---------- */
let cur = { zh:'', ja:'' }, on = null, lock = null;
const MIC = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>', END = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>';
const IDLE = { zh:'按下面的按鈕說中文，會翻成日文唸給對方聽。要打字就點這裡。', ja:'中国語と日本語の通訳アプリです。下のボタンを押して、日本語で話してください。' };
function fit(box) { const t = box.firstElementChild, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  const idle = box.classList.contains('idle'), wide = innerWidth > innerHeight; box.classList.remove('long');
  let hi = Math.min(idle ? 46 : 92, Math.max(22, w / (idle ? 13 : wide ? 7.5 : 7.2))), lo = 19; const ok = s => { t.style.fontSize = s + 'px'; return t.offsetHeight <= h && t.scrollWidth <= w + 1; };
  if (!ok(hi)) { while (hi - lo > .8) { const m = (lo + hi) / 2; ok(m) ? lo = m : hi = m; } if (!ok(lo)) box.classList.add('long'); } }
function put(l, text, cls) { const b = $('#b-' + l); b.className = 'big ' + (cls || ''); b.firstElementChild.textContent = text; }
function draw(wait) {
  put('zh', cur.zh || (wait === 'zh' ? '翻譯中…' : IDLE.zh), cur.zh ? (wait ? 'wait' : '') : wait === 'zh' ? 'wait' : 'idle');
  put('ja', cur.ja || (wait === 'ja' ? '翻訳中…' : IDLE.ja), cur.ja ? (wait ? 'wait' : '') : wait === 'ja' ? 'wait' : 'idle');
  const p = cur.id && P.get(cur.id); $('#s-zh').textContent = cur.fix ? '' : p ? p.ro : '';
  const f = $('#fix'); f.hidden = !cur.fix; if (cur.fix) { f.children[0].textContent = cur.fix.tip; f.children[1].textContent = cur.fix.ja || ''; f.children[1].hidden = f.children[2].hidden = !cur.fix.ja; }
  $('#b-zh').setAttribute('aria-label', cur.zh ? cur.zh : '打字翻譯'); size();
}
const size = () => $$('.big').forEach(fit);
function mark(busy, to) { /* 按鈕、黃框、中間的尖角 */
  const w = on && on.who; document.body.dataset.busy = busy || (on ? 'talk' : ''); document.body.dataset.to = to || (w === 'zh' ? 'you' : w ? 'me' : '');
  $('#me').classList.toggle('live', w === 'zh' || w === 'try'); $('#you').classList.toggle('live', w === 'ja');
  const b = (el, k, a, z) => { const t = w === k; el.classList.toggle('on', t); el.innerHTML = (t ? END : MIC) + '<span>' + (t ? z : a) + '</span>'; };
  b($('#m-zh'), 'zh', '我說中文', '說完了'); b($('#m-try'), 'try', '練日文', '說完了'); b($('#m-ja'), 'ja', '日本語で話す', '話し終わったら押す');
}
let tk; function toast(msg, acts = [], ms = 7000) { const t = $('#toast'); t.hidden = false; t.innerHTML = '<span></span><div></div>'; t.firstChild.textContent = msg;
  for (const [n, fn] of acts) { const b = document.createElement(typeof fn === 'string' ? 'a' : 'button'); b.className = 'b'; b.textContent = n; if (typeof fn === 'string') { b.href = fn; b.target = '_blank'; b.rel = 'noopener'; } else b.onclick = () => { t.hidden = true; fn(); }; t.lastChild.append(b); }
  if (!acts.length) t.lastChild.remove(); clearTimeout(tk); tk = setTimeout(() => t.hidden = true, acts.length ? 20000 : ms); }
function layout() { const wide = innerWidth >= innerHeight; document.body.classList.toggle('flip', S.flip ?? !wide); $('#auto').setAttribute('aria-pressed', String(S.auto)); size(); }
async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); hush(); } else if (primed) awake(); });

/* ---------- 聽 ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function noMic() { toast('這個瀏覽器不能用說的。iPhone 請用 Safari 打開，Android 請用 Chrome 打開。打字和常用句可以照常用。', [['複製網址', copyUrl], ['打字', () => openType('zh')]]); }
const copyUrl = () => navigator.clipboard?.writeText(location.origin + location.pathname).then(() => toast('網址已複製，貼到 Safari 或 Chrome 打開。'), () => toast(location.origin + location.pathname));
function stop() { const t = on; on = null; if (t) { clearTimeout(t.quiet); t.dead = true; try { t.rec.abort(); } catch {} } mark(); }
function listen(who, auto) {
  if (!SR) return noMic();
  stop(); hush(); if (!auto) $('#toast').hidden = true;
  const l = who === 'zh' ? 'zh' : 'ja', to = l === 'zh' ? 'ja' : 'zh', r = new SR(), t = { who, l, to, rec: r, text:'', lives: 0, last:'', auto };
  r.lang = l === 'zh' ? 'zh-TW' : 'ja-JP'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = !ANDROID;
  const quiet = ms => { clearTimeout(t.quiet); t.quiet = setTimeout(() => { try { r.stop(); } catch {} t.force = setTimeout(end, 1500); }, ms); };
  const end = () => { if (t.dead || t.done) return; t.done = true; clearTimeout(t.quiet); clearTimeout(t.force); clearTimeout(t.wait); if (on === t) on = null; mark();
    if (!t.text) { if (!t.err && !auto) toast('沒有聽到聲音。請靠近手機，按一下再說一次。'); return; } finish(t); };
  r.onresult = e => { if (t.done || t.dead) return; let s = ''; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; s = s.replace(/\s+/g, ''); if (!s || s === t.text) return;
    if (!t.text) { cur = { zh:'', ja:'' }; } t.text = s; cur[l] = s; draw(to); quiet(1700); live(t); };
  r.onspeechstart = () => { if (!t.text) quiet(8000); };
  r.onerror = e => { if (e.error === 'aborted' || t.dead) return; if (e.error === 'no-speech') return; t.err = e.error;
    if (/not-allowed|service/.test(e.error)) { if (auto) { $(who === 'ja' ? '#m-ja' : '#m-zh').classList.add('next'); return; }
      toast(navigator.standalone ? '從主畫面圖示打開時不能用麥克風，請改用 Safari 打開這個網址。' : IOS ? '麥克風沒有打開。請到「設定 → App → Safari → 麥克風」選允許，並確認「設定 → 一般 → 鍵盤 → 啟用聽寫」是開的。' : '麥克風沒有打開。請點網址左邊的圖示，把麥克風改成允許。', [['複製網址', copyUrl], ['先用打字', () => openType('zh')]]); }
    else if (e.error === 'network') toast('現在連不上語音辨識，請檢查網路。常用句沒有網路也能用。', [['常用句', openBook]]);
    else if (e.error === 'audio-capture') toast('找不到麥克風。請關掉其他正在用麥克風的 App 再試一次。');
    else if (e.error === 'language-not-supported') toast('這個瀏覽器聽不懂這個語言，請換 Safari 或 Chrome。'); };
  r.onend = end; on = t; mark(); $$('.mic').forEach(b => b.classList.remove('next'));
  try { r.start(); quiet(auto ? 9000 : 11000); } catch { on = null; mark(); if (!auto) toast('麥克風還沒準備好，請再按一次。'); }
}
function live(t) { /* 邊說邊翻：停頓一下就先翻一次。免費字數快用完時只翻最後那次 */
  clearTimeout(t.wait); t.wait = setTimeout(async () => { const s = t.text; if (t.done || t.dead || t.busy || s === t.last || s.length < 4) return;
    if (!dev[t.l] && !(t.l === 'zh' ? ZH : JA).has(norm(s)) && (t.lives >= 2 || used() > LIMIT() * .6 || Math.abs(s.length - t.last.length) < 3)) return;
    t.busy = true; t.last = s; t.lives++; try { const r = await translate(punct(s, t.l), t.l, t.to, true); if (!t.done && !t.dead) { cur[t.to] = r.text; draw(t.to); } } catch {} t.busy = false; }, dev[t.l] ? 180 : 550); }

/* ---------- 一句話從聽完到唸完 ---------- */
let job = 0;
async function finish(t) {
  const n = ++job, l = t.l, to = t.to, src = punct(t.text, l); cur = { [l]: src, [to]: t.lives ? cur[to] : '', from: l }; draw(to);
  let r; try { r = await translate(src, l, to); } catch (e) { if (n === job) fail(e, src, l); return; }
  if (n !== job) return; cur[to] = r.text; cur.id = r.id;
  if (t.who === 'try') { cur.fix = { tip:'想一想更好的說法…' }; draw(); save(); const f = await better(src, r.text, r.id); if (n === job) { cur.fix = f; draw(); } return; }
  draw(); save(); if (!S.say) return;
  await new Promise(r => setTimeout(r, t.rec ? 250 : 0)); if (n !== job || on) return;
  const ok = await speak(cur[to], to, to === 'ja' ? cur.id : 0);
  if (ok && n === job && !on && !document.hidden && !$$('.sheet').some(s => !s.hidden)) { if (S.auto && t.rec) listen(to, true); else $('#m-' + to).classList.add('next'); }
}
function fail(e, src, l) { draw(); put(l === 'zh' ? 'ja' : 'zh', l === 'zh' ? '（翻訳できませんでした）' : '（還沒翻出來）', 'idle'); size();
  const g = ['用 Google 翻譯開', 'https://translate.google.com/?sl=' + (l === 'zh' ? 'zh-TW&tl=ja' : 'ja&tl=zh-TW') + '&op=translate&text=' + encodeURIComponent(src)];
  if (e.why === 'quota') toast(S.mail ? '今天的翻譯字數用完了，明天會重新計算。' : (used() > 4000 ? '今天的免費翻譯字數用完了。' : '這個網路今天的免費翻譯被用完了（同一個網路很多人一起用）。') + '到設定填 Email 就可以繼續翻。', S.mail ? [g, ['常用句', openBook]] : [['去設定', () => openMore('set')], g]);
  else toast('網路不通，這一句還沒翻。', [['再試一次', () => finish({ l, to: l === 'zh' ? 'ja' : 'zh', text: src, who: l, lives: 0 })], ['常用句', openBook]]); }
/* 練日文：給比較好的說法 */
async function better(ja, zh, id) {
  if (id) return { tip:'說得很好，和常用句一樣。', ja: P.get(id).ja, id };
  const m = ja.match(/^(私|わたし|わたくし|僕|ぼく)は(.+?)ですか？?$/); if (m) return { tip:'句尾加「か」會變成問句。想說「我是……」，不用加「か」：', ja: m[1] + 'は' + m[2] + 'です。' };
  const z = norm(zh); let best = null, top = .8; for (const [k, p] of ZH) { const s = alike(z, k); if (s >= top) { top = s + .001; best = p; } }
  if (best && norm(best.ja) !== norm(ja)) return { tip:'日本人比較常這樣說：', ja: best.ja, id: best.id };
  try { const r = await translate(zh, 'zh', 'ja'); return norm(r.text) === norm(ja) ? { tip:'這樣說就可以了。' } : { tip:'參考說法（機器翻的）：', ja: r.text, id: r.id }; } catch { return { tip:'現在查不到更好的說法，請先看上面的意思對不對。' }; }
}

/* ---------- 紀錄 ---------- */
function save() { S.log.unshift({ zh: cur.zh, ja: cur.ja, id: cur.id, f: cur.from, t: Date.now() }); S.log.length = Math.min(S.log.length, 80); keep(); }
let hp = 0; function hist() { const box = $('#hist'), cols = innerWidth >= innerHeight ? 2 : 1, rows = Math.max(1, Math.floor((box.clientHeight + 7) / (innerHeight < 460 ? 56 : 79))), n = rows * cols, pages = Math.max(1, Math.ceil(S.log.length / n)); hp = Math.min(hp, pages - 1);
  box.style.gridTemplateRows = `repeat(${rows},minmax(0,1fr))`; box.innerHTML = S.log.length ? '' : '<p class="none">還沒有對話</p>';
  S.log.slice(hp * n, hp * n + n).forEach(x => { const b = document.createElement('button'); b.className = 'ph'; b.innerHTML = '<b></b><span lang="ja"></span>'; b.children[0].textContent = x.zh; b.children[1].textContent = x.ja; b.onclick = () => { shut(); show(x); }; box.append(b); });
  $('#h-no').textContent = (hp + 1) + ' / ' + pages; $('#h-prev').disabled = hp < 1; $('#h-next').disabled = hp >= pages - 1; }
function show(x) { job++; stop(); cur = { zh: x.zh, ja: x.ja, id: x.id, from: x.f || 'zh' }; draw(); if (S.say) { const to = cur.from === 'ja' ? 'zh' : 'ja'; speak(cur[to], to, to === 'ja' ? x.id : 0); } }

/* ---------- 蓋上來的頁面 ---------- */
const shut = () => $$('.sheet').forEach(s => s.hidden = true);
function up(id) { stop(); hush(); job++; shut(); $('#toast').hidden = true; $(id).hidden = false; }
let bk = 0; function openBook() { up('#book'); book(); }
function book() { const T = $('#book .tabs'), L = $('#book .list'), G = window.PHRASES; T.innerHTML = ''; G.forEach((g, i) => { const b = document.createElement('button'); b.textContent = g.t; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === bk)); b.onclick = () => { bk = i; book(); }; T.append(b); });
  L.innerHTML = ''; for (const [id, zh, ja] of G[bk].list) { const b = document.createElement('button'); b.className = 'ph'; b.innerHTML = '<b></b><span lang="ja"></span>'; b.children[0].textContent = zh; b.children[1].textContent = ja; b.onclick = () => { prime(); shut(); show({ zh, ja, id, f:'zh' }); save(); if (S.say) after(job); }; L.append(b); } shrink(L); }
/* 一行放不下就把那一行的字縮小一點，不要變成「…」 */
const shrink = L => L.querySelectorAll('.ph > *').forEach(e => { const r = document.createRange(); r.selectNodeContents(e); let f = parseFloat(getComputedStyle(e).fontSize); while (r.getBoundingClientRect().width > e.clientWidth - 1 && f > 12) e.style.fontSize = (f -= .5) + 'px'; });
function after(n) { const w = setInterval(() => { if (n !== job || on) return clearInterval(w); if (!document.body.dataset.busy) { clearInterval(w); $('#m-ja').classList.add('next'); } }, 300); }
function openMore(p = 'hist') { up('#more'); more(p); }
function more(p) { $$('#more .tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.p === p))); for (const k of ['hist', 'set', 'help']) $('#p-' + k).hidden = k !== p; if (p === 'hist') hist();
  const sw = (id, v, a, b) => { const e = $(id); e.textContent = v ? a : b; e.setAttribute('aria-pressed', String(v)); }; sw('#o-say', S.say, '開', '關'); sw('#o-slow', S.slow, '慢一點', '一般');
  $('#o-use').textContent = used().toLocaleString() + ' / ' + LIMIT().toLocaleString(); $('#o-mail').value = S.mail; $('#o-key').value = S.key; $('#o-key-st').textContent = S.key ? '使用中' : ''; }
let tl = 'zh'; function openType(l = 'zh') { up('#type'); type(l); $('#t-in').value = ''; $('#t-in').focus(); }
function type(l) { tl = l; $$('#type .tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.l === l))); const t = $('#t-in'); t.lang = l === 'zh' ? 'zh-Hant-TW' : 'ja'; t.placeholder = l === 'zh' ? '打中文，例如：可以坐窗邊嗎？' : '日本語を入力してください'; }

/* ---------- 按鈕 ---------- */
const tap = (s, f) => $(s).addEventListener('click', f);
const mic = who => () => { prime(); job++; if (on && on.who === who) { const t = on; clearTimeout(t.quiet); try { t.rec.stop(); } catch {} t.quiet = setTimeout(() => t.rec.onend?.(), 1500); return; } listen(who); };
tap('#m-zh', mic('zh')); tap('#m-ja', mic('ja')); tap('#m-try', mic('try'));
tap('#b-zh', () => openType('zh')); tap('#open-book', openBook); tap('#open-more', () => openMore());
tap('#again', () => { prime(); if (!cur.zh || !cur.ja) return toast('還沒有句子。先說一句，或點常用句。'); stop(); job++; const to = cur.from === 'ja' && !cur.fix ? 'zh' : 'ja'; speak(cur[to], to, to === 'ja' ? cur.id : 0); });
tap('#auto', () => { S.auto = !S.auto; keep(); layout(); toast(S.auto ? '自動換人：唸完就換對方說。' : '自動換人關掉了，要說話再按按鈕。', [], 3000); });
tap('#turn', () => { S.flip = !document.body.classList.contains('flip'); keep(); layout(); });
tap('#fix-hear', () => { prime(); speak(cur.fix.ja, 'ja', cur.fix.id); });
tap('#fix-use', () => { prime(); const f = cur.fix; job++; const n = job; cur = { zh: cur.zh, ja: f.ja, id: f.id, from:'zh' }; draw(); save(); speak(f.ja, 'ja', f.id).then(ok => { if (ok && n === job && !on && S.auto) listen('ja', true); }); });
$$('[data-close]').forEach(b => b.addEventListener('click', shut)); $$('#more .tabs button').forEach(b => b.addEventListener('click', () => more(b.dataset.p))); $$('#type .tabs button').forEach(b => b.addEventListener('click', () => { type(b.dataset.l); $('#t-in').focus(); }));
tap('#t-go', () => { const v = $('#t-in').value.trim(); if (!v) return $('#t-in').focus(); prime(); shut(); job++; finish({ l: tl, to: tl === 'zh' ? 'ja' : 'zh', text: v, who: tl, lives: 0 }); });
$('#t-in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#t-go').click(); } });
tap('#o-say', () => { S.say = !S.say; keep(); more('set'); }); tap('#o-slow', () => { S.slow = !S.slow; keep(); more('set'); });
$('#o-mail').addEventListener('change', e => { const v = e.target.value.trim(); if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return toast('Email 格式不對，請再看一次。'); S.mail = v; keep(); more('set'); });
$('#o-key').addEventListener('change', e => { S.key = e.target.value.trim(); keep(); more('set'); });
tap('#h-prev', () => { hp--; hist(); }); tap('#h-next', () => { hp++; hist(); });
tap('#h-clear', () => S.log.length && toast('要清除全部的對話紀錄嗎？', [['清除', () => { S.log = []; keep(); hp = 0; hist(); }], ['不要', () => {}]]));
document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
addEventListener('resize', () => { layout(); if (!$('#more').hidden && !$('#p-hist').hidden) hist(); if (!$('#book').hidden) book(); });
try { speechSynthesis.getVoices(); } catch {}
mark(); layout(); draw(); document.fonts?.ready.then(size);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
