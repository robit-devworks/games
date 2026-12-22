// ブラフ豪の画面と操作。決まりは logic.js（BF）
'use strict';
(() => {
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
// 前の URL（robit-devworks.github.io/burafugo/）から引っ越してきたとき、設定を受けとる（#mv=…・2026-12-21・本人）
try {
  const m = /^#mv=(.+)$/.exec(location.hash);
  if (m) {
    const o = JSON.parse(decodeURIComponent(m[1]));
    for (const k in o) if (/^burafugo-[a-z]+$/.test(k) && typeof o[k] === 'string' && localStorage.getItem(k) == null) localStorage.setItem(k, o[k]);
    history.replaceState(null, '', location.pathname + location.search);
  }
} catch (_) {}
const AUTO = Q.has('auto');                // テスト用：あなたもボットが打つ
const SPEED = AUTO ? 0.15 : 1;
// CPU の名前（8 人まで・2026-12-13・本人）と性格（ボットの対戦で落ち着いた所の近く。びびり・強欲・ふつう）
const CPU_N = [['👻', 'ゴースト'], ['🦇', 'コウモリ'], ['🎃', 'カボチャ'], ['🕷️', 'クモ'], ['🐈‍⬛', 'クロネコ'], ['🦉', 'フクロウ'], ['💀', 'ガイコツ']];
const PERS = [{ lie: 0.25, chal: 0.15, trap: 0.85 }, { lie: 0.7, chal: 0.35, trap: 0.85 }, { lie: 0.45, chal: 0.25, trap: 0.85 }];
let NAMES = [], SHORT = [];
// 席ごとの名前（list：{ n：短い名前, i：絵文字 }）。0 番はいつも「あなた」
function setNames(list) { SHORT = list.map((x, i) => i ? x.n : 'あなた'); NAMES = list.map((x, i) => i ? (x.i ? x.i + ' ' : '') + x.n : 'あなた'); }
const cpuNames = np => [{ n: 'あなた' }, ...CPU_N.slice(0, np - 1).map(([i, n]) => ({ i, n }))];
// 人数（3〜8・localStorage の burafugo-np・はじめ 4）
let NP = Math.max(3, Math.min(8, +localStorage.getItem('burafugo-np') || 4));
const RK = r => (r === BF.JK ? 'ジョーカー' : BF.RANKS[r]);
// 階段の名前（例：♠5〜7 の階段）
const KD = k => `${'♠♥♦♣'[k.s]}${RK(k.lo)}〜${RK(k.lo + k.n - 1)}`;
const KDC = (r, s) => '♠♥♦♣'[s] + RK(r);

let bombSel = new Set(), got = new Set(), playId = 0, wasMy = false, g, sel, claimR, giveSel, lastPlay, timers = [], chalT = null, bubbles = {}, logs = [], my, busyUntil = 0;

function later(fn, ms) { const t = setTimeout(fn, ms * SPEED); timers.push(t); return t; }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

// ---- 音とふるえ（右上の 🔊 で切りかえ・localStorage の burafugo-snd） ----
let snd = localStorage.getItem('burafugo-snd') !== '0', actx = null;
function tone(f, d, o = {}) {
  if (!snd || AUTO) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + (o.at || 0), os = actx.createOscillator(), gn = actx.createGain();
    os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(o.v || 0.12, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
    os.connect(gn).connect(actx.destination); os.start(t); os.stop(t + d + 0.02);
  } catch (_) {}
}
const buzz = ms => { if (!AUTO && navigator.vibrate) try { navigator.vibrate(ms); } catch (_) {} };
const SE = {
  pick: () => { tone(740, 0.06, { v: 0.08 }); buzz(6); },
  hide: () => { tone(520, 0.1, { to: 300, type: 'triangle', v: 0.1 }); buzz(12); },
  drop: () => { tone(300, 0.08, { to: 200, v: 0.07 }); buzz(6); },
  play: () => { tone(420, 0.07, { type: 'triangle', v: 0.09 }); tone(640, 0.09, { type: 'triangle', v: 0.09, at: 0.06 }); },
  pass: () => tone(260, 0.1, { v: 0.06 }),
  turn: () => { tone(880, 0.12, { v: 0.07 }); tone(1320, 0.16, { v: 0.05, at: 0.09 }); },
  chal: () => { tone(180, 0.28, { type: 'square', v: 0.08 }); buzz(30); },
  bad: () => { tone(330, 0.18, { type: 'sawtooth', to: 160, v: 0.07 }); },
  good: () => { tone(660, 0.1, { v: 0.09 }); tone(990, 0.18, { v: 0.08, at: 0.08 }); },
  give: () => tone(480, 0.08, { to: 360, type: 'triangle', v: 0.08 }),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { v: 0.08, at: i * 0.12 })),
};
$('sndBtn').textContent = snd ? '🔊' : '🔇';
$('sndBtn').onclick = () => { snd = !snd; localStorage.setItem('burafugo-snd', snd ? '1' : '0'); $('sndBtn').textContent = snd ? '🔊' : '🔇'; if (snd) SE.pick(); };
// ---- エフェクト（シンプルに：ゆれ・光・火花はなし。2026-12-12・本人） ----
const appR = () => $('app').getBoundingClientRect();
function shake() {}
function shakeOld(k = 1) { const a = $('app'); a.classList.remove('shake', 'shake2'); void a.offsetWidth; a.classList.add(k > 1 ? 'shake2' : 'shake'); }
function flash() {}
function flashOld(color) { const f = $('flash'); f.style.background = color; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
// 火花：画面上の点 (x, y)（#app の中の座標）から n 個
function sparks() {}
function sparksOld(x, y, n, colors, spread = 120) {
  const fx = $('fx');
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'), a = Math.random() * Math.PI * 2, r = spread * (0.4 + Math.random() * 0.8);
    d.className = 'spark';
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.style.background = colors[i % colors.length];
    const sz = 4 + Math.random() * 6; d.style.width = d.style.height = sz + 'px';
    d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r + 40}px)) scale(.2) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });
    fx.appendChild(d); setTimeout(() => d.remove(), 1300);
  }
}
function confetti() { const r = appR(); for (let k = 0; k < 3; k++) setTimeout(() => sparks(r.width * (0.2 + 0.3 * k), r.height * 0.3, 30, ['#ffd34d', '#ff5a6a', '#4dff8a', '#6ab8ff', '#c9a6ff'], 200), k * 180); }
// 大きいハンコの文字（BLUFF! など）
function stamp(text, cls, sub) {
  if (AUTO) return;
  const st = $('stamp');
  st.className = cls || ''; st.innerHTML = `<b>${text}</b>` + (sub ? `<small>${sub}</small>` : '');
  void st.offsetWidth; st.classList.add('on');
  clearTimeout(stamp.t); stamp.t = setTimeout(() => st.classList.remove('on'), 1300);
}
function centerOf(el) { const a = appR(), b = el.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 }; }
// うそが通った！（公開・自分で見せたとき）
function bluffFx(p) {
  stamp('BLUFF!', 'bluff', `${SHORT[p]} のうそが通った`);
  SE.bad(); shake(2); flash('#ffd34d55');
  const c = centerOf($('field')); sparks(c.x, c.y, 40, ['#ffd34d', '#ff5a6a', '#fff'], 170);
}
// 場が流れる：いま場にあるカードを右へはらう
function sweepField() {
  const f = $('field'), a = appR();
  [...f.querySelectorAll('.card')].forEach((el, i) => {
    const b = el.getBoundingClientRect(), cl = el.cloneNode(true);
    cl.style.position = 'absolute'; cl.style.left = (b.left - a.left) + 'px'; cl.style.top = (b.top - a.top) + 'px'; cl.style.margin = 0; cl.style.animation = 'none';
    cl.querySelectorAll('.lbl').forEach(x => x.remove());
    $('fx').appendChild(cl);
    cl.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${260 + i * 30}px, ${-30 - i * 10}px) rotate(${25 + i * 10}deg)`, opacity: 0 }], { duration: 480, delay: i * 40, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' });
    setTimeout(() => cl.remove(), 700);
  });
}


function cardEl(c, opt = {}) {
  const d = document.createElement('div');
  if (c < 0 || opt.back) { d.className = 'card back'; d.innerHTML = '<span class="q">?</span>'; }
  else if (BF.isBell(c)) { d.className = 'card bell'; d.innerHTML = '<span class="ix"><b>号令</b></span><span class="pip">🔔</span>'; }
  else if (BF.isJk(c)) { d.className = 'card joker'; d.innerHTML = '<span class="ix"><b>JK</b><i>★</i></span><span class="pip">🃏</span>'; }
  else {
    const s = c & 3;
    d.className = 'card' + (s === 1 || s === 2 ? ' red' : '');
    const st = '♠♥♦♣'[s];
    d.innerHTML = `<span class="ix"><b>${RK(BF.rankOf(c))}</b><i>${st}</i></span><span class="pip">${st}</span>`;
  }
  if (opt.cls) d.classList.add(...opt.cls.split(' ').filter(Boolean));
  if (opt.lbl) { const l = document.createElement('span'); l.className = 'lbl'; l.textContent = opt.lbl; d.appendChild(l); }
  return d;
}

// 遊んだ回数と人数を数える（Firebase の stats/{ゲーム}：p＝回数・u＝はじめて遊んだ端末の数。ROBIT のサイトに出す・2026-12-21・本人）。公開サイトだけ・開発者とテスターの端末は数えない
const playCount = (g) => { try {
  if (!/(^|\.)robit-devworks\.(com|github\.io)$/.test(location.hostname) || localStorage.getItem('skipgc') === 't' || localStorage.getItem('destroy-go-dev') === '1' || localStorage.getItem('destroy-go-tester') === '1') return;
  const U = 'https://destroy-go-default-rtdb.asia-southeast1.firebasedatabase.app/stats/' + g + '/', inc = JSON.stringify({ '.sv': { increment: 1 } });
  const put = (k) => fetch(U + k + '.json', { method: 'PUT', body: inc, keepalive: true }).catch(() => {});
  put('p'); const k = 'robit-played-' + g; if (!localStorage.getItem(k)) { localStorage.setItem(k, '1'); put('u'); }
  // 遊んだ時間（1 分ごとに m を +1・tu＝時間を数えはじめてから遊んだ端末の数。サイトの「1 人あたりの平均時間」・2026-12-22・本人）。画面が見えていて、3 分以内にさわった間だけ数える
  const t = 'robit-timed-' + g; if (!localStorage.getItem(t)) { localStorage.setItem(t, '1'); put('tu'); }
  if (!window.__robitTime) { window.__robitTime = 1; let last = Date.now(); const touch = () => { last = Date.now(); }; ['pointerdown', 'keydown', 'touchstart'].forEach((e) => addEventListener(e, touch, { passive: true, capture: true })); setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - last < 180000) put('m'); }, 60000); }
} catch (e) {} };
function start() {
  clearTimers(); chalEnd();
  playCount('burafugo');
  const np = ON ? ON.np : NP;
  g = BF.newGame({ np, seed: (Math.random() * 2 ** 31) | 0, rule: ruleNow(), human: ON ? ON.humans : AUTO ? -1 : 0, ev: true, bots: [BF.BASE, ...Array.from({ length: np - 1 }, (_, i) => PERS[i % 3])] });
  if (AUTO) g.human = 0; // 指摘・押しつけは画面と同じ流れで、手だけボット
  if (ON) { setNames(ON.names); hostReset(); } else setNames(cpuNames(np));
  if (!SER || SER.np !== np || SER.i >= SER.n) SER = { n: OPT.ser || 1, i: 0, np, pts: Array(np).fill(0) };
  resetUi();
  log(`${SHORT[g.turn]} から始めます`);
  render();
  later(loop, 600);
}
// 公開・非公開と、うそがばれたらだれからを組み合わせる（logic.js の nl-a・nl-a-rv・nl と同じ形）
const ruleNow = () => ({ bell: BELL_ON ? OPT.bell || 0 : 0, give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: OPT.lead === 'chal' ? undefined : 'next', reveal: !!OPT.reveal, mh: !!OPT.mh, jk: OPT.jk, ...Object.fromEntries(LOCAL.map(([k]) => [k, !!OPT[k]])) });
function resetUi() {
  got = new Set(); sel = new Map(); claimR = -1; giveSel = new Set(); lastPlay = null; bubbles = {}; logs = [];
  my = { lie: 0, lieOk: 0, caught: 0, trap: 0, chalOk: 0, chalNg: 0 };
  $('result').classList.remove('on');
}

// ---- 進める ----
function loop() {
  if (g.phase === 'over') serCount();
  drain();
  render();
  if (g.phase === 'over') return later(showResult, 1500);
  if (g.phase === 'chal') return chalStart();
  if (g.phase === 'give' && g.gv.from === 0) { // あなたが押しつける番
    if (AUTO) { BF.act(g, { t: 'give', cards: BF._internal.giveChoice(g, 0, g.gv.k) }); return later(loop, 300); }
    giveSel = new Set(); render(); if (ON) waitHuman(0, 25000); return;
  }
  if (g.phase === 'give' && remote(g.gv.from)) return waitHuman(g.gv.from, 25000);
  if (g.phase === 'bomb' && g.gv.from === 0) { // Q ボンバーの数字をえらぶ
    if (AUTO) { BF.act(g, { t: 'bomb', ranks: BF._internal.botBomb(g, 0, g.gv.k) }); return later(loop, 300); }
    bombSel = new Set(); render(); if (ON) waitHuman(0, 25000); return;
  }
  if (g.phase === 'bomb' && remote(g.gv.from)) return waitHuman(g.gv.from, 25000);
  if (g.phase === 'bid') { // 🔔 競り：人の札を待つ（フレンドマッチは 25 秒でおまかせ）
    const pend = BF.bidPending(g);
    if (AUTO && pend.includes(0)) { BF.act(g, { t: 'bid', p: 0, card: BF._internal.botBid(g, 0) }); return later(loop, 300); }
    if (pend.some(q => q === 0 || remote(q))) {
      if (pend.includes(0) && !giveSel.size) giveSel = new Set();
      render();
      if (ON && !bidT) bidT = later(() => { bidT = null; if (g.phase === 'bid') { BF.bidAuto(g); loop(); } }, 25000);
      if (ON) hostPub();
      return;
    }
    BF.bidAuto(g); return later(loop, 300); // 人がいない競り（号令をかけたのが自分など）はすぐ表に
  }
  if (bidT) { clearTimeout(bidT); bidT = null; }
  if (g.turn === 0 && g.hands[0].length && !g.passed[0]) {
    if (AUTO) {
      const mv = BF.choose(g, 0);
      if (mv && mv.bell !== undefined) { BF.act(g, { t: 'bell', card: mv.bell }); return later(loop, 500); }
      if (mv) mineNote(mv);
      BF.act(g, mv ? { t: 'play', up: mv.up, hidden: mv.hidden, r: mv.r, hr: mv.hr } : { t: 'pass' });
      return later(loop, 500);
    }
    for (const c of [...sel.keys()]) if (!g.hands[0].includes(c)) sel.delete(c); render(); if (ON) waitHuman(0, TURN_MS); return; // あなたの操作を待つ
  }
  if (g.phase === 'turn' && remote(g.turn) && g.hands[g.turn].length && !g.passed[g.turn]) return waitHuman(g.turn, TURN_MS); // 友だちの番
  // CPU が考える時間：出すときは 2.5〜3.5 秒（2026-12-12・本人：3 秒はほしい）・押しつけるときは 1.2 秒
  later(() => { BF.step(g); loop(); }, AUTO ? 650 : g.phase === 'give' || g.phase === 'bomb' || g.phase === 'bid' ? 1200 : 2500 + Math.random() * 1000);
}

// 出来事を文字と吹き出しにする
function drain() {
  const evs = g.ev.splice(0);
  if (ON && ON.host) hostEv(evs);
  for (const e of evs) {
    if (e.t === 'play') {
      lastPlay = { id: ++playId, p: e.p, r: e.r, n: e.n, up: e.up, hidden: e.hidden, kd: e.kd || null, shown: -1, res: '' }; SE.play();
      if (e.kd) {
        bub(e.p, `階段${e.hidden ? ' 伏' : ''}`);
        log(`${SHORT[e.p]}：${KD(e.kd)} の階段${e.hidden ? `（${KDC(e.kd.hr, e.kd.s)} を伏せた）` : ''}`);
      } else {
        bub(e.p, `${RK(e.r)}×${e.n}${e.hidden ? ' 伏' : ''}`);
        log(`${SHORT[e.p]}：${RK(e.r)} を ${e.n} 枚${e.hidden ? '（1 枚伏せ）' : ''}`);
      }
    } else if (e.t === 'bell') {
      bub(e.p, '🔔 号令！', 'red'); SE.chal(); flash('#ffd34d44');
      log(`${SHORT[e.p]}：🔔 号令の札！ ほかのみんなが 1 枚ずつ伏せて出す`);
      toast('🔔 号令！', 'gold', null, '号令をかけた人のほかのみんなが、手札から 1 枚えらんで伏せて出す。いちばん強い札を出した人が、全部引き取る');
      busyUntil = performance.now() + 1500 * SPEED;
    } else if (e.t === 'bid') {
      const best = e.picks.find(([q]) => q === e.taker)[1];
      log(`競り：${e.picks.map(([q, c]) => `${SHORT[q]} ${BF.name(c)}`).join('・')} → ${SHORT[e.taker]} が ${e.picks.length} 枚引き取る`);
      bub(e.taker, `${e.picks.length} 枚引き取り`, 'red'); SE.bad();
      if (e.taker === 0) e.picks.forEach(([, c]) => got.add(c));
      toast(e.taker === 0 ? 'あなたが引き取る…' : `${SHORT[e.taker]} が引き取る`, 'red', e.picks.map(([, c]) => c), `いちばん強いのは ${SHORT[e.taker]} の ${BF.name(best)}。場が流れて ${SHORT[e.taker]} から`);
      busyUntil = performance.now() + 2600 * SPEED;
    } else if (e.t === 'pass') { bub(e.p, 'パス'); log(`${SHORT[e.p]}：パス`); SE.pass(); }
    else if (e.t === 'nochal') {
      if (e.card !== undefined) { // 答え合わせ：伏せたカードを見せる
        if (lastPlay) { lastPlay.shown = e.card; lastPlay.res = e.lie ? 'bad' : 'good'; lastPlay.lbl = e.lie ? 'うそだった' : '本物'; }
        log(`だれも「うそ！」と言わなかった → 伏せたのは ${BF.name(e.card)}（${e.lie ? 'うそが通った！' : '本物'}）`);
        if (e.lie) { bub(e.p, 'BLUFF!', 'gold'); later(() => bluffFx(e.p), 350); } else later(SE.good, 200);
        busyUntil = performance.now() + (e.lie ? 1600 : 700) * SPEED;
      } else {
        log('だれも「うそ！」と言わなかった');
        // CPU は、うそが通ったら半分くらい自分で見せてじまんする
        if (e.p !== 0 && !GUEST() && !remote(e.p) && g.hid && g.hid[e.p] && g.hid[e.p].lie && Math.random() < 0.5) later(() => { if (BF.show(g, e.p)) { drain(); render(); } }, 900);
      }
      if (e.p === 0 && my.pend) { if (my.pend.lie) my.lieOk++; my.pend = null; }
    }
    else if (e.t === 'show') { // 非公開のとき、自分で見せた
      const onField = lastPlay && !lastPlay.gone && lastPlay.hidden && lastPlay.shown < 0 && lastPlay.p === e.p;
      if (onField) { lastPlay.shown = e.card; lastPlay.res = e.lie ? 'bad' : 'good'; lastPlay.lbl = e.lie ? 'うそだった' : '本物'; }
      log(`${SHORT[e.p]} が伏せたカードを見せた → ${BF.name(e.card)}（${e.lie ? 'うそが通っていた！' : '本物'}）`);
      if (e.lie) { bub(e.p, 'BLUFF!', 'gold'); bluffFx(e.p); } else SE.good();
      if (!onField) later(() => toast(e.lie ? 'BLUFF!' : '本物', e.lie ? 'gold' : '', e.card, `${SHORT[e.p]} が伏せていたカード`), e.lie ? 1100 : 0);
    }
    else if (e.t === 'chal') {
      bub(e.q, 'うそ！', 'red'); SE.chal(); flash('#e2394a55'); shake();
      later(e.lie ? SE.bad : SE.good, 450);
      if (lastPlay) { lastPlay.shown = e.card; lastPlay.res = e.lie ? 'bad' : 'good'; }
      log(`${SHORT[e.q]}：「うそ！」→ ${e.lie ? 'うそだった！' : '本物だった！'}（伏せたのは ${BF.name(e.card)}）`);
      if (e.p === 0) { if (e.lie) my.caught++; my.pend = null; }
      if (e.q === 0) { if (e.lie) my.chalOk++; else my.chalNg++; }
      later(() => toast(e.lie ? 'うそだった！' : '本物だった！', e.lie ? 'red' : 'gold', e.card,
        e.lie ? `${SHORT[e.p]} は ${SHORT[e.q]} から 1 枚押しつけられる。場が流れて ${SHORT[e.lead]} から`
              : `${SHORT[e.q]} は ${SHORT[e.p]} から 1 枚押しつけられる。場はそのまま、${SHORT[e.p]} の次の人の番`), 300);
      busyUntil = performance.now() + 2300 * SPEED;
    } else if (e.t === 'give' && e.why === 'seven') { // 7 渡し
      const seen = e.from === 0 || e.to === 0; if (seen) SE.give();
      if (e.to === 0) { e.cards.forEach(c => got.add(c)); toast('7 渡し', 'gold', e.cards, `${SHORT[e.from]} から渡された`); }
      else if (e.from === 0) toast('7 渡し', '', e.cards, `${SHORT[e.to]} に渡した`);
      bub(e.from, '7 渡し', 'gold');
      log(`${SHORT[e.from]} → ${SHORT[e.to]}：7 渡しで ${e.cards.length} 枚${seen ? '（' + e.cards.map(BF.name).join(' ') + '）' : ''}`);
    } else if (e.t === 'dump') {
      bub(e.p, '10 捨て', 'gold'); SE.give();
      log(`${SHORT[e.p]}：10 捨てで ${e.cards.length} 枚捨てた（${e.cards.map(BF.name).join(' ')}）`);
      toast('10 捨て', '', e.cards, `${SHORT[e.p]} が捨てた`);
    } else if (e.t === 'bomb') {
      const nm = e.ranks.map(RK).join('・');
      bub(e.p, 'Q ボンバー！', 'red'); SE.chal();
      const hs = e.hits.map(h => `${SHORT[h.p]} ${h.cards.length} 枚`).join('・') || 'だれも持っていなかった';
      log(`${SHORT[e.p]}：Q ボンバー！「${nm}」を全員が捨てる（${hs}）`);
      toast('Q ボンバー！', 'red', e.hits.flatMap(h => h.cards), `「${nm}」を全員が捨てる：${hs}`);
    } else if (e.t === 'back') { log(e.on ? `${SHORT[e.p]}：11 バック！流れるまで強さが逆` : `${SHORT[e.p]}：11 バック返し`); toast(e.on ? '11 バック！' : '11 バック返し', 'gold', null, '場が流れるまで強さが逆'); }
    else if (e.t === 'skip') { e.who.forEach(q => bub(q, 'とばされた')); log(`5 スキップ：${e.who.map(q => SHORT[q]).join('・')} をとばす`); }
    else if (e.t === 'give') {
      const seen = e.from === 0 || e.to === 0; if (seen) SE.give();
      if (e.to === 0) { e.cards.forEach(c => got.add(c)); toast('押しつけられた', 'gold', e.cards, `${SHORT[e.from]} から`); }
      else if (e.from === 0) toast('押しつけた', '', e.cards, `${SHORT[e.to]} に`);
      log(`${SHORT[e.from]} → ${SHORT[e.to]}：${e.cards.length} 枚押しつけ${seen ? '（' + e.cards.map(BF.name).join(' ') + '）' : ''}`);
    } else if (e.t === 'take') log(`${SHORT[e.q]} は場のカード ${e.cards.length} 枚を引き取る`);
    else if (e.t === 'flush') {
      log((e.why === '8' ? '8 切り！場が流れた' : e.why === 'sp3' ? 'スペ 3 返し！場が流れた' : e.why === 'top' ? `${RK(e.r)} より強いカードはない → 場が流れた` : 'みんなパス → 場が流れた') + (e.nl ? `（伏せて出したので ${SHORT[e.p]} の次の人から）` : ''));
      lastPlay = lastPlay && { ...lastPlay, gone: true };
    } else if (e.t === 'rev') { log(e.on ? '革命！強さが逆になった' : '革命返し！'); toast(e.on ? '革命！' : '革命返し！', 'gold'); }
    else if (e.t === 'out') { log(`${SHORT[e.p]}：${e.place} 位`); if (e.place < g.np) bub(e.p, `${e.place} 位！`, 'gold'); }
  }
}

function log(s) { logs.push(s); if (logs.length > 6) logs.shift(); }
function bub(p, s, cls) { bubbles[p] = { s, cls, t: performance.now() }; later(render, 1600); }
// 真ん中のお知らせ。card は 1 枚か配列。前のお知らせが出ている間は、終わってから出す
function toast(big, cls, card, sub) {
  const now = performance.now(), wait = (toast.end || 0) - now;
  if (wait > 50) return later(() => toast(big, cls, card, sub), wait / SPEED);
  const t = $('toast'), cards = [].concat(card ?? []).filter(c => c >= 0);
  t.innerHTML = `<div class="big ${cls || ''}">${big}</div>` + (sub ? `<div style="font-size:13px;line-height:1.5">${sub}</div>` : '');
  if (cards.length) { const w = document.createElement('div'); w.className = 'tcards'; cards.forEach(c => w.appendChild(cardEl(c))); t.appendChild(w); }
  const ms = 2000 * SPEED; toast.end = now + ms;
  t.classList.add('on'); t.onclick = () => { t.classList.remove('on'); toast.end = 0; };
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms);
}

// ---- うそ！の 5 秒 ----
function chalStart() {
  const pd = g.pend, wait = Math.max(0, busyUntil - performance.now()) / SPEED;
  if (wait > 0) return later(chalStart, wait);
  const bots = BF.botChal(g).map(q => ({ q, at: (900 + Math.random() * 3300) })); // CPU は 0.9〜4.2 秒のどこかで言う
  bots.sort((a, b) => a.at - b.at);
  const human = pd.p !== 0 && g.hands[0].length > 0;
  const LIMIT = 5000, t0 = performance.now();
  let done = false;
  const finish = q => { if (done) return; done = true; chalEnd(); BF.act(g, { t: 'chal', q }); later(loop, 350); };
  chalT = { finish, id: ++chalId };
  if (ON) hostPub();
  $('chalBar').classList.add('on');
  $('chalBtn').style.display = human ? '' : 'none';
  $('chalWait').textContent = human ? `${SHORT[pd.p]} の伏せたカードは本物？` : 'CPU が考えています…';
  const bar = $('tbar');
  const tick = () => { if (done) return; const f = 1 - (performance.now() - t0) / (LIMIT * SPEED); bar.style.width = Math.max(0, f * 100) + '%'; bar.style.background = f < 0.35 ? '#ff5a6a' : '#ffd34d'; requestAnimationFrame(tick); };
  tick();
  if (bots.length) later(() => finish(bots[0].q), bots[0].at);
  later(() => finish(-1), LIMIT);
  if (AUTO && human && Math.random() < 0.2) later(() => finish(0), 500);
}
function chalEnd() { chalT = null; $('chalBar').classList.remove('on'); }
$('chalBtn').onclick = () => {
  if (GUEST()) { if (chalT && !chalT.sent) { chalT.sent = 1; send({ t: 'chal' }); $('chalBtn').style.display = 'none'; $('chalWait').textContent = '「うそ！」を送りました'; } return; }
  if (chalT) chalT.finish(0);
};

// ---- あなたの操作 ----
function myTurn() { return g && g.phase === 'turn' && g.turn === 0 && g.hands[0].length > 0 && !g.passed[0] && !AUTO; }
function myGive() { return g && g.phase === 'give' && g.gv.from === 0 && !AUTO; }
function myBid() { return g && g.phase === 'bid' && BF.bidPending(g).includes(0) && !AUTO; }
function myBomb() { return g && g.phase === 'bomb' && g.gv.from === 0 && !AUTO; }

// タップ：えらぶ → もう一度で伏せる（ほかに伏せたカードがあればそれは表にもどす）→ もう一度で表にもどす
function tapCard(c) {
  if (myBid()) { if (BF.isBell(c)) return; giveSel = new Set([c]); SE.pick(); return render(); }
  if (myGive()) {
    if (!giveSel.has(c)) { if (giveSel.size >= g.gv.k && g.gv.k === 1) giveSel.clear(); if (giveSel.size < g.gv.k) giveSel.add(c); SE.pick(); }
    return render();
  }
  if (!myTurn()) return;
  const s = sel.get(c);
  if (!s) { sel.set(c, 'up'); SE.pick(); }
  else if (s === 'up') { for (const [x, v] of sel) if (v === 'hid') sel.set(x, 'up'); sel.set(c, 'hid'); SE.hide(); }
  else { sel.set(c, 'up'); SE.pick(); }
  claimR = -1;
  render();
}
// 下にスワイプ：えらぶのをやめる
function unpick(c) {
  if (myGive() || myBid()) { giveSel.delete(c); SE.drop(); return render(); }
  if (!myTurn()) return;
  if (sel.has(c)) SE.drop();
  sel.delete(c); claimR = -1; render();
}
function bindCard(el, c) {
  let y0 = null, x0 = 0, moved = false;
  el.onpointerdown = e => { y0 = e.clientY; x0 = e.clientX; moved = false; try { el.setPointerCapture(e.pointerId); } catch (_) {} };
  el.onpointermove = e => {
    if (y0 === null) return;
    const dy = e.clientY - y0;
    if (Math.abs(dy) > 6 || Math.abs(e.clientX - x0) > 6) moved = true;
    if (dy < 0 && (sel.has(c) || giveSel.has(c))) { el.style.transition = 'none'; el.style.transform = `translateY(${Math.max(dy, -70) - 14}px) scale(${1 + Math.min(-dy, 70) / 500})`; }
    if (dy > 0 && (sel.has(c) || giveSel.has(c))) { el.style.transition = 'none'; el.style.transform = `translateY(${Math.min(dy, 60) - 14}px) rotate(${Math.min(dy, 60) / 12}deg)`; el.style.opacity = dy > 28 ? 0.45 : 1; }
  };
  const end = e => {
    if (y0 === null) return;
    const dy = e.clientY - y0; y0 = null;
    el.style.transition = ''; el.style.transform = ''; el.style.opacity = '';
    if (e.type === 'pointercancel') return;
    if (dy > 28) unpick(c);
    else if (dy < -45 && (sel.has(c) || giveSel.has(c))) { if (!$('playBtn').disabled) $('playBtn').click(); else { shake(); SE.drop(); } } // 上にスワイプで出す
    else if (!moved || Math.abs(dy) < 12) tapCard(c);
  };
  el.onpointerup = end; el.onpointercancel = end;
}

function current() {
  const up = [...sel].filter(([, v]) => v === 'up').map(([c]) => c);
  const hid = [...sel].find(([, v]) => v === 'hid');
  const hidden = hid ? hid[0] : -1;
  const r = up.length ? BF.upRank(up) : claimR;
  return { up, hidden, r, hr: claimR };
}

// いま出そうとしている手がうそか（階段は伏せたカードの数字とマークまで）
function curLie(cur) {
  if (cur.hidden < 0) return false;
  const k = BF.kdRead(g, cur.up, cur.hidden, cur.hr);
  return k ? BF.kdLie(k, cur.hidden) : !BF.isJk(cur.hidden) && BF.rankOf(cur.hidden) !== cur.r;
}
function mineNote(mv) {
  if (mv.hidden < 0) { my.pend = null; return; }
  const lie = curLie(mv);
  if (lie) my.lie++; else my.trap++;
  my.pend = { lie };
}

$('playBtn').onclick = () => {
  if (myBomb()) { if (bombSel.size !== g.gv.k) return; const ranks = [...bombSel]; bombSel = new Set(); return doAct({ t: 'bomb', ranks }); }
  if (myBid()) { if (giveSel.size !== 1) return; const card = [...giveSel][0]; giveSel = new Set(); return doAct({ t: 'bid', p: 0, card }); }
  if (myGive()) {
    if (giveSel.size !== g.gv.k) return;
    const cards = [...giveSel]; giveSel = new Set();
    return doAct({ t: 'give', cards });
  }
  if (!myTurn()) return;
  const cur = current();
  if (cur.up.length === 1 && cur.hidden < 0 && BF.isBell(cur.up[0])) { sel = new Map(); return doAct({ t: 'bell', card: cur.up[0] }); }
  if (BF.checkPlay(g, 0, cur.up, cur.hidden, cur.r, cur.hr)) return;
  mineNote(cur);
  const sels = [...document.querySelectorAll('#hand .card.up, #hand .card.hid')];
  if (sels.length) { const rs = sels.map(x => x.getBoundingClientRect()); const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)); srcRect = { left: l, top: t, width: Math.max(...rs.map(r => r.right)) - l, height: rs[0].height }; }
  got = new Set(); sel = new Map(); claimR = -1;
  doAct({ t: 'play', ...cur });
};
$('showBtn').onclick = () => { if (GUEST()) { send({ t: 'show' }); $('showBtn').hidden = true; return; } if (BF.show(g, 0)) { drain(); render(); } };
$('passBtn').onclick = () => {
  if (!myTurn() || !g.field) return;
  sel = new Map();
  doAct({ t: 'pass' });
};

// 出したカードを、出した人の席（あなたは手札）から場へ飛ばす
let srcRect = null; // あなたが出したカードの元の位置
function flyIn(els, p) {
  const a = appR();
  const from = p === 0 ? (srcRect || $('hand').getBoundingClientRect()) : ($('opps').querySelector(`[data-p="${p}"]`) || $('opps')).getBoundingClientRect();
  els.forEach((el, i) => {
    const b = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (b.left + b.width / 2), dy = from.top + from.height / 2 - (b.top + b.height / 2);
    el.animate([
      { transform: `translate(${dx * 0.35}px, ${dy * 0.35}px)`, opacity: 0 },
      { transform: 'none', opacity: 1 },
    ], { duration: 220, delay: i * 40, easing: 'ease-out', fill: 'backwards' });
  });
  srcRect = null;
}

// ---- 描く ----
const pdClaim = pd => (pd.kd ? `${SHORT[pd.p]}：「<b>${KD(pd.kd)}</b> の階段」` : `${SHORT[pd.p]}：「<b>${RK(pd.r)}</b> を ${pd.n} 枚」`);
// 順番の印：はじめに出した人が ①、そこから出す順に ②③…（2026-12-13・本人）
const ORD = '①②③④⑤⑥⑦⑧';
const ordOf = p => (g && g.first != null ? ORD[(p - g.first + g.np) % g.np] + ' ' : '');
function render() {
  if (!g) return;
  const now = performance.now();
  // 相手
  const opps = $('opps'); opps.innerHTML = '';
  const many = g.np > 4; opps.classList.toggle('many', many);
  // 左上から ①②③… の順に並べる（2026-12-13・本人）
  const seats = Array.from({ length: g.np - 1 }, (_, i) => i + 1);
  if (g.first != null) seats.sort((a, b) => (a - g.first + g.np) % g.np - (b - g.first + g.np) % g.np);
  for (const p of seats) {
    const d = document.createElement('div'), n = g.hands[p].length, place = g.out.indexOf(p);
    d.dataset.p = p;
    d.className = 'opp' + (g.phase === 'turn' && g.turn === p && place < 0 ? ' turn' : '') + (place >= 0 ? ' out' : '');
    d.innerHTML = `<div class="nm">${ordOf(p)}${NAMES[p]}</div><div class="ct">${place >= 0 ? (place + 1) + ' 位' : n + ' 枚' + (g.phase === 'turn' && g.turn === p ? (many ? '・…' : '・考え中…') : '')}${g.single[p] ? '' : many ? '・伏済' : '・1 枚伏せ済'}</div><div class="mini">${'<i></i>'.repeat(Math.min(n, many ? 9 : 13))}</div>`;
    if (place >= 0) d.insertAdjacentHTML('beforeend', `<span class="tag win">${place + 1} 位</span>`);
    else if (g.passed[p] && g.field) d.insertAdjacentHTML('beforeend', '<span class="tag pass">パス</span>');
    const b = bubbles[p];
    if (b && now - b.t < 1500) { d.insertAdjacentHTML('beforeend', `<div class="bub ${b.cls || ''}">${b.s}</div>`); }
    opps.appendChild(d);
  }
  $('rev').hidden = !g.rev && !g.back; $('rev').textContent = [g.rev ? '革命中' : '', g.back ? '11 バック' : ''].filter(Boolean).join('・');
  const sr = serNow(); $('serChip').hidden = !sr || sr.n < 2; if (sr) $('serChip').textContent = `${Math.min(sr.i + (g.phase === 'over' ? 0 : 1), sr.n)}/${sr.n} 戦`;
  // 場
  const f = $('field'); f.innerHTML = '';
  const lp = lastPlay;
  if (lp && !lp.gone && g.field) {
    $('claim').innerHTML = lp.kd ? `${SHORT[lp.p]}：「<b>${KD(lp.kd)}</b> の階段」` : `${SHORT[lp.p]}：「<b>${RK(lp.r)}</b> を ${lp.n} 枚」`;
    const fresh = f.dataset.k !== String(lp.id), flip = lp.shown >= 0 && !lp.flipped;
    f.dataset.k = lp.id;
    const els = (lp.kd ? [...lp.up].sort((a, b) => BF.rankOf(a) - BF.rankOf(b)) : lp.up).map(c => cardEl(c));
    if (lp.hidden) {
      const he = lp.shown >= 0 ? cardEl(lp.shown, { cls: lp.res + (flip ? ' flip' : ''), lbl: lp.lbl || (lp.res === 'bad' ? 'うそ！' : '本物') }) : cardEl(-1, { lbl: lp.kd ? KDC(lp.kd.hr, lp.kd.s) + '？' : '伏せた' });
      if (lp.kd) els.splice(lp.up.filter(c => BF.rankOf(c) < lp.kd.hr).length, 0, he); else els.push(he); // 階段は伏せたカードを言った数字の場所に
      if (flip) lp.flipped = true;
    }
    els.forEach(el => f.appendChild(el));
    if (fresh && !AUTO) flyIn(els, lp.p);
  } else if (g.phase === 'chal' && g.pend) {
    const pd = g.pend;
    $('claim').innerHTML = pdClaim(pd);
    for (const c of pd.up) f.appendChild(cardEl(c));
    f.appendChild(cardEl(-1, { lbl: '伏せた' }));
  } else {
    $('claim').innerHTML = g.phase === 'over' ? '' : `場は空き — <b style="font-size:15px">${SHORT[g.turn]}</b> から`;
    f.innerHTML = '<div class="empty">（だれも出していない）</div>'; f.dataset.k = '';
  }
  if (g.phase === 'chal' && g.pend && lp) { // 指摘を待っている間
    $('claim').innerHTML = pdClaim(g.pend);
  }
  $('log').innerHTML = logs.map(s => `<div>${s}</div>`).join('');
  // 自分
  const place = g.out.indexOf(0);
  $('meTop').className = 'meTop' + (myTurn() || myGive() ? ' turn' : '');
  $('meInfo').textContent = ordOf(0) + (place >= 0 ? `${place + 1} 位！` : `手札 ${g.hands[0].length} 枚・1 枚出しの伏せ：${g.single[0] ? 'あと 1 回' : '使った'}`);
  const h = $('hand'); h.innerHTML = '';
  const hk = c => (BF.isBell(c) ? 998 : BF.isJk(c) ? 999 : (c % 52) * 2 + (c >= 52)); // 2 組のときも数字の順・ジョーカーは右はし
  const hand = [...g.hands[0]].sort((a, b) => hk(a) - hk(b));
  // 9 枚以上は 2 段。はばに入らないときは少し重ねる
  const rows = hand.length > 8 ? 2 : 1, per = Math.ceil(hand.length / rows) || 1;
  const W = (h.clientWidth || 360) - 8, cw = 50, step = per > 1 ? Math.min(cw + 5, (W - cw) / (per - 1)) : 0;
  for (let r = 0; r < rows; r++) {
    const row = document.createElement('div'); row.className = 'row';
    hand.slice(r * per, (r + 1) * per).forEach((c, i) => {
      const s = sel.get(c);
      const el = cardEl(c, { cls: (myGive() || myBid() ? (giveSel.has(c) ? 'pick' : '') : (s || '')) + (got.has(c) ? ' got' : ''), lbl: got.has(c) ? 'もらった' : '' });
      if (i) el.style.marginLeft = (step - cw) + 'px';
      bindCard(el, c);
      row.appendChild(el);
    });
    h.appendChild(row);
  }
  const mine = myTurn() || myGive() || myBomb();
  if (mine && !wasMy) SE.turn();
  wasMy = mine;
  $('me').classList.toggle('turn', mine);
  const fx = g.gv && g.gv.fx;
  $('meTop').querySelector('.nm').textContent = myBid() ? 'あなた：🔔 競り' : myBomb() ? 'あなた：Q ボンバー' : myGive() ? (fx === 'seven' ? 'あなた：7 渡し' : fx === 'ten' ? 'あなた：10 捨て' : 'あなた：押しつける') : myTurn() ? 'あなたの番' : 'あなた';
  // ボタンと説明
  const ranks = $('ranks'), hint = $('hint'), pb = $('playBtn'), ps = $('passBtn');
  ranks.hidden = true; hint.className = 'hint';
  if (myBid()) {
    hint.textContent = `🔔 競り：手札から 1 枚えらんで伏せて出す。いちばん強い札を出した人が、みんなの札を全部引き取る${g.hands[0].filter(c => !BF.isBell(c)).length === 1 ? '（最後の 1 枚。引き取らなければ上がり）' : ''}`;
    pb.textContent = giveSel.size ? `${BF.name([...giveSel][0])} を伏せて出す` : '1 枚えらんで'; pb.disabled = giveSel.size !== 1; ps.disabled = true;
  } else if (myBomb()) {
    ranks.hidden = false; ranks.innerHTML = '';
    for (let r = 0; r < 13; r++) {
      const b = document.createElement('button'); b.textContent = RK(r); if (bombSel.has(r)) b.className = 'on';
      b.onclick = () => { if (bombSel.has(r)) bombSel.delete(r); else { if (bombSel.size >= g.gv.k) bombSel.delete([...bombSel][0]); bombSel.add(r); } SE.pick(); render(); };
      ranks.appendChild(b);
    }
    hint.textContent = `Q ボンバー：全員が捨てる数字を ${g.gv.k} つえらんで（${bombSel.size}/${g.gv.k}）`;
    pb.textContent = 'ボンバー！'; pb.disabled = bombSel.size !== g.gv.k; ps.disabled = true;
  } else if (myGive()) {
    hint.textContent = fx === 'seven' ? `7 渡し：${SHORT[g.gv.to]} に渡すカードを ${g.gv.k} 枚えらんで（${giveSel.size}/${g.gv.k}）`
      : fx === 'ten' ? `10 捨て：捨てるカードを ${g.gv.k} 枚えらんで（${giveSel.size}/${g.gv.k}）`
      : `${SHORT[g.gv.to]} に押しつけるカードを ${g.gv.k} 枚えらんで（${giveSel.size}/${g.gv.k}）・下にスワイプでもどす`;
    pb.textContent = fx === 'seven' ? '渡す' : fx === 'ten' ? '捨てる' : '押しつける'; pb.disabled = giveSel.size !== g.gv.k; ps.disabled = true;
  } else if (myTurn()) {
    const cur = current();
    ps.disabled = !g.field;
    if (!sel.size) {
      hint.textContent = g.field ? (g.field.kd ? `${KD({ lo: g.field.r, n: g.field.n, s: 0 }).slice(1)} より強い ${g.field.n} 枚の階段（同じマークで続いた数字）。タップ：えらぶ→伏せる・↑出す` : `${RK(g.field.r)} より強い数字を ${g.field.n} 枚。タップ：えらぶ→伏せる・↑出す・↓もどす`) : 'あなたから。タップ：えらぶ→伏せる・↑出す・↓もどす';
      pb.textContent = '出す'; pb.disabled = true;
    } else if (cur.up.length === 1 && cur.hidden < 0 && BF.isBell(cur.up[0])) {
      hint.textContent = '号令の札：場に関係なく出せる。ほかのみんなが 1 枚ずつ伏せて出し、いちばん強い札を出した人が全部引き取る';
      pb.textContent = '🔔 号令をかける'; pb.disabled = false;
    } else {
      if (!cur.up.length && cur.hidden >= 0) { // 1 枚だけ伏せる：何と言うかえらぶ
        ranks.hidden = false; ranks.innerHTML = '';
        for (let r = 0; r < 13; r++) {
          if (!BF.beats(g, r, 1)) continue;
          const b = document.createElement('button'); b.textContent = RK(r); if (r === claimR) b.className = 'on';
          b.onclick = () => { claimR = r; render(); };
          ranks.appendChild(b);
        }
      }
      const kd = BF.kdRead(g, cur.up, cur.hidden, cur.hr);
      if (kd && cur.hidden >= 0 && kd.opts.length > 1) { // 階段の端を伏せる：上か下か、何と言うかえらぶ
        ranks.hidden = false; ranks.innerHTML = '';
        for (const r of kd.opts) {
          const b = document.createElement('button'); b.textContent = KDC(r, kd.s) + ' と言う'; if (r === claimR) b.className = 'on';
          b.onclick = () => { claimR = r; render(); };
          ranks.appendChild(b);
        }
      }
      const why = BF.checkPlay(g, 0, cur.up, cur.hidden, cur.r, cur.hr);
      const n = cur.up.length + (cur.hidden >= 0 ? 1 : 0);
      if (why) { hint.textContent = why; hint.className = 'hint err'; pb.textContent = '出す'; pb.disabled = true; }
      else {
        const lie = curLie(cur);
        hint.textContent = cur.hidden >= 0 ? (kd ? `伏せたカードを ${KDC(kd.hr, kd.s)} と言う。` : '') + (lie ? '伏せたカードはうそ。ばれたら 1 枚押しつけられる' : '伏せたカードは本物。「うそ！」と言った人に 1 枚押しつけられる。伏せると、流れたときに先手を取れない') : '';
        pb.textContent = kd ? `${KD(kd)} の階段を出す${cur.hidden >= 0 ? '（1 枚伏せ）' : ''}` : `${RK(cur.r)} を ${n} 枚出す${cur.hidden >= 0 ? '（1 枚伏せ）' : ''}`; pb.disabled = false;
      }
    }
  } else {
    pb.textContent = '出す'; pb.disabled = true; ps.disabled = true;
    hint.textContent = g.phase === 'over' ? '' : place >= 0 ? '上がり！ ほかの人を待っています' : g.phase === 'chal' ? '' : g.phase === 'bid' ? '🔔 競り：みんなが札をえらんでいます…' : `${SHORT[g.turn]} の番`;
  }
  // 非公開で、あなたの伏せカードが通ったら「見せる」
  const sb = $('showBtn'), canShow = !AUTO && g.hid && g.hid[0] && g.phase !== 'over';
  sb.hidden = !canShow;
  if (canShow) sb.textContent = g.hid[0].lie ? '😏 うそを見せつける（BLUFF!）' : '👁 伏せたカードを見せる';
  if (ON && ON.host) hostPub();
}

// 勝ち点（1 位 = 人数−1 点 … 最下位 0 点）を数える（試合ごとに 1 回）
function serCount() {
  if (GUEST() || !g || g.counted || !SER) return;
  g.counted = true;
  g.out.forEach((p, i) => { SER.pts[p] += g.np - 1 - i; });
  SER.i++;
}
const serNow = () => (GUEST() ? g && g.sr : SER);
function showResult() {
  chalEnd(); serCount();
  const sr = serNow(), np = g.np, multi = sr && sr.n > 1;
  const rows = g.out.map((p, i) => `<tr class="${p === 0 ? 'me' : ''}"><td>${(['🥇', '🥈', '🥉'][i] || (i + 1) + ' 位')}</td><td>${NAMES[p]}</td><td class="n">${multi ? '+' + (np - 1 - i) + ' 点' : ''}</td></tr>`).join('');
  if (g.out[0] === 0) SE.win();
  let html = (multi ? `<h3>第 ${sr.i}/${sr.n} 戦</h3>` : '') + `<table>${rows}</table>`;
  if (multi) {
    const order = sr.pts.map((v, p) => [v, p]).sort((a, b) => b[0] - a[0]);
    const done = sr.i >= sr.n;
    html += `<h3>${done ? '🏆 総合順位（勝ち点）' : '勝ち点（いまの合計）'}</h3><table>` + order.map(([v, p], k) => {
      const place = order.findIndex(x => x[0] === v) + 1; // 同点は同じ順位
      return `<tr class="${p === 0 ? 'me' : ''}"><td>${done ? (['🥇', '🥈', '🥉'][place - 1] || place + ' 位') : place + ' 位'}</td><td>${NAMES[p]}</td><td class="n">${v} 点</td></tr>`;
    }).join('') + '</table>';
    if (done && order[0][1] === 0) html += '<p style="color:#ffd34d;font-weight:700;text-align:center">総合優勝！</p>';
  }
  html += `<div style="font-size:13px;line-height:1.7;margin-top:10px;opacity:.9">あなた：うそ ${my.lie} 回（通った ${my.lieOk}・ばれた ${my.caught}）・本物を伏せた ${my.trap} 回<br>「うそ！」 当たり ${my.chalOk}・はずれ ${my.chalNg}</div>`;
  $('resBody').innerHTML = html;
  const more = sr && sr.i < sr.n;
  $('again').hidden = GUEST(); $('again').textContent = more ? `次の試合へ（第 ${sr.i + 1}/${sr.n} 戦）` : multi ? '新しい勝負をはじめる' : 'もう一度';
  $('optBtn2').hidden = GUEST();
  $('leaveBtn').hidden = false; $('leaveBtn').textContent = ON ? '部屋を出る' : 'タイトルへ';
  if (GUEST()) $('resBody').insertAdjacentHTML('beforeend', `<p style="font-size:13px;opacity:.85">部屋を作った人が「${more ? '次の試合へ' : 'もう一度'}」を押すと、次の試合が始まります</p>`);
  $('result').classList.add('on');
  window.__BF_DONE = (window.__BF_DONE || 0) + 1;
}
// ===== フレンドマッチ（Firebase・2026-12-13・本人） =====
// 部屋を作った人（ホスト）のブラウザが審判役：試合（g）を持ち、友だちには席ごとに見える分だけ（view）を送る。
// 友だちは操作（a）を送るだけ。ホストはいつも席 0。空いた席は CPU。
// DB：burafugo/rooms/{4 けた}/i（部屋の情報）・m/{uid}（入った人）・p/{uid}（つながっている）・v/{uid}（見える分）・a/{uid}（操作）
const TURN_MS = 45000; // 自分の番の持ち時間（すぎると自動で出す）
let bidT = null, SER = null, ON = null, chalId = 0, humT = null, humSeat = -1, gView = null;
const GUEST = () => !!(ON && !ON.host);
const remote = p => !!(ON && ON.host && ON.uidOf[p]);
const roomP = c => 'burafugo/rooms/' + c;
function doAct(a) {
  if (GUEST()) return send(a);
  if (!BF.act(g, a)) return;
  clearHum(); loop();
}
// ---- ホスト ----
function clearHum() { if (humT) clearTimeout(humT); humT = null; humSeat = -1; }
// 人の番を待つ（いなくなった人は 2.5 秒で CPU が代わる・時間切れも CPU）
function waitHuman(p, ms) {
  clearHum(); humSeat = p;
  const here = p === 0 || (ON.pres && ON.pres[ON.uidOf[p]]);
  humT = later(() => { humT = null; humSeat = -1; if (chalT) return; BF.step(g); loop(); }, here ? ms : 2500);
  hostPub();
}
function hostReset() { ON.evK = {}; ON.evL = {}; ON.last = {}; ON.gid = (ON.gid || 0) + 1; }
const rotP = (p, s, n) => (typeof p === 'number' && p >= 0 ? (p - s + n) % n : p);
function hostEv(evs) {
  for (const s of ON.guestSeats) {
    const L = ON.evL[s] = ON.evL[s] || [];
    for (const e of evs) {
      const x = { ...e };
      for (const k of ['p', 'q', 'from', 'to', 'lead']) if (k in x) x[k] = rotP(x[k], s, g.np);
      if (e.t === 'give' && e.from !== s && e.to !== s) x.cards = e.cards.map(() => -1); // 押しつけたカードは、渡した人ともらった人だけ
      if (e.t === 'draw' && e.p !== s) x.c = -1;
      if (e.hits) x.hits = e.hits.map(h => ({ ...h, p: rotP(h.p, s, g.np) }));
      if (e.who) x.who = e.who.map(q => rotP(q, s, g.np));
      if (e.picks) { x.picks = e.picks.map(([q, c]) => [rotP(q, s, g.np), c]); x.taker = rotP(e.taker, s, g.np); }
      L.push({ k: ON.evK[s] = (ON.evK[s] || 0) + 1, e: x });
    }
    if (L.length > 40) L.splice(0, L.length - 40);
  }
}
function viewOf(s) {
  const n = g.np, R = p => rotP(p, s, n), A = a => a.map((_, i) => a[(i + s) % n]);
  return {
    np: n, decks: g.decks, rule: g.rule, lim: g.lim, rev: g.rev, phase: g.phase, turn: R(g.turn), first: R(g.first),
    hands: A(g.hands).map((h, i) => (i ? h.map(() => -1) : h.slice())),
    out: g.out.map(R), passed: A(g.passed), single: A(g.single),
    field: g.field && { ...g.field, by: R(g.field.by) },
    pend: g.pend && { p: R(g.pend.p), r: g.pend.r, n: g.pend.n, up: g.pend.up.slice(), kd: g.pend.kd },
    gv: g.gv && { from: R(g.gv.from), to: R(g.gv.to), k: g.gv.k, fx: g.gv.fx },
    back: g.back,
    bid: g.bid && { from: R(g.bid.from), who: g.bid.who.map(R), picks: Object.fromEntries(Object.keys(g.bid.picks).map(q => [R(+q), -1])) }, // 競り（だれが出したかだけ）
    sr: SER && { n: SER.n, i: SER.i, pts: A(SER.pts) }, // 勝ち点
    hid: g.hid && g.hid[s] ? { 0: g.hid[s] } : null,
    co: chalT && g.phase === 'chal' ? chalT.id : 0, // 「うそ！」の 5 秒が始まった印
    wt: humSeat >= 0 ? R(humSeat) : -1, // だれの操作を待っているか
    names: A(ON.names),
  };
}
function hostPub() {
  if (!ON || !ON.host || !g) return;
  for (const s of ON.guestSeats) {
    const u = ON.uidOf[s], body = JSON.stringify({ st: viewOf(s), ev: ON.evL[s] || [] });
    if (ON.last[u] === body) continue;
    ON.last[u] = body;
    ON.net.set(roomP(ON.code) + '/v/' + u, { gid: ON.gid, s: body }).catch(() => {});
  }
}
// 友だちの操作
function onRemote(s, a) {
  if (!g || g.phase === 'over') return;
  if (a.t === 'chal') { if (chalT && g.phase === 'chal' && g.pend && g.pend.p !== s && g.hands[s].length) chalT.finish(s); return; }
  if (a.t === 'show') { if (BF.show(g, s)) { drain(); render(); } return; }
  if (a.t === 'bomb') { if (g.phase === 'bomb' && g.gv.from === s && BF.act(g, { t: 'bomb', ranks: a.ranks })) { clearHum(); loop(); } return; }
  if (a.t === 'give') { if (g.phase === 'give' && g.gv.from === s && Array.isArray(a.cards) && BF.act(g, { t: 'give', cards: a.cards })) { clearHum(); loop(); } return; }
  if (a.t === 'bid') { if (g.phase === 'bid' && BF.act(g, { t: 'bid', p: s, card: a.card })) loop(); else { ON.last = {}; hostPub(); } return; }
  if (g.phase !== 'turn' || g.turn !== s) return;
  if (a.t === 'bell') { if (BF.act(g, { t: 'bell', card: a.card })) { clearHum(); loop(); } return; }
  const ok = a.t === 'pass' ? BF.act(g, { t: 'pass' }) : a.t === 'play' && Array.isArray(a.up) && BF.act(g, { t: 'play', up: a.up, hidden: a.hidden, r: a.r, hr: a.hr });
  if (ok) { clearHum(); loop(); } else { ON.last = {}; hostPub(); } // 出せなかったら、いまの形を送りなおす
}
// ---- 友だち（ゲスト） ----
function send(a) { ON.net.set(roomP(ON.code) + '/a/' + ON.uid, { k: ++ON.ak, j: JSON.stringify(a) }).catch(() => fmToast('送れませんでした')); }
function onView(v) {
  if (!v || !v.s) return;
  let d; try { d = JSON.parse(v.s); } catch (_) { return; }
  if (v.gid !== ON.gid) { ON.gid = v.gid; ON.evSeen = 0; ON.overShown = 0; clearTimers(); chalEnd(); resetUi(); }
  const evs = (d.ev || []).filter(x => x.k > ON.evSeen).map(x => x.e);
  if (d.ev && d.ev.length) ON.evSeen = Math.max(ON.evSeen, d.ev[d.ev.length - 1].k);
  g = d.st; g.ev = evs; g.human = 0;
  setNames(g.names.map(n => n));
  if (ON.evSeen0 !== ON.gid) { ON.evSeen0 = ON.gid; log(`${SHORT[g.turn]} から始めます`); }
  for (const c of [...sel.keys()]) if (!g.hands[0].includes(c)) sel.delete(c);
  for (const c of [...giveSel]) if (!g.hands[0].includes(c)) giveSel.delete(c);
  drain(); render();
  if (g.phase === 'chal' && g.co && g.co !== ON.co) { ON.co = g.co; guestChal(); }
  else if (g.phase !== 'chal') chalEnd();
  if (g.phase === 'over' && !ON.overShown) { ON.overShown = 1; later(showResult, 1500); }
}
function guestChal() {
  const pd = g.pend, human = pd.p !== 0 && g.hands[0].length > 0, LIMIT = 5000, t0 = performance.now();
  chalT = { id: g.co };
  $('chalBar').classList.add('on');
  $('chalBtn').style.display = human ? '' : 'none';
  $('chalWait').textContent = human ? `${SHORT[pd.p]} の伏せたカードは本物？` : 'みんなが考えています…';
  const me = chalT, bar = $('tbar');
  const tick = () => { if (chalT !== me) return; const f = 1 - (performance.now() - t0) / LIMIT; bar.style.width = Math.max(0, f * 100) + '%'; bar.style.background = f < 0.35 ? '#ff5a6a' : '#ffd34d'; if (f > 0) requestAnimationFrame(tick); };
  tick();
}
// ---- 部屋（ロビー） ----
const fmMsg = t => { $('fmMsg').textContent = t || ''; };
function fmToast(t) { fmMsg(t); toast(t, 'red'); }
const myName = () => ($('fmName').value || '').trim().slice(0, 8) || 'ななし';
function fmOpen() {
  $('fmName').value = localStorage.getItem('burafugo-name') || '';
  $('fmNp').textContent = NP;
  $('fmMenu').hidden = false; $('fmLobby').hidden = true; fmMsg('');
  if (!BFNET.allowed) fmMsg('フレンドマッチは公開サイトでだけ遊べます（この試作版では使えません）');
  $('fmMake').disabled = $('fmJoin').disabled = !BFNET.allowed;
  $('fm').classList.add('on');
}
async function fmMake() {
  localStorage.setItem('burafugo-name', myName()); fmMsg('部屋を作っています…');
  try {
    const net = await BFNET.net(), now = Date.now();
    let code = '';
    for (let i = 0; i < 12 && !code; i++) {
      const c = String(1000 + Math.floor(Math.random() * 9000)), cur = await net.get(roomP(c) + '/i');
      if (!cur || cur.h === net.uid || now - (cur.t || 0) > 3 * 3600e3) code = c; // 3 時間より古い部屋は使いなおす
    }
    if (!code) throw new Error('code');
    await net.set(roomP(code) + '/i', { h: net.uid, np: NP, t: net.TS, st: 'wait', gid: 0 });
    const i = await net.get(roomP(code) + '/i');
    ON = { net, code, host: true, uid: net.uid, np: NP, t0: i.t, uidOf: {}, seatOf: {}, ak: {}, guestSeats: [], pres: {}, mem: {}, offs: [] };
    await fmEnter(net, code);
    ON.offs.push(net.on(roomP(code) + '/m', m => { ON.mem = m || {}; fmLobby(); }));
    ON.offs.push(net.on(roomP(code) + '/a', a => { if (!a || !g) return; for (const u in a) { const s = ON.seatOf[u], x = a[u]; if (s == null || !x || !(x.k > (ON.ak[u] || 0))) continue; ON.ak[u] = x.k; let d; try { d = JSON.parse(x.j); } catch (_) { continue; } onRemote(s, d); } }));
    fmShowLobby();
  } catch (e) { ON = null; fmMsg('部屋を作れませんでした（つながりません）'); }
}
async function fmJoin() {
  const code = ($('fmCode').value || '').replace(/\D/g, '');
  if (code.length !== 4) return fmMsg('4 けたのコードを入れてね');
  localStorage.setItem('burafugo-name', myName()); fmMsg('入っています…');
  try {
    const net = await BFNET.net(), i = await net.get(roomP(code) + '/i');
    if (!i || !i.h || Date.now() - (i.t || 0) > 6 * 3600e3) return fmMsg('その部屋は見つかりません');
    const again = i.seats && i.seats[net.uid] != null; // 入りなおし
    if (i.st === 'play' && !again) return fmMsg('その部屋はもう始まっています');
    if (i.st === 'end') return fmMsg('その部屋はもう閉じています');
    const m = await net.get(roomP(code) + '/m') || {};
    if (!again && !m[net.uid] && Object.entries(m).filter(([u, x]) => u !== i.h && x && (x.t || 0) >= (i.t || 0) - 1000).length >= (i.np || 4) - 1) return fmMsg('その部屋はもういっぱいです');
    ON = { net, code, host: false, uid: net.uid, hostUid: i.h, gid: -1, evSeen: 0, ak: Date.now(), offs: [], mem: {}, pres: {} };
    await fmEnter(net, code);
    ON.offs.push(net.on(roomP(code) + '/m', m => { ON.mem = m || {}; fmLobby(); }));
    ON.offs.push(net.on(roomP(code) + '/i', i2 => {
      if (!ON || !i2) return;
      ON.np = i2.np; ON.t0 = i2.t;
      if (i2.st === 'end') { fmLeave(); toast('部屋が閉じられました', 'red'); return; }
      if (i2.st === 'play' && i2.seats && i2.seats[ON.uid] != null && !ON.viewOff) { // 始まった
        $('fm').classList.remove('on'); $('title').style.display = 'none'; resetUi();
        ON.viewOff = net.on(roomP(code) + '/v/' + ON.uid, onView); ON.offs.push(ON.viewOff);
      }
      fmLobby();
    }));
    fmShowLobby();
  } catch (e) { ON = null; fmMsg('入れませんでした（つながりません）'); }
}
async function fmEnter(net, code) {
  const base = roomP(code);
  await net.set(base + '/m/' + net.uid, { n: myName(), t: net.TS });
  net.onDisconnectRemove(base + '/p/' + net.uid);
  await net.set(base + '/p/' + net.uid, true);
  ON.offs.push(net.on(base + '/p', p => {
    if (!ON) return;
    const was = ON.pres; ON.pres = p || {};
    if (ON.host && humSeat > 0) { const u = ON.uidOf[humSeat]; if (!!was[u] !== !!ON.pres[u]) waitHuman(humSeat, TURN_MS); }
    if (!ON.host && was[ON.hostUid] && !ON.pres[ON.hostUid]) toast('部屋を作った人の接続が切れました', 'red', null, 'もどってくるのを待つか、部屋を出てね');
    fmLobby();
  }));
}
// 部屋にいる人（古い部屋の残りは出さない）
const members = () => Object.entries(ON.mem || {}).filter(([, m]) => m && (m.t || 0) >= (ON.t0 || 0) - 1000).sort((a, b) => a[1].t - b[1].t);
function fmShowLobby() { $('fmMenu').hidden = true; $('fmLobby').hidden = false; $('fmCodeShow').textContent = ON.code; fmMsg(''); fmLobby(); }
function fmLobby() {
  if (!ON || $('fmLobby').hidden) return;
  const ms = members(), hostU = ON.host ? ON.uid : ON.hostUid;
  const list = [hostU, ...ms.map(([u]) => u).filter(u => u !== hostU)].slice(0, ON.np || 8);
  const rows = list.map(u => `${u === hostU ? '👑' : '🙂'} ${esc((ON.mem[u] || {}).n || '…')}${u === ON.uid ? '（あなた）' : ''}${ON.pres[u] ? '' : ' <span style="opacity:.6">（つながっていない）</span>'}`);
  for (let i = list.length; i < (ON.np || 4); i++) rows.push('<span style="opacity:.6">🤖 CPU（空き）</span>');
  $('fmMem').innerHTML = rows.join('<br>');
  $('fmNote').textContent = ON.host ? `${ON.np} 人の部屋。そろったら「はじめる」（空いた席は CPU）` : '部屋を作った人が始めるのを待っています…';
  $('fmStart').hidden = !ON.host;
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function fmStart() {
  const hostU = ON.uid, us = members().map(([u]) => u).filter(u => u !== hostU && ON.pres[u]).slice(0, ON.np - 1);
  ON.uidOf = {}; ON.seatOf = { [hostU]: 0 }; ON.guestSeats = []; ON.ak = ON.ak || {};
  us.forEach((u, k) => { ON.uidOf[k + 1] = u; ON.seatOf[u] = k + 1; ON.guestSeats.push(k + 1); });
  ON.humans = [0, ...ON.guestSeats];
  let ci = 0;
  ON.names = Array.from({ length: ON.np }, (_, s) => s === 0 ? { n: (ON.mem[hostU] || {}).n || myName(), i: '👑' } : ON.uidOf[s] ? { n: (ON.mem[ON.uidOf[s]] || {}).n || 'ななし', i: '🙂' } : (([i, n]) => ({ i, n }))(CPU_N[ci++]));
  // 古い操作は読まない
  const a = await ON.net.get(roomP(ON.code) + '/a').catch(() => null) || {};
  for (const u in a) if (a[u]) ON.ak[u] = a[u].k;
  ON.gid = ON.gid || 0;
  await ON.net.update(roomP(ON.code) + '/i', { st: 'play', seats: ON.seatOf, gid: ON.gid + 1 });
  $('fm').classList.remove('on'); $('title').style.display = 'none';
  start();
}
function fmLeave() {
  if (ON) {
    const base = roomP(ON.code);
    ON.offs.forEach(f => { try { f(); } catch (_) {} });
    ON.net.remove(base + '/p/' + ON.uid); ON.net.remove(base + '/m/' + ON.uid);
    if (ON.host) ON.net.update(base + '/i', { st: 'end' });
  }
  ON = null; SER = null; clearTimers(); clearHum(); chalEnd(); g = null;
  $('result').classList.remove('on'); $('fm').classList.remove('on'); $('title').style.display = '';
}
$('fmBtn').onclick = fmOpen;
$('fmMake').onclick = fmMake;
$('fmJoin').onclick = fmJoin;
$('fmStart').onclick = fmStart;
$('fmClose').onclick = () => { if (ON) fmLeave(); $('fm').classList.remove('on'); };
$('leaveBtn').onclick = fmLeave;
// 人数をえらぶ（3〜8）
function npShow() {
  const box = $('npSw'); box.querySelectorAll('button').forEach(b => b.remove());
  for (let n = 3; n <= 8; n++) { const b = document.createElement('button'); b.textContent = n; b.className = n === NP ? 'on' : ''; b.onclick = () => { NP = n; localStorage.setItem('burafugo-np', n); SE.pick(); npShow(); }; box.appendChild(b); }
}
npShow();

// ルール設定（localStorage の burafugo-opts・2026-12-13・本人。前の burafugo-reveal・burafugo-lead も読む）
const LOCAL = [ // [キー, 名前, 説明, はじめから入っている（no8・noRev は入れると「なし」）]
  ['no8', '8 切り', '8 を出すと場が流れる', true], ['noRev', '革命', '4 枚出すと強さが逆', true],
  ['j11', '11 バック', 'J を出すと、流れるまで強さが逆'], ['s7', '7 渡し', '7 の枚数だけ、次の人にカードを渡す'],
  ['t10', '10 捨て', '10 の枚数だけ、カードを捨てる'], ['qb', 'Q ボンバー', 'Q の枚数だけ数字をえらび、全員がその数字を捨てる'],
  ['s5', '5 スキップ', '5 の枚数だけ、次の人をとばす'], ['sp3', 'スペ 3 返し', '1 枚のジョーカーに ♠3 を出せる（ジョーカーありのとき）'],
  ['kd', '階段（6 人以上）', '同じマークで続いた数字を 3 枚以上まとめて出せる。1 枚伏せてもいい（トランプ 2 組のときだけ）'],
];
let OPT = { reveal: localStorage.getItem('burafugo-reveal') !== '0', lead: 'chal', jk: 0, ser: 1, mh: false };
try { Object.assign(OPT, JSON.parse(localStorage.getItem('burafugo-opts') || '{}')); } catch (_) {}
// ばれたら先手のはじめは「指摘した人」（2026-12-14・本人）。前の版で覚えた「次の人」も 1 回だけ指摘した人にそろえる
if (OPT.v !== 2) { OPT.lead = 'chal'; OPT.v = 2; localStorage.setItem('burafugo-opts', JSON.stringify(OPT)); }
const optSave = () => localStorage.setItem('burafugo-opts', JSON.stringify(OPT));
// 🔔 号令の札は一旦しまう（2026-12-13・本人）。true にすると設定に戻る
const BELL_ON = false;
const OPT_ROWS = [
  ...(BELL_ON ? [['bell', '🔔 号令の札', [[0, 'なし'], [1, '1 枚'], [2, '2 枚']]]] : []),
  ['ser', '勝負', [[1, '1 回'], [3, '3 回'], [5, '5 回']]],
  ['jk', 'ジョーカー', [[0, 'なし'], [1, '1 枚'], [2, '2 枚']]],
  ['reveal', '通った伏せカード', [[true, '公開'], [false, '非公開']]],
  ['lead', 'ばれたら先手', [['chal', '指摘した人'], ['next', '次の人']]],
  ['mh', '2 枚以上', [[false, '伏せは自由'], [true, '必ず 1 枚伏せる']]],
];
const locOn = ([k, , , inv]) => (inv ? !OPT[k] : !!OPT[k]);
function optRender() {
  const rows = $('optRows'); rows.innerHTML = '';
  for (const [k, label, vals] of OPT_ROWS) {
    const d = document.createElement('div'); d.className = 'optRow'; d.innerHTML = `<span>${label}</span>`;
    const seg = document.createElement('div'); seg.className = 'seg';
    for (const [v, t] of vals) { const b = document.createElement('button'); b.textContent = t; if (OPT[k] === v) b.className = 'on'; b.onclick = () => { OPT[k] = v; optSave(); SE.pick(); optRender(); }; seg.appendChild(b); }
    d.appendChild(seg); rows.appendChild(d);
  }
  const lb = $('optLocal'); lb.innerHTML = '';
  for (const L of LOCAL) {
    const [k, nm, desc, inv] = L, d = document.createElement('div'); d.className = 'loc';
    const b = document.createElement('button'); b.textContent = (locOn(L) ? '✓ ' : '　') + nm; if (locOn(L)) b.className = 'on';
    b.onclick = () => { OPT[k] = inv ? locOn(L) : !OPT[k]; optSave(); SE.pick(); optRender(); };
    d.appendChild(b); d.insertAdjacentHTML('beforeend', `<p>${desc}</p>`); lb.appendChild(d);
  }
  rvShow();
}
function rvShow() {
  const loc = LOCAL.filter(L => !L[3] && locOn(L)).map(L => L[1]), off = LOCAL.filter(L => L[3] && !locOn(L)).map(L => L[1] + 'なし');
  $('optSum').textContent = `${OPT.ser > 1 ? OPT.ser + ' 回勝負' : '1 回勝負'}・ジョーカー ${OPT.jk ? OPT.jk + ' 枚' : 'なし'}・伏せカード${OPT.reveal ? '公開' : '非公開'}${OPT.mh ? '・2 枚以上は伏せる' : ''}` + (loc.length || off.length ? `・${[...loc, ...off].join('・')}` : '') + (BELL_ON && OPT.bell ? `・🔔 号令の札 ${OPT.bell} 枚` : '');
  $('ldRule').textContent = OPT.lead === 'chal' ? '指摘した人から' : 'うそをついた人の次の人から';
  $('rvRule').textContent = OPT.reveal ? 'そのあと伏せたカードを表にして、みんなに見せる（答え合わせ。うそでもおとがめなし）' : '伏せたカードはだれにも見せない（うそだったかは分からないまま）';
}
optRender();
$('optBtn').onclick = $('optBtn2').onclick = () => { optRender(); $('opt').classList.add('on'); };
$('optClose').onclick = () => $('opt').classList.remove('on');
// 次の試合：勝負のとちゅうは同じ席で。終わったら、ホストはいま部屋にいる人で席を決めなおす
$('again').onclick = () => { const more = SER && SER.i < SER.n; if (ON && ON.host && !more) { SER = null; fmStart(); } else start(); };
$('startBtn').onclick = () => { $('title').style.display = 'none'; SER = null; start(); };
$('ruleBtn').onclick = $('helpBtn').onclick = () => $('help').classList.add('on');
$('helpClose').onclick = () => $('help').classList.remove('on');
if (AUTO) { $('title').style.display = 'none'; start(); }
window.__BF = { get g() { return g; }, render: () => render() };
})();
