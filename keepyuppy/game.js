// ケリタイ！ の画面・操作・音
{
const { W, H, GROUND } = KR;
const cv = document.getElementById('cv'); let cx = cv.getContext('2d');   // 図鑑やシェアの絵を描くときだけ別の canvas に切りかえる
const $ = (id) => document.getElementById(id);
// 数える（GoatCounter の出来事・index.html で読むのは公開サイトだけ）
const track = (name) => { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) {} };
let startCounted = false;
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
let S = KR.newGame(1), mode = 'title', best = 0, scale = 1, shake = 0, flash = 0;
const fx = [], pops = [];
let boot = null, banner = null, last = 0, acc = 0, boomT = 0;
let rndMode = false;           // false（ふつう）・'random'（テスト用）
const hiKey = () => rndMode ? 'keritai-hi-' + rndMode : 'keritai-hi';   // テスト用のモードのハイスコアは別
function loadBest() { try { best = +localStorage.getItem(hiKey()) || 0; } catch (e) { best = 0; } }
loadBest();
const T = KL.t, BN = (b) => KL.ball(b), TT = (n) => KL.title(KR.titleOf(n));   // 言葉は lang.js
const showBest = () => { $('tBest').textContent = best ? T('hiScore', best) : ''; };
showBest();
// 言語（2026-12-16・本人：多言語に）：右上のえらぶ箱。かえたらタイトルの文字と自己ベストを書きなおす
{ const sel = $('langSel'); KL.LANGS.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; sel.appendChild(o); });
  sel.value = KL.cur; KL.apply(); sel.onchange = () => { KL.set(sel.value); showBest(); shareImg = null; if ($('testRow').style.display === 'block') fillPick(); }; }

// 画面の大きさ（縦長 360×640 をそのまま拡大）
function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  scale = Math.min(innerWidth / W, innerHeight / H);
  const w = Math.floor(W * scale), h = Math.floor(H * scale);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
  $('wrap').style.width = w + 'px'; $('wrap').style.height = h + 'px';
  cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  document.documentElement.style.fontSize = Math.max(12, 16 * scale) + 'px';
  for (const o of document.querySelectorAll('.ov')) o.style.zoom = Math.min(1.4, Math.max(.8, scale));
}
addEventListener('resize', fit); fit();

// 全画面（2026-12-16・本人）：タイトルの左上のボタン。iPhone など全画面にできない端末は「ホーム画面に追加」を案内
{ const d = document, el = d.documentElement, b = $('fsBtn');
  const can = !!(el.requestFullscreen || el.webkitRequestFullscreen), isFs = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone && !can) b.hidden = true;                // iPhone のホーム画面から開いたときは、もう全画面（アプリの中の画面など standalone あつかいでも、全画面にできるならボタンを出す）
  const label = () => { b.dataset.t = isFs() ? 'fsOff' : 'fsOn'; b.textContent = T(b.dataset.t); };
  b.onclick = () => {
    if (!can) { $('fsTip').hidden = !$('fsTip').hidden; return; }
    if (isFs()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => { const t = $('fsTip'); t.dataset.t = 'fsNo'; t.textContent = T('fsNo'); t.hidden = false; }); }
  };
  d.addEventListener('fullscreenchange', () => { label(); setTimeout(fit, 50); }); d.addEventListener('webkitfullscreenchange', () => { label(); setTimeout(fit, 50); }); }

// ---- 音 ----
let ac = null;
function au() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
function tone(f0, f1, dur, type, vol) {
  const a = au(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  const a = au(); if (!a) return;
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .6;
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .3); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
// 木がぶつかる「カコン」（ボウリングのピン・2026-12-18・本人）：すぐに立ち上がる短い雑音＋木の胴が鳴る 2 つの音
function clack(f, vol) {
  const a = au(); if (!a) return;
  const n = Math.floor(a.sampleRate * .04), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f * 2.2; fl.Q.value = 1.5; g.gain.value = vol;
  s.connect(fl).connect(g).connect(a.destination); s.start(a.currentTime);
  tone(f, f * .94, .13, 'triangle', vol * .55); tone(f * 2.76, f * 2.6, .07, 'sine', vol * .25);
}
const SND = {
  kick: (p) => { tone(170 - p * 50, 50, .14 + p * .1, 'sine', .7); noise(.05 + p * .05, .25 + p * .2, 2500); },
  get: (k) => { const f = k === 'gem' ? 1600 : k === 'star' ? 1200 : 990; tone(f, f * 1.5, .1, 'square', .08); setTimeout(() => tone(f * 1.5, f * 2, .12, 'square', .08), 70); },
  ufo: () => { tone(300, 1200, .3, 'sine', .15); setTimeout(() => tone(1200, 300, .3, 'sine', .15), 300); },
  perfect: (k) => tone(880 * Math.pow(1.06, Math.min(k, 12)), 1320 * Math.pow(1.06, Math.min(k, 12)), .12, 'square', .08),
  miss: (soft) => soft ? tone(500, 200, .6, 'triangle', .1) : (tone(400, 90, .5, 'sawtooth', .15), noise(.6, .3, 400)),
  bounce: (v) => { tone(260, 120, .09, 'sine', .45 * v); noise(.03, .12 * v, 1800); },
  change: () => { tone(500, 1000, .12, 'square', .1); setTimeout(() => tone(700, 1400, .15, 'square', .1), 110); },
  // ねこの鳴き声（2026-12-16・本人）。のこぎり波の声を 2 つの帯で「ミ→ア→ウ」に動かす。d：長さ・f：高さ・v：大きさ
  meow: (d = .32, f = 1, v = .22) => {
    const a = au(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), out = a.createGain();
    const p = (560 + Math.random() * 80) * f; o.type = 'sawtooth'; o2.type = 'sawtooth'; o2.detune.value = 9;
    for (const x of [o, o2]) { x.frequency.setValueAtTime(p * .85, t); x.frequency.linearRampToValueAtTime(p * 1.18, t + d * .35); x.frequency.linearRampToValueAtTime(p * .72, t + d); }
    const vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 7; vg.gain.value = p * .02; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    o.connect(g); o2.connect(g);
    for (const [f0, f1, f2, q, gv] of [[900, 1700, 700, 6, 1], [2400, 3000, 1900, 8, .5]]) {
      const bp = a.createBiquadFilter(), bg = a.createGain(); bp.type = 'bandpass'; bp.Q.value = q; bg.gain.value = gv;
      bp.frequency.setValueAtTime(f0, t); bp.frequency.linearRampToValueAtTime(f1, t + d * .35); bp.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.connect(bp).connect(bg).connect(out);
    }
    out.gain.setValueAtTime(0.001, t); out.gain.linearRampToValueAtTime(v, t + .04); out.gain.setValueAtTime(v, t + d * .6); out.gain.exponentialRampToValueAtTime(0.001, t + d);
    out.connect(a.destination); for (const x of [o, o2, vib]) { x.start(t); x.stop(t + d + .02); }
  },
  tick: () => tone(1500, 1500, .03, 'square', .05),
  pong: () => { tone(1800, 1400, .04, 'square', .1); noise(.04, .3, 4000); },
  hah: () => { tone(260, 180, .22, 'sawtooth', .16); noise(.15, .35, 400); },
  piyo: () => { tone(2200, 2600, .08, 'sine', .12); setTimeout(() => tone(2300, 2700, .08, 'sine', .12), 140); },
  pin: () => { const f = 480 + Math.random() * 160; clack(f, .5); for (let i = 1; i <= 2; i++) setTimeout(() => clack(f * (.85 + Math.random() * .4), .25 / i), 40 + i * (30 + Math.random() * 50)); },   // カコン、カラン
  strike: () => { noise(.5, .25, 400); for (let i = 0; i < 14; i++) setTimeout(() => clack(420 + Math.random() * 320, .45 - i * .025), i * (25 + Math.random() * 25) + Math.random() * 20); },   // ガラガラガッシャーン
  stop: () => { tone(1200, 1200, .06, 'square', .08); setTimeout(() => tone(800, 800, .1, 'square', .08), 90); },
  zap: () => { tone(1400, 300, .12, 'square', .08); noise(.08, .25, 3000); },
  fanfare: () => { [[523, 0], [659, 150], [784, 300], [1047, 450], [784, 700], [1047, 850]].forEach(([f, d], i) => setTimeout(() => tone(f, f, i === 5 ? .7 : .14, 'square', .09), d)); },
  boom: () => { tone(120, 30, .9, 'sawtooth', .3); noise(1.2, .6, 300); },
  splat: () => { noise(.3, .4, 700); tone(200, 60, .2, 'sine', .4); },
  oji: () => tone(180 + Math.random() * 60, 120, .15, 'square', .08),
  notif: () => { tone(1320, 1320, .06, 'sine', .15); setTimeout(() => tone(1760, 1760, .1, 'sine', .15), 80); },
  fuwa: () => { tone(500, 900, .18, 'sine', .06); },
  cluck: () => { tone(900, 500, .07, 'square', .07); setTimeout(() => tone(1100, 600, .1, 'square', .07), 90); },
  crack: () => { noise(.12, .5, 3000); tone(600, 200, .1, 'square', .1); },
  ink: () => { noise(.15, .25, 500); },
  rumble: () => { tone(90, 35, .5, 'sawtooth', .25); noise(.5, .3, 200); },
  ready: () => tone(660, 660, .12, 'square', .07),
  go: () => { tone(880, 880, .1, 'square', .1); setTimeout(() => tone(1320, 1320, .22, 'square', .1), 100); },
  // 試合開始のホイッスル（ピーーッ・2026-12-16・本人）。高い音を速くふるわせて、少し息の音を足す
  whistle: (d = .75) => {
    const a = au(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(2650, t); o.frequency.linearRampToValueAtTime(2850, t + .05);
    lfo.type = 'square'; lfo.frequency.value = 38; lg.gain.value = 120; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(.22, t + .03); g.gain.setValueAtTime(.22, t + d - .08); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(a.destination); o.start(t); lfo.start(t); o.stop(t + d + .02); lfo.stop(t + d + .02);
    noise(d * .9, .06, 3000);
  },
  cheer: () => { noise(1.4, .35, 900); noise(1.2, .2, 2200); },
};

// ---- 操作 ----
function toLocal(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; }
let hold = null;                     // 長押し中 {id, t0, x, y}
// はじめとライフを失ったあと：「READY...」のあいだは止めておき、「GO!!!」が出たら動きだす（2026-12-16・本人：次までが早い）
const READY_S = 1.3, GO_S = .8;
let ready = 0, goT = 0;
function getReady() { ready = READY_S; goT = 0; hold = null; acc = 0; SND.ready(); }
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); au();
  if (ending) { if (performance.now() - ending.t0 > 1200) endFinish(); return; }   // エンディングはタップでとばせる
  if (mode !== 'play' || hold || ready > 0 || endWait) return;
  const [x, y] = toLocal(e);
  // ボールに当たればその場でける（ふつうの強さ）。当たらなければ「ため」はじめて、離したときにける
  if (!S.ball.tapNo && doKick(x, y, KR.TAP_P)) return;   // メディシンボールは押した瞬間にはけらず、離したときに（ためたか見る）
  hold = { id: e.pointerId, t0: performance.now(), x, y };
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
cv.addEventListener('pointermove', (e) => { if (hold && e.pointerId === hold.id) [hold.x, hold.y] = toLocal(e); });
const release = (e) => {
  if (!hold || e.pointerId !== hold.id) return;
  const sec = (performance.now() - hold.t0) / 1000, [x, y] = toLocal(e), b = S.ball;
  const p = Math.max(KR.TAP_P, KR.powerOf(sec), b.tapNo && sec >= KR.HOLD_ANY ? b.full : 0);   // メディシンボール：ちょっとでもためたらける
  hold = null;
  if (mode === 'play' && ready <= 0 && !doKick(x, y, p) && b.tapNo && sec < KR.HOLD_ANY && S.y > KR.KICK_Y - 60) weakPop();   // メディシンボールを「かち」とタップした：とどかなくても毎回知らせる
};
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', (e) => { if (hold && e.pointerId === hold.id) hold = null; });
// 重いボールを弱くけった：そのたびに真ん中に「ビクともしない！」（2026-12-18・本人：前はボールの横に出て、はみ出して見えなかった）
function weakPop() { const now = performance.now(); if (now - weakT < 350) return; weakT = now; pops.push({ x: W / 2, y: 320, t: 0, s: T(S.ball.tapNo ? 'tooWeakM' : S.ball.id === 'saturn' ? 'tooWeakS' : 'tooWeak') }); SND.bounce(.3); shake = 4; }
function doKick(x, y, p) {
  const kb = S.ball;                     // けったボール（けったあとに次のボールに変わることがある）
  const r = KR.kick(S, x, y, p);
  if (r.weak) { weakPop(); return false; }   // 弱すぎて動かない
  if (!r.hit) return false;
  if (runBalls[runBalls.length - 1] !== kb.id && runBalls.indexOf(kb.id) < 0) runBalls.push(kb.id);   // 今回けったボール（シェアの画像に並べる）
  if (zAdd(kb.id)) pops.push({ x: W / 2, y: 190, t: 0, s: T('zNew', BN(kb)), big: 1 });
  SND.kick(p); if (r.perfect) SND.perfect(S.perfect);
  if (S.smash) { S.smash = 0; banner = { t: 0, s: '🏓 ' + T('smash'), sm: 1 }; flash = .5; shake += 5; SND.rumble(); }   // ピンポン玉をマックスまでためてけった
  const R = S.r;
  boot = { x: S.x + r.off * R * .8, y: S.y + Math.max(R, 18) * .7, t: 0, off: r.off, big: KR.pwOn(S, 'big') };
  if (boot.big) { SND.rumble(); shake += 4; }
  shake = 3 + p * 6;
  if (kb.planet && kb.heavy) { shake = 16 + (kb.r - 26) * .5; SND.rumble(); }
  if (kb.talk) { const OJI = KL.list('oji'), w = OJI[(S.talk - 1) % OJI.length]; SND.oji(); pops.push({ x: Math.max(80, Math.min(W - 80, S.x)), y: Math.max(70, S.y - 44), t: 0, s: w }); }
  if (kb.phone) { SND.notif(); const NOTIF = KL.list('notif'), last = S.ball !== kb;   // last：スマホの最後のキック（次のボールに変わる）。そこでは「好きだよ」を出さない（2026-12-18・本人）
      // 「好きだよ」(0) の次はかならず「まちがえて送った」(1)。1 はそれ以外では出さない・同じ通知は続けない
    let i; if (notifI === 0) i = 1; else do { i = Math.floor(Math.random() * NOTIF.length); } while (i === 1 || i === notifI || (last && i === 0));
    notifI = i; notif = { t: 0, s: NOTIF[i] }; }
  if (kb.sun) sunT = performance.now();   // 太陽：けるたびに大きくなる（前の光る演出は目がちかちかしたのでやめた・2026-12-19・本人）
  for (let i = 0; i < 10 + p * 14; i++) fx.push({ x: S.x, y: S.y + R * .6, vx: (Math.random() - .5) * (260 + p * 200), vy: Math.random() * -120, t: 0, c: r.perfect ? '#ffe14d' : p > .95 ? '#ff8a3a' : '#fff' });
  if (r.perfect) pops.push({ x: Math.max(70, Math.min(W - 70, S.x)), y: Math.max(60, S.y - 40), t: 0, s: S.perfect > 1 ? 'PERFECT ×' + S.perfect : 'PERFECT!' });
  else if (p > .95) pops.push({ x: Math.max(70, Math.min(W - 70, S.x)), y: Math.max(60, S.y - 40), t: 0, s: T('power') });
  if (KR.MILES.includes(S.n)) { banner = { t: 0, s: T('miles', S.n) }; SND.cheer(); flash = 1; }
  if (S.n === 10) pops.push({ x: W / 2, y: 120, t: 0, s: T('windUp'), big: 1 });
  if (S.changed && S.changed.rare) { flash = 1; shake = 6; SND.cheer(); }
  if (S.changed && S.changed.sun && S.boss && !rndMode) track('ラスボスに来た');
  if (S.changed && S.changed.sun && S.boss) { S.changed = null; banner = { t: 0, s: T('bossIn'), sm: 1 }; SND.ufo(); shake = 8; }   // ラスボス（2026-12-19・本人）
  if (S.changed) { banner = { t: 0, s: T(S.changed.gold || S.changed.rare ? 'changeGold' : 'changeTo', BN(S.changed)), sm: 1 }; const hint = KL.hint(S.changed.id) || (S.changed.heavy ? T('heavy') : ''); if (hint) pops.push({ x: W / 2, y: 120, t: 0, s: hint, big: 1 }); S.changed = null; SND.change(); flash = .6; }
  if (S.lapUp) { banner = { t: 0, s: T('lap', S.lapUp), sm: 1 }; pops.push({ x: W / 2, y: 120, t: 0, s: T('backSoccer'), big: 1 }); S.lapUp = 0; SND.cheer(); flash = 1; }
  if (S.items.some(i => i.k === 'ufo' && i.t === 0)) { pops.push({ x: W / 2, y: 100, t: 0, s: T('ufoIn'), big: 1 }); SND.ufo(); }
  return true;
}
// おじさんのひとこと（けるたびに順番に）・スマホの通知・ライフを失ったときのひとこと・ボールの説明は lang.js（KL.list・KL.lost・KL.hint）
let notif = null, notifI = -1;
// 長押しのゲージ（指の所に輪）
function drawHold() {
  if (!hold || mode !== 'play') return;
  const p = KR.powerOf((performance.now() - hold.t0) / 1000);
  if (p <= 0) return;
  cx.lineWidth = 5; cx.strokeStyle = 'rgba(0,0,0,.35)';
  cx.beginPath(); cx.arc(hold.x, hold.y, 30, 0, Math.PI * 2); cx.stroke();
  cx.strokeStyle = p >= 1 ? (Math.floor(performance.now() / 80) % 2 ? '#ff5a2a' : '#ffe14d') : '#ffe14d';
  cx.beginPath(); cx.arc(hold.x, hold.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); cx.stroke();
  if (p >= 1) { cx.font = '13px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText('MAX', hold.x, hold.y - 38); }
}
// ポイント（コイン・スター・ダイヤ・UFO）
function drawItems(t) {
  for (const it of S.items) {
    const d = KR.ITEMS[it.k], left = d.life - it.t;
    if (left < 1.2 && Math.floor(t * 10) % 2) continue;   // 消える前に点滅
    cx.save(); cx.translate(it.x, it.y + (it.k === 'ufo' ? 0 : Math.sin(t * 4 + it.x) * 3));
    if (it.k === 'coin') {
      const w = Math.abs(Math.cos(t * 4 + it.x)) * 11 + 2;
      cx.fillStyle = '#ffcf2a'; cx.beginPath(); cx.ellipse(0, 0, w, 12, 0, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = '#a8760a'; cx.lineWidth = 2; cx.stroke();
      if (w > 6) { cx.fillStyle = '#a8760a'; cx.font = '12px DotGothic16'; cx.textAlign = 'center'; cx.fillText('5', 0, 4); }
    } else if (it.k === 'star') {
      cx.rotate(t * 1.5);
      cx.fillStyle = '#ffe14d'; cx.strokeStyle = '#d8452b'; cx.lineWidth = 2; cx.beginPath();
      for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 6 : 15; cx.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); }
      cx.closePath(); cx.fill(); cx.stroke();
    } else if (it.k === 'gem') {
      const g = cx.createLinearGradient(-12, -12, 12, 12); g.addColorStop(0, '#d8fbff'); g.addColorStop(1, '#3ac4ff');
      cx.fillStyle = g; cx.strokeStyle = '#fff'; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(0, -13); cx.lineTo(12, -3); cx.lineTo(0, 14); cx.lineTo(-12, -3); cx.closePath(); cx.fill(); cx.stroke();
      if (Math.floor(t * 4) % 3 === 0) { cx.fillStyle = '#fff'; cx.fillRect(8, -14, 3, 3); }
    } else if (it.k === 'egg') {
      cx.fillStyle = '#fbf3e2'; cx.strokeStyle = '#8a7a5a'; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(0, 0, 7, 9, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.font = '10px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText('+20', 0, -14);
    } else if (it.k === 'ufo') {
      const lg = cx.createLinearGradient(0, 0, 0, 120); lg.addColorStop(0, 'rgba(150,255,200,.35)'); lg.addColorStop(1, 'rgba(150,255,200,0)');
      cx.rotate(Math.max(-.35, Math.min(.35, (it.vx || 0) / 900)));   // 動く向きにかたむく
      cx.fillStyle = lg; cx.beginPath(); cx.moveTo(-10, 6); cx.lineTo(10, 6); cx.lineTo(30, 120); cx.lineTo(-30, 120); cx.fill();
      cx.fillStyle = '#9fe6ff'; cx.beginPath(); cx.ellipse(0, -6, 11, 10, 0, Math.PI, 0); cx.fill();
      cx.fillStyle = '#7dff9b'; cx.fillRect(-2, -10, 4, 4);                 // 中の宇宙人
      cx.fillStyle = '#b8c2d0'; cx.beginPath(); cx.ellipse(0, 0, 26, 8, 0, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = '#5a6270'; cx.lineWidth = 2; cx.stroke();
      for (let i = 0; i < 5; i++) { cx.fillStyle = Math.floor(t * 8 + i) % 2 ? '#ff5a5a' : '#ffe14d'; cx.fillRect(-18 + i * 8, -1, 3, 3); }
      cx.font = '11px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText('+300', 0, -20);
    }
    cx.restore();
  }
  // 取ったポイント
  while (S.got.length) {
    const g = S.got.shift();
    if (g.k === 'wave') { banner = { t: 0, s: T('wave2'), sm: 1 }; SND.ufo(); continue; }
    if (g.k === 'mother') { banner = { t: 0, s: T('mother'), sm: 1 }; SND.ufo(); shake = 10; SND.rumble(); continue; }
    if (g.k === 'alien' || g.k === 'msHit' || g.k === 'bossClear') {   // ラスボス：宇宙人をたおした（光らせず、粒とゆれだけ）
      pops.push({ x: Math.max(50, Math.min(W - 50, g.x)), y: g.y, t: 0, s: '+' + g.pts, big: g.k === 'bossClear' ? 1 : 0 });
      const n = g.k === 'bossClear' ? 80 : g.k === 'msHit' ? 26 : 14;
      for (let i = 0; i < n; i++) fx.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * (n > 30 ? 700 : 360), vy: (Math.random() - .6) * (n > 30 ? 700 : 360), t: 0, c: ['#7dff9b', '#c8d0dc', '#ffe14d'][i % 3] });
      if (g.k === 'bossClear' && g.cont) track('クリア：' + g.cont + '回目');   // ふつうのモードでラスボスをたおした
      if (g.k === 'bossClear' && g.cont) bossCont(g.cont);   // ふつう：クリアしても続く（はじめてのクリアはエンディングを見せてから・2026-12-19・本人）
      if (g.k === 'bossClear') { SND.boom(); shake = 22; } else if (g.k === 'msHit') { SND.boom(); shake = 9; } else { SND.zap(); shake = Math.max(shake, 3); }
      continue;
    }
    pops.push({ x: Math.max(50, Math.min(W - 50, g.x)), y: g.y, t: 0, s: '+' + g.pts, big: g.k === 'ufo' ? 0 : 0 });
    for (let i = 0; i < (g.k === 'ufo' ? 40 : 12); i++) fx.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * 400, vy: (Math.random() - .7) * 400, t: 0, c: g.k === 'ufo' ? '#7dff9b' : g.k === 'gem' ? '#9fe6ff' : '#ffe14d' });
    if (g.k === 'ufo') { banner = { t: 0, s: T('ufoDown'), sm: 1 }; flash = 1; shake = 12; SND.cheer(); SND.ufo(); }
    else if (g.k === 'cube') { pops.push({ x: Math.max(80, Math.min(W - 80, g.x)), y: g.y - 50, t: 0, s: T('cubeOk'), big: 1 }); flash = .6; SND.change(); SND.get('star');
      for (let i = 0; i < 36; i++) fx.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * 500, vy: (Math.random() - .7) * 500, t: 0, c: ['#e8303a', '#2a7ae8', '#ffd21e', '#2fb24a', '#ff8a1e', '#fff'][i % 6] }); }
    else if (g.k === 'momo') { pops.push({ x: W / 2, y: 140, t: 0, s: T('momo'), big: 1 }); flash = .7; SND.cheer(); SND.change();
      for (let i = 0; i < 30; i++) fx.push({ x: g.x, y: g.y, vx: (Math.random() - .5) * 420, vy: (Math.random() - .8) * 420, t: 0, c: ['#ffb0b8', '#fff3c8', '#f06a88'][i % 3] }); }
    else if (g.k === 'pin') { SND.pin(); }
    else if (g.k === 'strike') { banner = { t: 0, s: T('strike'), sm: 1 }; flash = 1; shake = 10; SND.strike(); setTimeout(() => SND.cheer(), 450); }
    else SND.get(g.k === 'robit' ? 'gem' : g.k);
  }
}
function start(r) {
  if (r !== undefined) { rndMode = r; loadBest(); }
  if (!startCounted && !r) { startCounted = true; track('はじめた'); }   // 1 回開いたうちの最初の 1 回だけ
  if (typeof r === 'string' && r.indexOf('prac:') === 0) track('ずかんで練習：' + r.slice(5));
  else playCount('keepyuppy');
  S = KR.newGame((Date.now() % 100000) + 1, rndMode);
  if (rndMode) { banner = { t: 0, s: S.boss ? T('bossIn') : S.prac ? T('pracStart', BN(S.ball)) : T('random', BN(S.ball)), sm: 1 }; }
  ending = null; endWait = 0;
  S.y = 380; S.vy = -620; S.vx = (Math.random() - .5) * 60;
  zNew = 0; runBalls = []; mode = 'play'; hold = null; lifeWait = null; inks.length = 0; inkSeen = 0; notif = null; notifI = -1; scorch.length = 0; pinFly.clear(); tpTrail.length = 0; fx.length = 0; pops.length = 0; if (!rndMode) banner = null; boot = null;
  $('title').hidden = true; $('over').hidden = true; $('retry').hidden = false; $('toTitle').hidden = false; au(); getReady();
}
// テスト用のランダムモード：URL に ?test をつけるか、タイトルの「ケリタイ！」を 5 回タップすると出る（ふつうの人には見せない・2026-12-16・本人）
{ let tc = 0; const showTest = () => { $('testRow').style.display = 'block'; setTimeout(fillPick, 0); };
  if (/[?&]test\b/.test(location.search)) showTest();
  const TAP5 = false;   // タイトルを 5 回タップで出すのは一旦やめた（2026-12-19・本人：テストモードは一旦非表示）。?test だけで出る。true にすると戻る
  if (TAP5) document.querySelector('#title h1').onclick = () => { if (++tc >= 5) showTest(); }; }
$('start').onclick = () => start(false); $('rnd').onclick = () => start('random'); $('pwT').onclick = () => start('pw');
// テスト用：全種類からえらんで、そのボールだけで遊ぶ（2026-12-18・本人）
function fillPick() { const sel = $('pickSel'), v = sel.value; sel.innerHTML = ZLIST.map(b => '<option value="' + b.id + '">' + BN(b) + '</option>').join(''); if (v) sel.value = v; }
$('pickGo').onclick = () => start('pick:' + $('pickSel').value);
$('retry').onclick = () => { if (mode === 'play') start(); };
$('toTitle').onclick = () => { if (mode === 'play') $('back').onclick(); };   // 左上：いまの回を記録せずにタイトルへ（2026-12-18・本人）   // 右上：いまの回を記録せずに、すぐ始めなおす（2026-12-16・本人）
$('quit').onclick = () => { if (mode === 'play') { S.over = true; S.why = 'quit'; } }; $('again').onclick = () => start();
$('back').onclick = () => { $('over').hidden = true; $('retry').hidden = true; $('toTitle').hidden = true; hold = null; lifeWait = null; $('quit').hidden = true; $('title').hidden = false; mode = 'title'; rndMode = false; loadBest(); showBest(); S = KR.newGame(1); };

// 落としたあとの弾み（見た目だけ）。重いボールとたまごは弾まない
const BOUNCE = { moon: .45, ojisan: .15, tp: .25, soccer: .4, tennis: .45, rugby: .32, beach: .35, pingpong: .55, giant: .35, balloon: .5,
  onigiri: .2, octopus: .15, fugu: .3, gold: .4 };
const SPLAT = { egg: ['#fff8e8', '#ffb020'], melon: ['#3a8a2a', '#e8303a'], snow: ['#ffffff', '#dfefff'] };
let dropT = 0, lifeWait = null;
const BREAK_WAIT = 1.3;           // ライフが残っているとき、割れた・爆発したのを見せる秒数
function gameOver() {
  if (!S.prac && !rndMode) { const n = S.n, B = [0, 10, 30, 50, 100, 150, 200, 290]; let i = B.length - 1; while (n < B[i]) i--; track('おわり：' + B[i] + (i < B.length - 1 ? '〜' + (B[i + 1] - 1) : '〜') + '回'); }
  mode = 'over'; $('retry').hidden = true; $('toTitle').hidden = true; dropT = performance.now(); eggRoll();
  const id = S.ball.id, e = BOUNCE[id], prac = !!S.prac;
  $('share').hidden = $('rBtn2').hidden = prac;   // 練習はシェア・ランキングなし
  if (S.why === 'clear') { SND.cheer(); flash = 1; for (let i = 0; i < 60; i++) fx.push({ x: W / 2, y: 200, vx: (Math.random() - .5) * 700, vy: (Math.random() - .8) * 600, t: 0, c: ['#ffe14d', '#7dff9b', '#ff8ac0', '#3aa0ff', '#fff'][i % 5] }); }
  else if (S.why === 'boom') {
    addScorch(S.x); SND.boom(); shake = 20; flash = 1.4;
    for (let i = 0; i < 60; i++) fx.push({ x: S.x, y: S.y, vx: (Math.random() - .5) * 700, vy: (Math.random() - .7) * 700, t: 0, c: ['#ff8a2a', '#ffe14d', '#333', '#e8303a'][i % 4] });
  } else if (SPLAT[id]) { SND.splat(); shake = 8; for (let i = 0; i < 20; i++) fx.push({ x: S.x, y: GROUND - 6, vx: (Math.random() - .5) * 400, vy: -Math.random() * 300, t: 0, c: SPLAT[id][i % 2] }); }
  else if (id === 'cat') { SND.miss(true); shake = 3; }
  else if (id === 'phone') { SND.crack(); shake = 8; }
  else if (e) { S.vy = -Math.abs(S.vy) * e; S.vx = S.vx * .6 + (id === 'rugby' || id === 'onigiri' ? (Math.random() - .5) * 300 : 0); SND.bounce(1); SND.miss(true); shake = 3; }
  else { SND.miss(); shake = id === 'earth' ? 24 : 10; }
  const nb = !prac && S.score > best;
  if (nb) { best = S.score; try { localStorage.setItem(hiKey(), best); } catch (er) {} }
  const showRes = () => {
    $('oN').textContent = S.n; $('oL').textContent = S.bestStreak === S.n ? '' : T('longest', S.bestStreak); $('oS').textContent = S.score; $('oT').textContent = TT(S.n);
    $('oW').textContent = S.why === 'quit' ? T('quit') : S.why === 'boom' ? T('boom') : id === 'cat' ? T('catRan') : id === 'phone' ? T('phoneCrack') : id === 'ojisan' ? T('ojiOuch') : id === 'tp' ? T('tpOut') : id === 'peach' ? T('momoFell') : T(S.ball.planet ? 'planetFell' : id === 'egg' || id === 'melon' ? 'broke' : 'dropped', BN(S.ball));
    $('oT').hidden = prac;
    if (prac) $('oW').textContent = S.why === 'clear' ? T('pracClear') : T('pracFail');
    else if (id === 'egg' && S.why === 'drop' && eggV === 'chick') $('oW').textContent = T('hatched');
    else if (id === 'medicine' && S.why === 'drop') $('oW').textContent = T('absCatch');
    else if (S.why === 'drop' && (id === 'egg' || id === 'melon')) { const d = document.createElement('div'); d.className = 'staff'; d.textContent = T('staff'); $('oW').appendChild(d); }   // 割れたたまご・スイカ（2026-12-18・本人）
    $('oB').innerHTML = prac ? T('pracMode') : (rndMode ? T('randomMode') : '') + (nb && S.score > 0 ? '<span class="new">' + T('hiNew') + '</span>' : T('hiScore', best));
    $('oZ').innerHTML = T('zukanLine', zCount(), ZLIST.length) + (zNew ? ' <span class="new">' + T('zukanNew', zNew) + '</span>' : '');
    if (S.why === 'invade') $('oW').textContent = T('invaded');
    if (S.bossClear && !prac && S.why === 'clear') { $('oW').textContent = T('bossClear'); $('oT').textContent = T('heroTitle'); }
    else if (S.cleared && S.n < KR.LAP * 2) $('oT').textContent = T('heroTitle');   // 地球を救ったあとに落とした
    shareImg = null; $('over').hidden = false; showBest(); recordRank();
  };
  if (S.bossClear && !prac && S.why === 'clear') setTimeout(() => { ending = { t0: performance.now(), fin: showRes }; SND.fanfare(); }, 1600);   // ラスボスをたおした：エンディングのあとに結果
  else setTimeout(showRes, S.why === 'boom' ? 1300 : 900);
}

// ---- 描画 ----
const crowd = Array.from({ length: 140 }, (_, i) => ({ x: (i * 37.3) % W, y: 70 + ((i * 53) % 90), c: ['#e84a3a', '#ffe14d', '#3aa0ff', '#fff', '#ff8ac0'][i % 5], p: i * .7 }));
function drawBg(t) {
  const g = cx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, '#081325'); g.addColorStop(.45, '#13294a'); g.addColorStop(1, '#1d3d5e');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // 照明
  for (const lx of [40, W - 40]) {
    cx.fillStyle = '#3b4a60'; cx.fillRect(lx - 2, 20, 4, 60);
    cx.fillStyle = '#fffbe0'; cx.fillRect(lx - 16, 14, 32, 12);
    const lg = cx.createRadialGradient(lx, 20, 4, lx, 20, 160);
    lg.addColorStop(0, 'rgba(255,250,210,.45)'); lg.addColorStop(1, 'rgba(255,250,210,0)');
    cx.fillStyle = lg; cx.fillRect(lx - 160, 0, 320, 200);
  }
  // 観客席
  cx.fillStyle = '#0e1d33'; cx.fillRect(0, 60, W, 110);
  const hype = mode === 'play' ? Math.min(1, S.n / 40) : 0;
  for (const c of crowd) {
    const j = Math.max(0, Math.sin(t * (3 + hype * 6) + c.p)) * (1 + hype * 5);
    cx.fillStyle = c.c; cx.globalAlpha = .55 + hype * .4;
    cx.fillRect(c.x, c.y - j, 4, 6); cx.fillRect(c.x + 1, c.y - 3 - j, 2, 2);
  }
  cx.globalAlpha = 1;
  cx.fillStyle = '#d8452b'; cx.fillRect(0, 170, W, 14);
  cx.fillStyle = '#fff'; cx.font = '10px DotGothic16'; cx.textAlign = 'left';
  for (let x = ((-t * 30) % 120) - 120; x < W; x += 120) cx.fillText('KERITAI CUP', x, 181);
  drawFlag(t, 74, 171, 124);   // 風の旗：KERITAI CUP の赤い看板の上に立てる
  // 芝生
  for (let i = 0; i < 10; i++) {
    cx.fillStyle = i % 2 ? '#2f8f3a' : '#37a043';
    const y0 = 184 + i * 46; cx.fillRect(0, y0, W, 46);
  }
  cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 3;
  cx.beginPath(); cx.moveTo(0, GROUND); cx.lineTo(W, GROUND); cx.stroke();
  cx.beginPath(); cx.ellipse(W / 2, KR.KICK_Y, 90, 34, 0, 0, Math.PI * 2); cx.stroke();   // センターサークル：キックラインがハーフラインになるように（2026-12-16・本人）
  cx.fillStyle = cx.strokeStyle; cx.beginPath(); cx.ellipse(W / 2, KR.KICK_Y, 4, 2.5, 0, 0, Math.PI * 2); cx.fill();   // センターマーク
  cx.fillStyle = '#245f2c'; cx.fillRect(0, GROUND + 2, W, H - GROUND);
  for (let x = 0; x < W; x += 6) { cx.fillStyle = '#2f8f3a'; cx.fillRect(x, GROUND + 2, 3, 3 + (x * 7) % 5); }
}
function circ(r) { cx.beginPath(); cx.arc(0, 0, r, 0, Math.PI * 2); }
function gloss(r, a) {
  const sh = cx.createRadialGradient(-r * .35, -r * .4, 1, 0, 0, r);
  sh.addColorStop(0, 'rgba(255,255,255,' + a + ')'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,20,60,.35)');
  cx.fillStyle = sh; cx.fill();
}
// ボールの絵（中心が 0,0）
const DRAW = {
  soccer(r) {
    cx.fillStyle = '#fff'; circ(r); cx.fill();
    cx.save(); circ(r); cx.clip(); cx.fillStyle = '#1b1b1b';
    const pent = (px, py, s, a) => { cx.beginPath(); for (let i = 0; i < 5; i++) { const q = a + i * Math.PI * 2 / 5; cx.lineTo(px + Math.cos(q) * s, py + Math.sin(q) * s); } cx.closePath(); cx.fill(); };
    pent(0, 0, r * .36, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const q = -Math.PI / 2 + i * Math.PI * 2 / 5; pent(Math.cos(q) * r * .95, Math.sin(q) * r * .95, r * .3, q + Math.PI / 5); }
    cx.restore(); circ(r); gloss(r, .5);
    cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 2; circ(r); cx.stroke();
  },
  tennis(r) {
    cx.fillStyle = '#d6ef3a'; circ(r); cx.fill();
    cx.save(); circ(r); cx.clip(); cx.strokeStyle = '#fff'; cx.lineWidth = 2.5;
    cx.beginPath(); cx.arc(-r * 1.25, 0, r, -1, 1); cx.stroke(); cx.beginPath(); cx.arc(r * 1.25, 0, r, Math.PI - 1, Math.PI + 1); cx.stroke();
    cx.restore(); circ(r); gloss(r, .35);
    cx.strokeStyle = '#5a6a10'; cx.lineWidth = 1.5; circ(r); cx.stroke();
  },
  baseball(r) {   // ブーメラン（前は野球ボール。id はそのまま）：木の「く」の字
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = '#3a1d08'; cx.lineWidth = r * .62; cx.beginPath(); cx.moveTo(-r * 1.15, r * .55); cx.lineTo(0, -r * .45); cx.lineTo(r * 1.15, r * .55); cx.stroke();
    cx.strokeStyle = '#c8823a'; cx.lineWidth = r * .46; cx.stroke();
    cx.strokeStyle = '#e8b070'; cx.lineWidth = r * .14; cx.beginPath(); cx.moveTo(-r * 1.05, r * .42); cx.lineTo(0, -r * .5); cx.lineTo(r * 1.05, r * .42); cx.stroke();
    cx.strokeStyle = '#d8452b'; cx.lineWidth = r * .46; cx.lineCap = 'butt';
    for (const sd of [-1, 1]) { cx.beginPath(); cx.moveTo(sd * r * .78, r * .2); cx.lineTo(sd * r * .92, r * .32); cx.stroke(); }
    cx.lineCap = 'butt';
  },
  rugby(r) {
    cx.fillStyle = '#9a5a2a'; cx.beginPath(); cx.ellipse(0, 0, r * 1.35, r * .82, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#5a2f12'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.ellipse(0, 0, r * 1.35, r * .3, 0, Math.PI * 1.1, Math.PI * 1.9); cx.stroke();
    cx.fillStyle = '#fff'; cx.fillRect(-r * .45, -r * .42, r * .9, 2.5);
    for (let i = -2; i <= 2; i++) cx.fillRect(i * r * .2 - 1, -r * .52, 2.5, r * .22);
    cx.beginPath(); cx.ellipse(0, 0, r * 1.35, r * .82, 0, 0, Math.PI * 2);
    const sh = cx.createRadialGradient(-r * .4, -r * .3, 1, 0, 0, r * 1.3);
    sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
    cx.fillStyle = sh; cx.fill(); cx.strokeStyle = '#3a1d08'; cx.lineWidth = 2; cx.stroke();
  },
  beach(r) {
    const C = ['#e8433a', '#fff', '#2f7fe0', '#fff', '#ffd23a', '#fff'];
    for (let i = 0; i < 6; i++) { cx.fillStyle = C[i]; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, r, i * Math.PI / 3, (i + 1) * Math.PI / 3); cx.fill(); }
    cx.fillStyle = '#fff'; circ(r * .2); cx.fill();
    circ(r); gloss(r, .55); cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 2; circ(r); cx.stroke();
  },
  pingpong(r) {
    cx.fillStyle = '#ff9a2e'; circ(r); cx.fill(); circ(r); gloss(r, .6);
    cx.strokeStyle = '#a04a00'; cx.lineWidth = 1; circ(r); cx.stroke();
  },
  bowling(r) {
    cx.fillStyle = '#2a1f6e'; circ(r); cx.fill();
    cx.fillStyle = '#6a4ad8'; cx.globalAlpha = .5; cx.beginPath(); cx.ellipse(r * .2, r * .1, r * .5, r * .25, .6, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1;
    cx.fillStyle = '#0a0620'; for (const [hx, hy] of [[-r * .3, -r * .35], [r * .05, -r * .45], [-r * .1, -r * .05]]) { cx.beginPath(); cx.arc(hx, hy, r * .12, 0, Math.PI * 2); cx.fill(); }
    circ(r); gloss(r, .7); cx.strokeStyle = '#000'; cx.lineWidth = 2; circ(r); cx.stroke();
  },
  medicine(r) {
    cx.fillStyle = '#6b3524'; circ(r); cx.fill();
    cx.strokeStyle = '#3a1a10'; cx.lineWidth = 2.5;
    cx.beginPath(); cx.moveTo(-r, 0); cx.lineTo(r, 0); cx.stroke(); cx.beginPath(); cx.moveTo(0, -r); cx.lineTo(0, r); cx.stroke();
    cx.fillStyle = '#ffe14d'; cx.font = 'bold ' + Math.round(r * .45) + 'px DotGothic16'; cx.textAlign = 'center'; cx.fillText('5kg', 0, -r * .3);
    circ(r); gloss(r, .3); cx.strokeStyle = '#1e0c06'; cx.lineWidth = 2; circ(r); cx.stroke();
  },
  giant(r) { DRAW.soccer(r); },
  gold(r) {
    DRAW.soccer(r);
    cx.globalCompositeOperation = 'multiply'; cx.fillStyle = '#ffc61a'; circ(r); cx.fill(); cx.globalCompositeOperation = 'source-over';
    circ(r); gloss(r, .7); cx.strokeStyle = '#a8760a'; cx.lineWidth = 2; circ(r); cx.stroke();
    if (Math.floor(performance.now() / 120) % 3 === 0) { cx.fillStyle = '#fff'; cx.fillRect(r * .4, -r * .7, 4, 4); cx.fillRect(-r * .6, r * .2, 3, 3); }
  },
  balloon(r) {
    cx.strokeStyle = '#ddd'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(0, r * 1.15);
    const t = performance.now() / 300; cx.quadraticCurveTo(Math.sin(t) * 8, r * 1.6, Math.sin(t + 1) * 4, r * 2.1); cx.stroke();
    cx.fillStyle = '#e8303a'; cx.beginPath(); cx.moveTo(-4, r * 1.2); cx.lineTo(4, r * 1.2); cx.lineTo(0, r * 1.05); cx.fill();
    cx.beginPath(); cx.ellipse(0, 0, r * .92, r * 1.12, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.55)'; cx.beginPath(); cx.ellipse(-r * .35, -r * .45, r * .16, r * .3, -.4, 0, Math.PI * 2); cx.fill();
  },
  melon(r) {
    cx.fillStyle = '#3a9a2a'; circ(r); cx.fill();
    cx.save(); circ(r); cx.clip(); cx.strokeStyle = '#13401a'; cx.lineWidth = r * .16;
    for (let i = -2; i <= 2; i++) { cx.beginPath(); for (let y = -r; y <= r; y += 4) cx.lineTo(i * r * .42 + Math.sin(y / 4) * 3, y); cx.stroke(); }
    cx.restore(); circ(r); gloss(r, .45); cx.strokeStyle = '#123a12'; cx.lineWidth = 2; circ(r); cx.stroke();
  },
  // 毛糸玉（id は前のねこのまま＝ずかんの記録のため・2026-12-16・本人：ねこをけるのはよくない）。ねこは下で見ているだけ（drawCatPal）
  cat(r) {
    cx.strokeStyle = '#b8325a'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(r * .6, r * .7); cx.quadraticCurveTo(r * 1.3, r * 1.1, r * 1.1, r * 1.6); cx.stroke();
    cx.fillStyle = '#e8507a'; circ(r); cx.fill();
    cx.save(); circ(r); cx.clip(); cx.strokeStyle = '#ff8fb0'; cx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { cx.beginPath(); cx.ellipse(0, 0, r * 1.1, Math.abs(i) * r * .3 + 3, .7, 0, Math.PI * 2); cx.stroke(); }
    for (let i = -2; i <= 2; i++) { cx.beginPath(); cx.moveTo(-r, i * r * .35 - r * .3); cx.quadraticCurveTo(0, i * r * .35 + r * .3, r, i * r * .35 - r * .2); cx.stroke(); }
    cx.restore(); cx.strokeStyle = '#a02848'; cx.lineWidth = 2; circ(r); cx.stroke();
  },
  // ねこ（少しリアルに・茶トラ・2026-12-16・本人）。足もとが +r。st：'sit' すわる・'jump' 手をのばして跳ぶ・'fall' 落ちる。右向きで描く
  catOld(r, st = 'sit') {
    const k = r / 13, t = performance.now() / 1000, C = '#e0893a', D = '#a9561c', L = '#f7e0c4', P = '#f2a0a8';
    cx.save(); cx.scale(k, k); cx.lineCap = 'round'; cx.lineJoin = 'round';
    const ell = (x, y, a, b, q = 0) => { cx.beginPath(); cx.ellipse(x, y, a, b, q, 0, Math.PI * 2); cx.fill(); };
    const leg = (x0, y0, x1, y1, w, c) => { cx.strokeStyle = c || C; cx.lineWidth = w; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); };
    const head = (hx, hy, q, wide) => {
      cx.save(); cx.translate(hx, hy); cx.rotate(q);
      cx.fillStyle = C; for (const sx of [-1, 1]) { cx.beginPath(); cx.moveTo(sx * 3, -6); cx.lineTo(sx * 8, -15); cx.lineTo(sx * 10, -3); cx.fill(); }
      cx.fillStyle = P; for (const sx of [-1, 1]) { cx.beginPath(); cx.moveTo(sx * 5, -6); cx.lineTo(sx * 8, -12); cx.lineTo(sx * 8.8, -5); cx.fill(); }
      cx.fillStyle = C; ell(0, 0, 11, 9);
      cx.strokeStyle = D; cx.lineWidth = 1.6; for (const x of [-3, 0, 3]) { cx.beginPath(); cx.moveTo(x, -8.5); cx.lineTo(x * .8, -4.5); cx.stroke(); }
      cx.fillStyle = L; ell(-2.6, 4, 4.2, 3.2); ell(2.6, 4, 4.2, 3.2);
      for (const sx of [-1, 1]) {
        cx.fillStyle = '#9ccf4a'; ell(sx * 4.5, -1, 2.9, wide ? 2.6 : 2.1);
        cx.fillStyle = '#111'; ell(sx * 4.5, -1, wide ? 1.6 : .7, wide ? 2.3 : 2.1);
        cx.fillStyle = '#fff'; ell(sx * 4.5 + .9, -1.9, .6, .6);
      }
      cx.fillStyle = P; cx.beginPath(); cx.moveTo(-1.6, 1.6); cx.lineTo(1.6, 1.6); cx.lineTo(0, 3.2); cx.fill();
      cx.strokeStyle = '#4a2a14'; cx.lineWidth = .8; cx.beginPath(); cx.moveTo(0, 3.2); cx.lineTo(0, 4.4); cx.moveTo(0, 4.4); cx.quadraticCurveTo(-1.8, 5.8, -3, 4.6); cx.moveTo(0, 4.4); cx.quadraticCurveTo(1.8, 5.8, 3, 4.6); cx.stroke();
      cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = .6;
      for (const sx of [-1, 1]) for (const dy of [-1.2, .6, 2.2]) { cx.beginPath(); cx.moveTo(sx * 5.5, 3.6); cx.lineTo(sx * 15, 3 + dy * 1.6); cx.stroke(); }
      cx.restore();
    };
    if (st === 'sit') {
      const sw = Math.sin(t * 2.4);
      cx.strokeStyle = C; cx.lineWidth = 4.5; cx.beginPath(); cx.moveTo(-9, 13); cx.quadraticCurveTo(-22, 14, -20 + sw * 3, -2); cx.stroke();
      cx.strokeStyle = D; cx.lineWidth = 4.6; cx.setLineDash([2.5, 3]); cx.beginPath(); cx.moveTo(-12, 13.6); cx.quadraticCurveTo(-22, 14, -20 + sw * 3, -2); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = C; ell(-3, 6, 11, 10, -.15);
      cx.fillStyle = D; for (const a of [-.5, 0, .5]) { cx.save(); cx.translate(-6, 4); cx.rotate(a); cx.fillRect(-1, -9, 2, 7); cx.restore(); }
      cx.fillStyle = L; ell(5, 6, 5, 8);
      leg(3, 6, 3, 14.5, 4); leg(8, 6, 8, 14.5, 4); cx.fillStyle = L; ell(3.4, 15, 2.6, 1.6); ell(8.4, 15, 2.6, 1.6);
      cx.fillStyle = C; ell(-7, 13, 7, 3.5);
      head(5, -8, Math.sin(t * 1.3) * .06, S.catT > 0);
    } else {
      const up = st === 'jump';
      cx.strokeStyle = C; cx.lineWidth = 4.5; cx.beginPath(); cx.moveTo(-8, 10); cx.quadraticCurveTo(-18, 22, -26, 14 + Math.sin(t * 9) * 4); cx.stroke();
      leg(-6, 8, -12, 20, 4); leg(-2, 9, -5, 21, 4);
      cx.fillStyle = C; ell(-1, 2, 8, 13, -.45);
      cx.fillStyle = D; for (const y of [-4, 1, 6]) { cx.save(); cx.translate(-5, y); cx.rotate(-.45); cx.fillRect(-4, -1, 6, 2); cx.restore(); }
      cx.fillStyle = L; ell(4, 3, 3.8, 8, -.45);
      if (up) { leg(5, -2, 14, -24, 4); cx.fillStyle = L; ell(14.5, -25, 3, 2.6); cx.fillStyle = P; ell(14.5, -24.5, 1.4, 1.2); leg(8, 2, 14, 8, 4); }
      else { leg(5, 0, 12, 10, 4); leg(9, 2, 15, 9, 4); }
      head(6, -12, -.15, true);
    }
    cx.restore(); cx.lineCap = 'butt';
  },
  // ルービックキューブ（前はおにぎり・2026-12-16・本人）
  onigiri(r, done) {
    const rr = (x, y, w, h, q) => { cx.beginPath(); cx.moveTo(x + q, y); cx.arcTo(x + w, y, x + w, y + h, q); cx.arcTo(x + w, y + h, x, y + h, q); cx.arcTo(x, y + h, x, y, q); cx.arcTo(x, y, x + w, y, q); cx.closePath(); };   // 古い端末にない roundRect のかわり
    const a = r * .95, c = ['#e8303a', '#2a7ae8', '#ffd21e', '#2fb24a', '#ff8a1e', '#ffffff'], g = a * 2 / 3;
    // そろった数（10 回けるとそろう・2026-12-16・本人）：けるたびに 1 マスずつ赤にそろっていく
    if (done == null) { done = 0; if (S && S.solved) { done = 9; const k = 1.2 + Math.sin(performance.now() / 70) * .06; cx.scale(k, k); } else if (S && S.ball && S.ball.id === 'onigiri' && mode !== 'title') { const need = KR.cubeNeed(S); done = Math.min(8, Math.floor((S.n - S.bn) * 9 / need)); } }
    const ORD = [4, 0, 8, 2, 6, 1, 7, 3, 5], ok = new Set(ORD.slice(0, done));
    cx.fillStyle = '#151515'; rr(-a, -a, a * 2, a * 2, a * .22); cx.fill();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const q = i + j * 3; cx.fillStyle = ok.has(q) ? c[0] : c[[2, 1, 3, 3, 5, 4, 1, 2, 3][q]]; rr(-a + i * g + 1.6, -a + j * g + 1.6, g - 3.2, g - 3.2, 1.6); cx.fill();
    }
    cx.fillStyle = 'rgba(255,255,255,.22)'; rr(-a + 3, -a + 3, a * 2 - 6, a * .5, a * .15); cx.fill();
  },
  // ROBIT のレアのボール：本人のアイコン（黒いドットのマークと白い顔・2026-12-16 にもらった X のアイコンから写した）
  robit(r) {
    const t = performance.now() / 1000;
    cx.save(); cx.rotate(t * 2); cx.fillStyle = 'rgba(255,225,77,.35)';
    for (let i = 0; i < 8; i++) { cx.rotate(Math.PI / 4); cx.beginPath(); cx.moveTo(-4, 0); cx.lineTo(4, 0); cx.lineTo(0, r * 1.7); cx.fill(); }
    cx.restore();
    // 白い丸はなし。黒いマークと白い顔だけ（2026-12-16・本人）
    const u = r * 1.9 / ROBIT_PX.length, w = ROBIT_PX[0].length, ox = -w * u / 2, oy = -ROBIT_PX.length * u / 2;
    cx.fillStyle = '#fff'; cx.fillRect(ox + 6 * u, oy + 14 * u, 14 * u, 11 * u);   // 顔
    cx.fillStyle = '#000';
    ROBIT_PX.forEach((row, y) => { for (let x = 0; x < w; x++) if (row[x] === '#') cx.fillRect(ox + x * u - .2, oy + y * u - .2, u + .4, u + .4); });
    if (Math.floor(t * 5) % 3 === 0) { cx.fillStyle = '#ffe14d'; cx.fillRect(r * .75, -r * 1.05, 3, 3); }
  },
  octopus(r) {
    const t = performance.now() / 150;
    // 足 8 本（2026-12-18・本人：もっとたこっぽく）：根もとが太く先が細い・先がくるんと外へ巻く・うねうね動く・吸盤つき。奥の 4 本は暗く
    const leg = (i, back) => {
      const side = i < 3.5 ? -1 : 1, a0 = (i - 3.5) * .26, N = 14, L = r * 1.25 / N, P = [];
      let x = (i - 3.5) * r * .2, y = r * .25, ang = a0;
      for (let j = 0; j <= N; j++) { const q = j / N; P.push([x, y, ang, r * .19 * (1 - q * .85)]); ang = a0 - side * 2.4 * q * q + Math.sin(t * .8 + i * 1.3 + q * 4) * .45 * q; x += Math.sin(ang) * L; y += Math.cos(ang) * L; }
      cx.fillStyle = back ? '#b8382a' : '#e8503a'; cx.beginPath();
      P.forEach(([px, py, an, w]) => cx.lineTo(px + Math.cos(an) * w, py - Math.sin(an) * w));
      for (let j = P.length - 1; j >= 0; j--) { const [px, py, an, w] = P[j]; cx.lineTo(px - Math.cos(an) * w, py + Math.sin(an) * w); }
      cx.closePath(); cx.fill();
      if (!back) { cx.fillStyle = '#ffd0c0'; for (let j = 3; j < N - 1; j += 2) { const [px, py, an, w] = P[j], o = -side * w * .45; cx.beginPath(); cx.arc(px + Math.cos(an) * o, py - Math.sin(an) * o, Math.max(1, w * .38), 0, Math.PI * 2); cx.fill(); } }
    };
    for (const i of [1, 6, 3, 4]) leg(i, 1);
    for (const i of [0, 7, 2, 5]) leg(i, 0);
    cx.fillStyle = '#e8503a';
    cx.beginPath(); cx.ellipse(0, -r * .2, r * .9, r * .85, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#fff'; for (const sx of [-1, 1]) { cx.beginPath(); cx.arc(sx * r * .32, -r * .05, r * .2, 0, Math.PI * 2); cx.fill(); }
    cx.fillStyle = '#111'; for (const sx of [-1, 1]) { cx.beginPath(); cx.arc(sx * r * .32, -r * .02, r * .1, 0, Math.PI * 2); cx.fill(); }
    cx.fillStyle = '#c8302a'; cx.beginPath(); cx.ellipse(0, r * .3, r * .15, r * .12, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.4)'; cx.beginPath(); cx.ellipse(-r * .3, -r * .65, r * .25, r * .12, -.3, 0, Math.PI * 2); cx.fill();
  },
  fugu(r) {
    const puffed = r > 27;
    cx.fillStyle = '#e8c86a';
    if (puffed) { cx.strokeStyle = '#8a6a2a'; cx.lineWidth = 2; for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8; cx.beginPath(); cx.moveTo(Math.cos(q) * r * .9, Math.sin(q) * r * .9); cx.lineTo(Math.cos(q) * r * 1.25, Math.sin(q) * r * 1.25); cx.stroke(); } }
    cx.beginPath(); cx.ellipse(0, 0, r, puffed ? r : r * .75, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#f8f0d8'; cx.beginPath(); cx.ellipse(0, r * .35, r * .7, r * .45, 0, 0, Math.PI); cx.fill();
    cx.fillStyle = '#c8a040'; cx.beginPath(); cx.moveTo(-r * .95, 0); cx.lineTo(-r * 1.4, -r * .35); cx.lineTo(-r * 1.4, r * .35); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(r * .45, -r * .2, r * .2, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#111'; cx.beginPath(); cx.arc(r * .5, -r * .18, r * .1, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#c86a4a'; cx.beginPath(); cx.arc(r * .9, r * .1, r * .1, 0, Math.PI * 2); cx.fill();
  },
  snow(r) {   // ふわっとした雪：でこぼこのふち・青い影・きらきら
    cx.beginPath(); for (let i = 0; i <= 24; i++) { const q = i / 24 * Math.PI * 2, k = r * (1 + Math.sin(i * 2.7) * .035); cx.lineTo(Math.cos(q) * k, Math.sin(q) * k); }
    const g = cx.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#f2f7ff'); g.addColorStop(1, '#c8d8ee');
    cx.fillStyle = g; cx.fill(); cx.strokeStyle = '#b4c8e2'; cx.lineWidth = 1.2; cx.stroke();
    cx.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const q = i * 2.1, d = r * (.25 + (i % 3) * .2); cx.fillRect(Math.cos(q) * d - .8, Math.sin(q) * d - .8, 1.6, 1.6); }
    cx.fillStyle = 'rgba(160,190,230,.25)'; cx.beginPath(); cx.ellipse(r * .2, r * .45, r * .55, r * .25, -.3, 0, Math.PI * 2); cx.fill();
  },
  daruma(r) {
    cx.fillStyle = '#d8282a'; cx.beginPath(); cx.ellipse(0, r * .08, r * .95, r, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#fbf0e0'; cx.beginPath(); cx.ellipse(0, -r * .2, r * .58, r * .5, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#111'; cx.lineWidth = 3; cx.strokeStyle = '#111';
    for (const sx of [-1, 1]) { cx.beginPath(); cx.arc(sx * r * .24, -r * .25, r * .1, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.moveTo(sx * r * .1, -r * .5); cx.quadraticCurveTo(sx * r * .3, -r * .62, sx * r * .45, -r * .45); cx.stroke(); }
    cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-r * .3, r * .05); cx.quadraticCurveTo(0, r * .22, r * .3, r * .05); cx.stroke();
    cx.fillStyle = '#ffd23a'; cx.font = Math.round(r * .5) + 'px DotGothic16'; cx.textAlign = 'center'; cx.fillText('福', 0, r * .72);
  },
  bomb(r) {
    const left = Math.max(0, S.fuse) / (S.ball.fuse || 1), t = performance.now() / 60;
    cx.strokeStyle = '#8a6a3a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(r * .45, -r * .8); cx.quadraticCurveTo(r * .8, -r * 1.2, r * (.6 + left * .6), -r * (1.0 + left * .5)); cx.stroke();
    if (mode === 'play') { const fx0 = r * (.6 + left * .6), fy0 = -r * (1.0 + left * .5); cx.fillStyle = t % 2 < 1 ? '#ffe14d' : '#ff5a2a'; cx.beginPath(); cx.arc(fx0, fy0, 4 + Math.random() * 3, 0, Math.PI * 2); cx.fill(); }
    cx.fillStyle = '#555'; cx.fillRect(r * .25, -r * .95, r * .4, r * .3);
    cx.fillStyle = left < .35 && Math.floor(t / 2) % 2 ? '#8a1a1a' : '#1b1b22'; circ(r); cx.fill();
    circ(r); gloss(r, .55);
  },
  earth(r) {
    cx.fillStyle = '#2a7ad8'; circ(r); cx.fill();
    cx.save(); circ(r); cx.clip(); cx.fillStyle = '#4ab04a';
    // ゆっくり自転する（2026-12-18・本人）：大陸を経度で持ち、回して見える側だけ描く（はしほど細く）
    const sp = performance.now() / 1000 * .45;
    for (const [lo, y, a, b] of [[0, -.3, .5, .3], [1.1, -.5, .35, .2], [1.6, .3, .4, .45], [3, .5, .35, .2], [3.9, .2, .25, .35], [4.8, -.2, .45, .3]]) {
      const l = lo + sp, c = Math.cos(l); if (c < -.15) continue;
      cx.beginPath(); cx.ellipse(Math.sin(l) * r * Math.sqrt(1 - y * y), y * r, a * r * Math.max(.08, c), b * r, 0, 0, Math.PI * 2); cx.fill(); }
    const sh = cx.createLinearGradient(-r, 0, r, 0); sh.addColorStop(0, 'rgba(0,0,30,.0)'); sh.addColorStop(1, 'rgba(0,0,30,.35)'); cx.fillStyle = sh; cx.fillRect(-r, -r, r * 2, r * 2);
    cx.fillStyle = 'rgba(255,255,255,.75)'; cx.beginPath(); cx.ellipse(0, -r * .9, r * .6, r * .2, 0, 0, Math.PI * 2); cx.fill();
    cx.restore(); circ(r); gloss(r, .4); cx.strokeStyle = 'rgba(150,200,255,.6)'; cx.lineWidth = 3; circ(r + 2); cx.stroke();
  },
  tp(r) {   // 横から見たロール。4 回けると紙がなくなって芯だけ
    const core = r <= 14.5, w = Math.max(r, 17) * 1.05, h = r * .9;
    if (core) {                                                   // 芯（茶色のボール紙の筒）
      cx.fillStyle = '#c49a62'; cx.beginPath(); cx.roundRect(-w, -h, w * 2, h * 2, 3); cx.fill();
      const g = cx.createLinearGradient(0, -h, 0, h); g.addColorStop(0, 'rgba(255,230,190,.5)'); g.addColorStop(1, 'rgba(80,50,20,.4)'); cx.fillStyle = g; cx.fill();
      cx.strokeStyle = 'rgba(90,60,30,.6)'; cx.lineWidth = 1; cx.beginPath();
      for (let x = -w - h * 2; x < w; x += 9) { cx.moveTo(Math.max(-w, x), -h + Math.max(0, -w - x)); cx.lineTo(Math.min(w, x + h * 2), h - Math.max(0, x + h * 2 - w)); }
      cx.stroke();
      cx.fillStyle = '#d8b07a'; cx.beginPath(); cx.ellipse(-w, 0, h * .35, h, 0, 0, 7); cx.fill();
      cx.fillStyle = '#3a2814'; cx.beginPath(); cx.ellipse(-w, 0, h * .25, h * .78, 0, 0, 7); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.8)'; cx.fillRect(w * .1, -h + 1, w * .7, 1.5);   // のりで残った紙
      return;
    }
    cx.fillStyle = '#f4f2ea'; cx.beginPath(); cx.roundRect(-w, -h, w * 2, h * 2, h * .35); cx.fill();
    const g = cx.createLinearGradient(0, -h, 0, h); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(150,140,120,.35)');
    cx.fillStyle = g; cx.fill();
    cx.fillStyle = 'rgba(170,165,150,.45)'; for (let x = -w + 5; x < w - 6; x += 6) for (let y = -h + 5; y < h - 3; y += 6) cx.fillRect(x + ((y / 6) & 1) * 3, y, 1.5, 1.5);
    cx.strokeStyle = '#cfcabb'; cx.lineWidth = 1; cx.beginPath();
    for (let y = -h; y <= h; y += 3) cx.lineTo(w + Math.sin(y * .9) * 1.2, y); cx.stroke();
    const ch = 12;                                                // 芯の大きさは変わらない
    cx.fillStyle = '#ebe7dc'; cx.beginPath(); cx.ellipse(-w + 2, 0, h * .3, h, 0, 0, 7); cx.fill(); cx.strokeStyle = '#cfcabb'; cx.stroke();
    for (let k = .4; k < 1; k += .2) { cx.beginPath(); cx.ellipse(-w + 2, 0, h * .3 * k, h * k, 0, 0, 7); cx.stroke(); }
    cx.fillStyle = '#b08a5a'; cx.beginPath(); cx.ellipse(-w + 2, 0, ch * .35, ch, 0, 0, 7); cx.fill();
    cx.fillStyle = '#3a2814'; cx.beginPath(); cx.ellipse(-w + 2, 0, ch * .25, ch * .78, 0, 0, 7); cx.fill();
    // たれた紙は描かない（うしろにのびる紙の帯だけにする）
  },
  phone(r) {   // 細いふち・ダイナミックアイランド・時計と電池・色とりどりのアプリ・ドック・ホームバー
    const w = r * .95, h = r * 1.75, broke = S.over && S.why === 'drop', rr = w * .45;
    cx.fillStyle = '#9aa0aa'; cx.fillRect(w - 1, -h * .45, 2.5, h * .3); cx.fillRect(-w - 1.5, -h * .55, 2.5, h * .14); cx.fillRect(-w - 1.5, -h * .33, 2.5, h * .2);   // 横のボタン
    cx.fillStyle = '#1a1a1e'; cx.beginPath(); cx.roundRect(-w, -h, w * 2, h * 2, rr); cx.fill();
    cx.strokeStyle = '#6a6e78'; cx.lineWidth = 1.2; cx.stroke();
    const sw = w - 2.2, sh = h - 2.2;
    cx.save(); cx.beginPath(); cx.roundRect(-sw, -sh, sw * 2, sh * 2, rr - 2); cx.clip();
    const g = cx.createLinearGradient(-sw, -sh, sw, sh); g.addColorStop(0, '#ff7ab0'); g.addColorStop(.5, '#8a6aff'); g.addColorStop(1, '#3ac0ff');
    cx.fillStyle = g; cx.fillRect(-sw, -sh, sw * 2, sh * 2);
    cx.fillStyle = '#fff'; cx.font = 'bold 6px sans-serif'; cx.textAlign = 'left'; cx.fillText('9:41', -sw + 3, -sh + 7);
    cx.strokeStyle = '#fff'; cx.lineWidth = .8; cx.strokeRect(sw - 9, -sh + 3, 6, 3.5); cx.fillStyle = S.over ? '#f33' : '#fff'; cx.fillRect(sw - 8.5, -sh + 3.5, S.over ? 1 : 4, 2.5);
    cx.fillStyle = '#000'; cx.beginPath(); cx.roundRect(-w * .32, -sh + 2, w * .64, 4.5, 2.2); cx.fill();   // ダイナミックアイランド
    const C = ['#34c759', '#ff9500', '#ff3b30', '#007aff', '#ffcc00', '#5856d6', '#ff2d55', '#30b0c7', '#fff', '#a2845e', '#64d2ff', '#1c1c1e'];
    const cols = 4, gap = sw * 2 / cols, s = gap * .72;
    for (let j = 0; j < 4; j++) for (let i = 0; i < cols; i++) { cx.fillStyle = C[(i + j * 3) % C.length]; cx.beginPath(); cx.roundRect(-sw + gap * i + (gap - s) / 2, -sh + 11 + j * gap * 1.15, s, s, s * .28); cx.fill(); }
    cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.roundRect(-sw + 2, sh - gap - 5, sw * 2 - 4, gap + 1, 4); cx.fill();   // ドック
    for (let i = 0; i < cols; i++) { cx.fillStyle = ['#34c759', '#007aff', '#ff3b30', '#ff9500'][i]; cx.beginPath(); cx.roundRect(-sw + gap * i + (gap - s) / 2, sh - gap - 4 + (gap + 1 - s) / 2, s, s, s * .28); cx.fill(); }
    cx.fillStyle = '#fff'; cx.fillRect(-w * .3, sh - 2.5, w * .6, 1.2);   // ホームバー
    cx.fillStyle = 'rgba(255,255,255,.18)'; cx.beginPath(); cx.moveTo(-sw, -sh); cx.lineTo(sw * .2, -sh); cx.lineTo(-sw, sh * .3); cx.fill();   // 画面のてかり
    cx.restore();
    if (broke) { cx.strokeStyle = '#fff'; cx.lineWidth = 1.2; cx.beginPath();
      for (const [a, l] of [[0.3, 1], [1.4, .8], [2.5, 1.1], [3.7, .9], [4.6, 1], [5.6, .7]]) { cx.moveTo(-3, 4); cx.lineTo(-3 + Math.cos(a) * w * .5, 4 + Math.sin(a) * h * .4); cx.lineTo(-3 + Math.cos(a + .3) * w * l, 4 + Math.sin(a + .3) * h * l); }
      cx.stroke(); }
  },
  ojisan(r) {
    const ouch = S.catT > 0 || S.over;
    cx.fillStyle = '#2a3a5a'; cx.fillRect(-r * .9, r * .45, r * 1.8, r * .6);                          // スーツ
    cx.fillStyle = '#d8282a'; cx.beginPath(); cx.moveTo(-4, r * .45); cx.lineTo(4, r * .45); cx.lineTo(0, r * 1.05); cx.fill(); // ネクタイ
    cx.fillStyle = '#f4c8a0'; cx.beginPath(); cx.ellipse(0, -r * .05, r * .85, r * .75, 0, 0, Math.PI * 2); cx.fill();          // 顔
    cx.fillStyle = '#333'; cx.fillRect(-r * .85, -r * .45, r * .3, r * .35); cx.fillRect(r * .55, -r * .45, r * .3, r * .35); // 横の髪
    cx.fillStyle = 'rgba(255,255,255,.6)'; cx.beginPath(); cx.ellipse(-r * .2, -r * .62, r * .25, r * .1, 0, 0, Math.PI * 2); cx.fill(); // てかり
    cx.strokeStyle = '#222'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(-r * .3, -r * .12, r * .14, 0, Math.PI * 2); cx.moveTo(r * .44, -r * .12); cx.arc(r * .3, -r * .12, r * .14, 0, Math.PI * 2); cx.moveTo(-r * .16, -r * .12); cx.lineTo(r * .16, -r * .12); cx.stroke(); // めがね
    cx.fillStyle = '#333'; cx.fillRect(-r * .3, r * .12, r * .6, r * .09);                              // ひげ
    if (ouch) { cx.beginPath(); cx.ellipse(0, r * .35, r * .14, r * .1, 0, 0, Math.PI * 2); cx.fill(); } else { cx.fillRect(-r * .15, r * .33, r * .3, 2); }
    cx.fillStyle = '#ffb0a0'; cx.globalAlpha = .6; cx.beginPath(); cx.arc(-r * .5, r * .15, r * .12, 0, Math.PI * 2); cx.arc(r * .5, r * .15, r * .12, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1;
  },
  // シャトル（id は前のニワトリのまま）：下がコルク・上に羽根。ふわっと浮くときに羽根がふるえる
  chicken(r) {
    const fl = S.catT > 0 ? Math.sin(performance.now() / 25) * 2 : 0;
    cx.fillStyle = '#f4f4ee'; cx.strokeStyle = '#b8b8b0'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(-r * .38, r * .35); cx.lineTo(-r * .95 - fl, -r * 1.05); cx.lineTo(r * .95 + fl, -r * 1.05); cx.lineTo(r * .38, r * .35); cx.closePath(); cx.fill(); cx.stroke();
    for (let i = -3; i <= 3; i++) { cx.beginPath(); cx.moveTo(i * r * .1, r * .35); cx.lineTo(i * r * .3 + i * fl * .3, -r * 1.05); cx.stroke(); }
    cx.fillStyle = '#e8e8e0'; for (let i = -3; i <= 3; i++) { cx.beginPath(); cx.arc(i * r * .3 + i * fl * .3, -r * 1.05, r * .17, Math.PI, 0); cx.fill(); cx.stroke(); }
    cx.strokeStyle = '#d03040'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(-r * .62, -r * .2); cx.lineTo(r * .62, -r * .2); cx.stroke();
    cx.fillStyle = '#f2e6c8'; cx.strokeStyle = '#a89060'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(0, r * .35, r * .42, 0, Math.PI); cx.closePath(); cx.fill(); cx.stroke();
    cx.fillStyle = '#d03040'; cx.fillRect(-r * .42, r * .3, r * .84, r * .12);
  },
  chickenOld(r) {
    const flap = S.catT > 0 ? Math.sin(performance.now() / 30) : 0;
    cx.fillStyle = '#e8b030'; cx.fillRect(-r * .3, r * .75, 3, r * .4); cx.fillRect(r * .15, r * .75, 3, r * .4);
    cx.fillStyle = '#fbfbf4'; cx.beginPath(); cx.ellipse(0, r * .1, r * .85, r * .75, 0, 0, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.ellipse(-r * .7, -r * .2, r * .35, r * .5, -.5, 0, Math.PI * 2); cx.fill();        // しっぽ
    cx.save(); cx.translate(r * .1, r * .05); cx.rotate(-.3 - flap * .8); cx.fillStyle = '#e8e8dc'; cx.beginPath(); cx.ellipse(-r * .2, 0, r * .5, r * .25, 0, 0, Math.PI * 2); cx.fill(); cx.restore(); // はね
    cx.fillStyle = '#fbfbf4'; cx.beginPath(); cx.arc(r * .45, -r * .5, r * .4, 0, Math.PI * 2); cx.fill();  // 頭
    cx.fillStyle = '#e8282a'; cx.beginPath(); cx.arc(r * .35, -r * .9, r * .13, 0, Math.PI * 2); cx.arc(r * .55, -r * .92, r * .13, 0, Math.PI * 2); cx.fill(); // とさか
    cx.beginPath(); cx.ellipse(r * .78, -r * .3, r * .08, r * .14, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#f0a020'; cx.beginPath(); cx.moveTo(r * .8, -r * .55); cx.lineTo(r * 1.1, -r * .48); cx.lineTo(r * .8, -r * .4); cx.fill(); // くちばし
    cx.fillStyle = '#111'; cx.beginPath(); cx.arc(r * .55, -r * .58, r * .07, 0, Math.PI * 2); cx.fill();
  },
  moon(r) {
    cx.fillStyle = '#e8e4d0'; circ(r); cx.fill();
    cx.fillStyle = '#c8c2a8'; for (const [x, y, a] of [[-.35, -.3, .22], [.3, .1, .3], [-.1, .45, .15], [.45, -.45, .12]]) { cx.beginPath(); cx.arc(x * r, y * r, a * r, 0, Math.PI * 2); cx.fill(); }
    circ(r); gloss(r, .3);
  },
  saturn(r) {
    cx.strokeStyle = '#d8c08a'; cx.lineWidth = 5; cx.beginPath(); cx.ellipse(0, 0, r * 1.8, r * .45, -.35, Math.PI, Math.PI * 2); cx.stroke();
    cx.fillStyle = '#e8c878'; circ(r); cx.fill();
    cx.save(); circ(r); cx.clip(); cx.fillStyle = '#c8a058'; for (let i = -2; i <= 2; i++) cx.fillRect(-r, i * r * .38 - 3, r * 2, 5); cx.restore();
    circ(r); gloss(r, .35);
    cx.strokeStyle = '#f0dca8'; cx.lineWidth = 5; cx.beginPath(); cx.ellipse(0, 0, r * 1.8, r * .45, -.35, 0, Math.PI); cx.stroke();
  },
  sun(r, g1) {   // けるたびに大きくなり、さいごは画面より大きい（2026-12-19・本人：前の光る演出は目がちかちかした）。当たりの大きさは変えない（顔の大きさ＝当たり）
    const t = performance.now() / 400, G = g1 || sunScale(), R = r * G;
    cx.globalAlpha = Math.max(.5, 1 - (G - 1) * .08);
    cx.fillStyle = '#ffb020'; for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6 + t * .1, l = R * (1.3 + Math.sin(t + i) * .05); cx.beginPath(); cx.moveTo(Math.cos(q - .12) * R * .9, Math.sin(q - .12) * R * .9); cx.lineTo(Math.cos(q) * l, Math.sin(q) * l); cx.lineTo(Math.cos(q + .12) * R * .9, Math.sin(q + .12) * R * .9); cx.fill(); }
    const g = cx.createRadialGradient(0, 0, R * .2, 0, 0, R); g.addColorStop(0, '#fff6a0'); g.addColorStop(1, '#ff8a10');
    cx.fillStyle = g; circ(R); cx.fill(); cx.globalAlpha = 1;
    if (G > 1.3) { cx.strokeStyle = 'rgba(138,58,0,.35)'; cx.lineWidth = 2; cx.setLineDash([5, 5]); circ(r); cx.stroke(); cx.setLineDash([]); }
    cx.fillStyle = '#8a3a00'; cx.beginPath(); cx.arc(-r * .3, -r * .1, r * .08, 0, Math.PI * 2); cx.arc(r * .3, -r * .1, r * .08, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#8a3a00'; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, r * .1, r * .3, .3, Math.PI - .3); cx.stroke();
  },
  peach(r) {   // 桃（10 回けると中から桃太郎）
    if (S && S.solved && S.solved.peach && S.ball.peach) { drawMomo(r); return; }
    const g = cx.createRadialGradient(-r * .3, -r * .1, r * .1, 0, 0, r * 1.1); g.addColorStop(0, '#fff0e8'); g.addColorStop(.5, '#ffb0b8'); g.addColorStop(1, '#f06a88');
    cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, -r * .8); cx.bezierCurveTo(r * 1.2, -r * 1.3, r * 1.25, r * .7, 0, r);
    cx.bezierCurveTo(-r * 1.25, r * .7, -r * 1.2, -r * 1.3, 0, -r * .8); cx.fill(); cx.strokeStyle = '#b8405a'; cx.lineWidth = 1.5; cx.stroke();
    cx.strokeStyle = 'rgba(184,64,90,.6)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, -r * .75); cx.quadraticCurveTo(-r * .25, r * .1, 0, r * .95); cx.stroke();
    // ひびが入っていく（あと少しで割れる）
    const k = S && S.ball && S.ball.peach && mode !== 'title' ? (S.n - S.bn) / KR.cubeNeed(S) : 0;
    if (k > .5) { cx.strokeStyle = '#7a2a3a'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-r * .1, -r * .6); let y = -r * .6; for (let i = 0; i < 6 * (k - .5) * 2; i++) { y += r * .2; cx.lineTo((i % 2 ? .1 : -.12) * r, y); } cx.stroke(); }
    cx.fillStyle = '#4aa83a'; for (const sd of [-1, 1]) { cx.beginPath(); cx.ellipse(sd * r * .3, -r * .9, r * .38, r * .16, sd * -.5, 0, Math.PI * 2); cx.fill(); }
    cx.fillStyle = '#6a4a2a'; cx.fillRect(-1.5, -r * 1.05, 3, r * .3);
  },
  clock(r) {   // 目ざまし時計：けるほど針が速く回る
    const sp = S && S.ball && S.ball.accel && mode !== 'title' ? .7 + S.ball.accel * Math.min(10, S.n - S.bn) : 1, t = performance.now() / 1000 * sp * sp;
    cx.fillStyle = '#c8c8d0'; for (const sd of [-1, 1]) { cx.beginPath(); cx.arc(sd * r * .62, -r * .92, r * .3, Math.PI, 0); cx.fill(); }   // ベル
    cx.fillStyle = '#d8452b'; circ(r); cx.fill(); cx.fillStyle = '#fbf7ee'; circ(r * .8); cx.fill();
    cx.fillStyle = '#0b1a2e'; for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6; cx.fillRect(Math.cos(q) * r * .64 - 1.2, Math.sin(q) * r * .64 - 1.2, 2.4, 2.4); }
    cx.strokeStyle = '#0b1a2e'; cx.lineCap = 'round';
    cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Math.cos(t * .5 - 1.57) * r * .38, Math.sin(t * .5 - 1.57) * r * .38); cx.stroke();
    cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Math.cos(t * 6 - 1.57) * r * .6, Math.sin(t * 6 - 1.57) * r * .6); cx.stroke(); cx.lineCap = 'butt';
    cx.fillStyle = '#0b1a2e'; circ(2.5); cx.fill(); circ(r); gloss(r, .35);
  },
  egg(r) {
    cx.beginPath(); cx.ellipse(0, r * .1, r * .85, r * 1.15, 0, 0, Math.PI * 2);
    cx.fillStyle = '#fbf3e2'; cx.fill();
    const sh = cx.createRadialGradient(-r * .3, -r * .4, 1, 0, 0, r * 1.2);
    sh.addColorStop(0, 'rgba(255,255,255,.7)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,90,40,.3)');
    cx.fillStyle = sh; cx.fill(); cx.strokeStyle = '#8a7a5a'; cx.lineWidth = 1.5; cx.stroke();
  },
};
// ROBIT のアイコンのドット（半マスずつ・26 × 29）
const ROBIT_PX = ['############......########', '############......########', '############......########', '############......########', '############......########', '############......########',
  '......######........######', '......######........######', '......######........######', '......######........######',
  '......####################', '......####################', '......####################', '......####################',
  '######..............######', '######..............######', '######..............######', '######..##....##....######', '######..##....##....######',
  '######..............######', '######..............######', '######....######....######', '######....######....######', '######..............######', '######..............######',
  '......####################', '......####################', '......####################', '......####################'];
const UPRIGHT = { earth: 1, peach: 1, clock: 1, robit: 1, ojisan: 1, chicken: 1, balloon: 1, octopus: 1, fugu: 1, daruma: 1, bomb: 1 };
// 毛糸玉の回は、ねこが地面で見上げて追いかける（けらない）。落とすと毛糸玉にじゃれつく
// ねこは跳んで毛糸玉をはたく（キックラインより上だけ）。けれる所（キックラインより下）に毛糸玉があるときは、横へよけて待つ
let catX = W / 2, catJ = null;
function drawCatPal(dt) {
  if (S.ball.id !== 'cat' || mode === 'title') { catX = S.x; catJ = null; return; }
  const r = 16, gy = GROUND - r, t = performance.now() / 1000, down = S.over && S.why === 'drop';
  if (S.cj > 0 && !catJ) catJ = { t: 0, x0: catX };
  let x, y, up = false;
  if (catJ && !down) {
    catJ.t += dt; const T1 = KR.CAT_JUMP, T2 = T1 + .45;
    if (catJ.t < T1) { const k = catJ.t / T1, e = 1 - (1 - k) * (1 - k); x = catJ.x0 + (S.x - catJ.x0) * e; y = gy + (S.y + S.r + r * .6 - gy) * e; catJ.x1 = x; catJ.y1 = y; up = true; }
    else if (catJ.t < T2) { const k = (catJ.t - T1) / (T2 - T1); if (catJ.sd == null) catJ.sd = catJ.x0 < catJ.x1 ? -1 : 1; x = catJ.x1 + catJ.sd * (S.r + 55) * Math.min(1, k * 1.6); y = catJ.y1 + (gy - catJ.y1) * k * k; up = k < .3; }
    else { catJ = null; }
    if (catJ) catX = x;
  }
  if (!catJ || down) {
    catJ = null;
    let tx = down ? S.x - S.r - 10 : S.x;
    if (!down && S.y + S.r > KR.KICK_Y - 30) tx = S.x + (catX < S.x ? -1 : 1) * (S.r + 55);   // けれる所では横へよける
    catX += (tx - catX) * Math.min(1, dt * (down ? 6 : 3)); x = catX;
    y = gy - (down ? Math.abs(Math.sin(t * 12)) * 4 : 0);
  }
  const face = S.x >= x ? 1 : -1;   // 毛糸玉のほうを向く
  cx.save(); cx.translate(Math.max(20, Math.min(W - 20, x)), y); cx.scale(face, 1); if (up) S.catT = Math.max(S.catT, .05);
  DRAW.catOld(r, up ? 'jump' : catJ ? 'fall' : 'sit');
  cx.restore();
}
// 桃が割れて、中から桃太郎（2026-12-18・本人）
function drawMomo(r) {
  if (S.solved.left0 == null) S.solved.left0 = S.solved.left;
  const k = Math.min(1, (S.solved.left0 - S.solved.left) / .35);
  const e = 1 - (1 - Math.min(1, k)) ** 3;
  for (const sd of [-1, 1]) {                                   // 2 つに割れた桃
    cx.save(); cx.translate(sd * (4 + e * r * .9), r * .2 * e); cx.rotate(sd * e * .6);
    cx.fillStyle = '#ffb0b8'; cx.beginPath(); cx.arc(0, 0, r * .85, sd > 0 ? -Math.PI / 2 : Math.PI / 2, sd > 0 ? Math.PI / 2 : Math.PI * 1.5); cx.fill();
    cx.fillStyle = '#fff3c8'; cx.beginPath(); cx.ellipse(0, 0, r * .18, r * .8, 0, 0, Math.PI * 2); cx.fill();
    cx.restore();
  }
  cx.save(); cx.translate(0, -r * .1 - e * r * .5); const s = .5 + e * .5; cx.scale(s, s);   // 桃太郎（はちまき・赤い服・旗）
  cx.fillStyle = '#3a6ad8'; cx.fillRect(-r * .45, r * .1, r * .9, r * .65);
  cx.fillStyle = '#d8452b'; cx.fillRect(-r * .45, r * .1, r * .9, r * .16);
  cx.fillStyle = '#ffd8b0'; circ(r * .42); cx.fill();
  cx.fillStyle = '#111'; cx.beginPath(); cx.arc(0, -r * .1, r * .42, Math.PI, 0); cx.fill(); cx.fillRect(-r * .08, -r * .7, r * .16, r * .2);
  cx.fillStyle = '#fff'; cx.fillRect(-r * .44, -r * .22, r * .88, r * .1); cx.fillStyle = '#d8452b'; cx.beginPath(); cx.arc(0, -r * .17, r * .07, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#111'; cx.fillRect(-r * .2, -r * .02, r * .08, r * .08); cx.fillRect(r * .12, -r * .02, r * .08, r * .08);
  cx.fillStyle = '#d8452b'; cx.fillRect(-r * .1, r * .16, r * .2, r * .05);
  cx.fillStyle = '#6a4a2a'; cx.fillRect(r * .5, -r * 1.2, 2.5, r * 1.6);   // 旗「日本一」
  cx.fillStyle = '#fff'; cx.fillRect(r * .55, -r * 1.2, r * .55, r * 1.1); cx.strokeStyle = '#d8452b'; cx.lineWidth = 1; cx.strokeRect(r * .55, -r * 1.2, r * .55, r * 1.1);
  cx.fillStyle = '#111'; cx.font = 'bold ' + Math.round(r * .32) + 'px DotGothic16'; cx.textAlign = 'center';
  ['日', '本', '一'].forEach((c, i) => cx.fillText(c, r * .83, -r * .88 + i * r * .34));
  cx.restore();
}
// ボウリングのピン：立っているもの・たおれて飛んでいくもの
const pinFly = new Map();
function drawPins(t) {
  if (!S.pins) { pinFly.clear(); return; }
  for (const p of S.pins) {
    let x = p.x, y = p.y, a = 0, al = 1;
    if (p.down) {
      if (!pinFly.has(p)) pinFly.set(p, performance.now());
      const k = (performance.now() - pinFly.get(p)) / 1000; if (k > 1) continue;
      x += (p.dir || 1) * k * 160; y += -k * 120 + k * k * 300; a = (p.dir || 1) * k * 9; al = 1 - k;
    }
    cx.save(); cx.globalAlpha = al; cx.translate(x, y); cx.rotate(a); cx.scale(KR.PIN_SC, KR.PIN_SC);
    cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.ellipse(1, 11, 7, 2.5, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#fbf7ee'; cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(-3, -11); cx.quadraticCurveTo(0, -15, 3, -11); cx.quadraticCurveTo(4, -6, 2.5, -4); cx.quadraticCurveTo(7, 2, 5, 9); cx.lineTo(-5, 9); cx.quadraticCurveTo(-7, 2, -2.5, -4); cx.quadraticCurveTo(-4, -6, -3, -11); cx.fill(); cx.stroke();
    cx.fillStyle = '#d8452b'; cx.fillRect(-2.6, -7, 5.2, 1.6); cx.fillRect(-2.4, -4.6, 4.8, 1.4);
    cx.restore();
  }
  cx.globalAlpha = 1;
  const left = S.pins.filter(p => !p.down).length;
  if (left > 0 && mode === 'play') { cx.font = '11px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText(T('pinsLeft', left), W / 2, 76); }
}
// ピンポン玉：上のラケット（玉を追いかけて打ち返す）
let rkHitT = 0;
// ピンポン玉のラケット：玉が上がってくるとふりかぶり、打つ（空ぶり）ときにフルスイングして、ふりぬいてからもどる（2026-12-18・本人）
let rkSide = 1;
function drawRacket() {
  if (!S.ball.racket || mode === 'title') return;
  if (S.rkHit) { S.rkHit = 0; rkHitT = performance.now(); SND.pong(); }
  const x = S.rkx, gy = KR.RACKET_Y - 44, L = 40, st = (performance.now() - rkHitT) / 1000;   // グリップを軸にふる（L：グリップから面の真ん中まで）
  const ease = (q) => 1 - Math.pow(1 - q, 3);
  let a;
  if (st < .09) a = -1.5 + 3.4 * ease(st / .09);                 // ふりぬく（速い）
  else if (st < .45) a = 1.9 * (1 - ease((st - .09) / .36));       // ふりぬいたところから、ゆっくりもどる
  else {                                                           // 玉が下から上がってくると、ふりかぶる
    const k = S.vy < 0 ? Math.max(0, Math.min(1, (KR.RACKET_Y + 170 - S.y) / 150)) : 0;
    if (k > 0 && S.y > KR.RACKET_Y) rkSide = S.x >= x ? -1 : 1;
    a = -1.5 * ease(k);
  }
  const draw = (ang, al) => {
    cx.save(); cx.globalAlpha = al; cx.translate(x, gy); cx.rotate(ang * rkSide);
    cx.fillStyle = '#8a5a2a'; cx.fillRect(-4, -2, 8, 22); cx.fillStyle = '#5a3a1a'; cx.fillRect(-4, 4, 8, 3);
    cx.fillStyle = '#0b1a2e'; cx.beginPath(); cx.ellipse(0, L, 21, 19, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#d8303a'; cx.beginPath(); cx.ellipse(0, L, 19, 17, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.25)'; cx.beginPath(); cx.ellipse(-6, L - 5, 8, 5, -.5, 0, Math.PI * 2); cx.fill();
    cx.restore();
  };
  if (st < .2) {                                                   // スイングの残像と風を切る線
    for (let i = 3; i >= 1; i--) { const q = Math.max(0, st - i * .025); const ga = q < .09 ? -1.5 + 3.4 * ease(q / .09) : 1.9 * (1 - ease((q - .09) / .36)); draw(ga, .12 * (4 - i)); }
    cx.save(); cx.strokeStyle = 'rgba(255,255,255,' + (.5 * (1 - st / .2)) + ')'; cx.lineWidth = 3; cx.beginPath();
    cx.arc(x, gy, L + 22, Math.PI / 2 - 1.5 * rkSide, Math.PI / 2 + Math.min(1.9, a) * rkSide, rkSide < 0); cx.stroke(); cx.restore();
  }
  draw(a, 1);
}
// ばくだんの爆発で芝がこげる（そのゲームのあいだ残る・2026-12-18・本人）
const scorch = [];
function addScorch(x) { scorch.push({ x: Math.max(30, Math.min(W - 30, x)), t: performance.now(), d: Array.from({ length: 9 }, () => [Math.random() * 6.28, .7 + Math.random() * .5]) }); }
function drawScorch() {
  for (const c of scorch) {
    cx.fillStyle = 'rgba(30,20,10,.75)'; cx.beginPath(); cx.ellipse(c.x, GROUND - 2, 58, 13, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = 'rgba(15,10,5,.85)'; cx.beginPath(); cx.ellipse(c.x, GROUND - 3, 34, 8, 0, 0, Math.PI * 2); cx.fill();
    for (const [a, d] of c.d) { cx.beginPath(); cx.ellipse(c.x + Math.cos(a) * 52 * d, GROUND - 2 + Math.sin(a) * 11 * d, 8, 3, 0, 0, Math.PI * 2); cx.fill(); }
    const k = (performance.now() - c.t) / 1000;
    if (k < 4) { cx.fillStyle = 'rgba(90,90,90,' + (.35 * (1 - k / 4)) + ')'; for (let i = 0; i < 4; i++) { const yy = GROUND - ((k * 40 + i * 22) % 90); cx.beginPath(); cx.arc(c.x - 20 + i * 13 + Math.sin(k * 2 + i) * 6, yy, 7 + i, 0, Math.PI * 2); cx.fill(); } }   // けむり
  }
}
let sunT = 0;   // 太陽をけった時刻（いまは使っていない）
// メディシンボールを落とすと、ビジュアル系の髪・サングラス・革ジャンの人が腹筋で受け止める「ハッッ！」（2026-12-18・本人。実在の人には似せない）
function absMan(c, v) {   // 100 × 48 のドット絵（v は 'A'＝革ジャン）
  const L = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const E = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };
  const P = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const skin = '#e9b996', sk2 = '#c98d6c', sk3 = '#a86a50', hair = '#121218', hl = '#3e3e52';
  const top = v === 'A' ? '#2b2129' : v === 'B' ? '#f4f2ee' : '#1b1b20', top2 = v === 'A' ? '#4d3d4a' : v === 'B' ? '#c9c4bc' : '#3a3a44';
  // 足（ひざを立てる）
  L([[60, 41], [76, 22], [86, 42]], 8, '#17171d'); L([[62, 38], [75, 23]], 1.5, '#363644'); L([[78, 25], [85, 39]], 1.5, '#363644');
  P([[81, 39], [96, 41], [97, 46], [80, 46]], '#0a0a0a'); R(84, 42, 11, 1, '#4a4a4a');                 // ブーツ
  // ベルト
  L([[58, 35], [61, 46]], 4, '#0d0d0d'); R(58, 39, 3, 3, '#cfd0d8');
  // 胴（上体を少し起こす）：上が腹筋、下は服
  P([[30, 28], [60, 34], [62, 46], [26, 46], [24, 38]], top);
  if (v !== 'C') P([[33, 29], [59, 34], [57, 39], [35, 35]], skin);                                       // 開けた前から見える肌
  else P([[28, 28], [60, 33], [60, 40], [30, 38]], skin);
  P([[34, 33], [57, 37], [56, 39], [36, 37]], sk2);
  for (const x of [40, 45, 50, 55]) L([[x, 31 + (x - 34) * .2], [x - .5, 36 + (x - 34) * .1]], 1, sk3);   // 腹筋
  L([[36, 33.5], [57, 37.5]], 1, sk3);
  L([[33, 30], [38, 30.5]], 1, sk3);                                                                        // 胸の下
  if (v === 'A') { P([[30, 28], [35, 29], [37, 44], [28, 44]], top); P([[56, 33], [61, 34], [62, 44], [58, 44]], top); L([[33, 30], [36, 42]], 1, top2); }
  if (v === 'B') { P([[29, 28], [36, 29], [38, 45], [27, 45]], top); P([[56, 33], [61, 34], [62, 45], [57, 45]], top); L([[33, 29], [37, 43]], 1, top2); }
  if (v === 'C') { P([[20, 26], [30, 27], [34, 46], [16, 46]], '#2a1f1a'); E(24, 27, 7, 3, '#d8cfc0'); E(27, 29, 5, 2.5, '#c2b6a2'); }   // ファーつきコート
  // 後ろの腕（頭のうしろで組む・ひじは上）

  // ビジュアル系の短めの髪（うしろ）：ツンツン立てて、えり足ははねる
  const spikes = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  spikes([[25, 9], [23, 2], [20, 7], [17, 0], [15, 7], [10, 3], [11, 10], [5, 9], [9, 14], [4, 17], [10, 19], [6, 24], [12, 24], [10, 29], [16, 26], [18, 30], [20, 25]], hair);
  L([[18, 3], [17, 10]], 1, hl); L([[11, 6], [13, 12]], 1, hl); L([[7, 16], [12, 18]], 1, hl); L([[22, 4], [21, 9]], 1, '#6a2a8a');   // ハイライトと紫のメッシュ
  // 首
  P([[22, 23], [28, 23], [33, 30], [25, 31]], skin); P([[25, 27], [32, 28], [33, 30], [25, 31]], sk2);
  L([[26, 27], [32, 29]], .8, '#d8d8e0');                                                                    // ネックレス
  // 顔（右を向く横顔）
  E(20.5, 17, 6, 7, skin);
  c.fillStyle = skin; c.beginPath(); c.moveTo(24, 10); c.lineTo(26.5, 12); c.lineTo(27, 15); c.lineTo(29.5, 18.5); c.lineTo(27, 19.5); c.lineTo(27.3, 21.5); c.lineTo(26.6, 23.5); c.lineTo(27.2, 24.6); c.lineTo(23, 25.5); c.lineTo(19, 23); c.closePath(); c.fill();
  R(25.2, 22.2, 2, .8, '#9a5848');                                                                           // 口（にやり）
  E(18.5, 18.5, 2, 2.6, sk2); E(18.3, 18.5, 1.1, 1.6, sk3);                                                  // 耳
  L([[22.5, 11.5], [26.5, 12.5]], 1, '#1a1a20');                                                             // まゆ
  // 前髪：ななめに流して、とがった毛先が目のあたりにかかる
  spikes([[13, 8], [19, 3], [26, 7], [29, 11], [26, 10.5], [27.5, 14.5], [24, 11.5], [23.5, 15.5], [21, 11.5], [18.5, 16], [18, 11]], hair);
  L([[17, 5], [24, 7]], 1, hl); L([[24, 9], [27, 12.5]], .8, '#6a2a8a');
  // サングラス
  if (v === 'B') { E(25.6, 15.3, 2.4, 2, '#0a0a10'); R(25.2, 14.4, 1, .8, '#8aa0d0'); L([[19.5, 15], [23.3, 15]], .8, '#0a0a10'); }
  else { P([[20, 13.6], [28.6, 13.6], [28.2, 16.4], [23.5, 17], [20, 15.4]], '#08080c'); R(25.5, 14.2, 2, .8, '#7f93c8'); }
  // 手前の腕（体の横で地面につく）
  if (v !== 'C') { L([[30, 31], [31, 41], [40, 44]], 4.5, top); L([[30, 32], [31, 40]], 1, top2); E(42, 44.3, 2.4, 1.6, skin); }
  // 腕を（C は両手を広げて）
  if (v === 'C') { L([[34, 30], [44, 22], [50, 14]], 4.5, skin); E(51, 13, 2.2, 2, skin); }
}
let absImg = null;
const ABS_SC = 2.8;                                           // ドット 1 つ＝2.8 ピクセル
function drawAbs(x, r) {
  if (!absImg) { absImg = document.createElement('canvas'); absImg.width = 100; absImg.height = 48; absMan(absImg.getContext('2d'), 'A'); }
  const k = (performance.now() - dropT) / 1000, sc = ABS_SC, gy = GROUND;
  const sq = k < .15 ? k / .15 : Math.max(0, 1 - (k - .15) / .25);   // 受け止めた瞬間、おなかがへこむ
  const left = Math.max(0, Math.min(W - 100 * sc, x - 49 * sc)), bx = left + 49 * sc;
  cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(left + 54 * sc, gy, 44 * sc, 6, 0, 0, Math.PI * 2); cx.fill();
  cx.save(); cx.imageSmoothingEnabled = false; cx.translate(left, gy); cx.scale(1, 1 - sq * .05); cx.drawImage(absImg, 0, -46 * sc, 100 * sc, 48 * sc); cx.restore();
  cx.save(); cx.translate(bx, gy - 13 * sc - r * .95 + sq * 6); DRAW.medicine(r); cx.restore();   // おなかの上のボール
  if (k < 2.5) { const a = Math.min(1, k * 6); cx.globalAlpha = a; cx.font = 'bold 30px DotGothic16'; cx.textAlign = 'center'; cx.lineWidth = 6; cx.strokeStyle = '#0b1a2e';
    const tx = Math.max(70, Math.min(W - 70, left + 22 * sc)), ty = gy - 54 * sc - k * 8;
    cx.strokeText(T('hah'), tx, ty); cx.fillStyle = '#fff'; cx.fillText(T('hah'), tx, ty); cx.globalAlpha = 1; }
}
function drawBall(x, y, rot) {
  const b = S.ball, r = S.r;
  if (S.over && S.why === 'boom') { drawBoom(x, y); return; }
  if (b.id === 'medicine' && S.over && S.why === 'drop') { drawAbs(x, r); return; }
  // かげ
  const h = Math.max(0, GROUND - y - r);
  const k = Math.max(.25, 1 - h / 500);
  cx.fillStyle = 'rgba(0,0,0,' + (.35 * k) + ')';
  cx.beginPath(); cx.ellipse(x, GROUND + 4, r * k, 6 * k, 0, 0, Math.PI * 2); cx.fill();
  // たまご・スイカ・雪玉を落としたら割れる
  if (b.id === 'melon' && S.over && S.why === 'drop') { drawMelonBroken(x, r); return; }
  if (b.id === 'egg' && S.over && S.why === 'drop') { drawEggBroken(x, r); return; }
  if (SPLAT[b.id] && S.over && S.why === 'drop') {
    const [c0, c1] = SPLAT[b.id];
    cx.fillStyle = c0; cx.beginPath(); cx.ellipse(x, GROUND - 2, r * 1.6 + 10, 9, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = c1; cx.beginPath(); cx.ellipse(x + 3, GROUND - 4, r * .7, 6, 0, 0, Math.PI * 2); cx.fill();
    if (b.id === 'melon') { cx.fillStyle = '#111'; for (let i = 0; i < 5; i++) cx.fillRect(x - r * .5 + i * r * .25, GROUND - 6 + (i % 2) * 3, 2, 3); }
    cx.fillStyle = c0; cx.fillRect(x - r * 1.3, GROUND - 12, 8, 6); cx.fillRect(x + r * 1.1, GROUND - 10, 7, 5);
    return;
  }
  cx.save(); cx.translate(x, y); cx.rotate(UPRIGHT[b.id] ? Math.sin(rot) * .25 : rot); DRAW[b.id](r); cx.restore();
}
// スイカが割れる：2 つに割れて左右へころがる（切り口は赤い実と種）
function drawMelonBroken(x, r) {
  const k = Math.min(1, (performance.now() - dropT) / 380), e = 1 - (1 - k) ** 3;
  cx.fillStyle = 'rgba(200,30,40,.5)'; cx.beginPath(); cx.ellipse(x, GROUND + 2, r * .6 + e * r * .9, 5, 0, 0, Math.PI * 2); cx.fill();   // しる
  for (const sd of [-1, 1]) {
    const wob = Math.sin(k * 14) * (1 - k) * .3;
    cx.save(); cx.translate(x + sd * (4 + e * r * .95), GROUND - r * .75); cx.rotate(sd * (e * .55 + wob));
    cx.fillStyle = '#2f8a22'; cx.beginPath(); cx.arc(0, -r * .1, r * .95, 0, Math.PI); cx.fill();          // 皮（下半分）
    cx.save(); cx.beginPath(); cx.arc(0, -r * .1, r * .95, 0, Math.PI); cx.clip(); cx.strokeStyle = '#13401a'; cx.lineWidth = r * .14;
    for (let i = -2; i <= 2; i++) { cx.beginPath(); cx.moveTo(i * r * .4, -r * .1); cx.lineTo(i * r * .4 + 4, r); cx.stroke(); }
    cx.restore();
    cx.fillStyle = '#f4f8e8'; cx.beginPath(); cx.ellipse(0, -r * .1, r * .95, r * .32, 0, 0, Math.PI * 2); cx.fill();  // 白いところ
    cx.fillStyle = '#e8303a'; cx.beginPath(); cx.ellipse(0, -r * .1, r * .82, r * .25, 0, 0, Math.PI * 2); cx.fill(); // 赤い実
    cx.fillStyle = '#1a1a1a'; for (let i = 0; i < 6; i++) cx.fillRect(-r * .55 + i * r * .22, -r * .16 + (i % 2) * r * .1, 2.5, 3.5);
    cx.restore();
  }
  // 飛んだかけら
  cx.fillStyle = '#e8303a';
  for (const [dx, dy] of [[-1.9, -.2], [1.7, -.35], [2.4, 0], [-2.5, 0]]) { cx.beginPath(); cx.moveTo(x + dx * r * e, GROUND - 2); cx.lineTo(x + dx * r * e + 7, GROUND - 2); cx.lineTo(x + dx * r * e + 3, GROUND - 8 + dy * 10); cx.fill(); }
}
// たまごが割れる：カラがギザギザに 2 つに割れ、白身が広がって黄身がぷるん
// 生たまごを落としたとき：20% でひよこがかえる・20% でふたごの黄身（2026-12-18・本人）
let eggV = 'yolk';
function eggRoll() { if (S.ball.id === 'medicine' && S.why === 'drop') setTimeout(() => SND.hah(), 60); if (S.ball.id !== 'egg' || S.why !== 'drop') return; const u = Math.random(); eggV = u < .2 ? 'chick' : u < .4 ? 'twin' : 'yolk'; if (eggV === 'chick') setTimeout(() => SND.piyo(), 350); }
function drawChick(x, y, k) {
  const hop = Math.abs(Math.sin(k * 9)) * 6 * Math.min(1, k * 2);
  cx.save(); cx.translate(x, y - hop);
  cx.fillStyle = '#ffd82a'; cx.beginPath(); cx.ellipse(0, 0, 11, 9, 0, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.arc(5, -9, 7, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#f0b800'; cx.beginPath(); cx.ellipse(-3, 1, 6, 4, -.4, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#111'; cx.fillRect(7, -11, 2, 2.5);
  cx.fillStyle = '#ff8a1e'; cx.beginPath(); cx.moveTo(11, -9); cx.lineTo(16, -7.5); cx.lineTo(11, -6); cx.fill();
  cx.fillRect(-4, 8, 2, 4); cx.fillRect(2, 8, 2, 4);
  cx.restore();
  if (k > .5) { cx.font = '14px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText(T('piyo'), x + 6, y - 30 - hop); }
}
function drawEggBroken(x, r) {
  const k = Math.min(1, (performance.now() - dropT) / 450), e = 1 - (1 - k) ** 3;
  const jag = (w) => { for (let i = 0; i <= 6; i++) cx.lineTo(-w + i * w / 3, i % 2 ? -4 : 3); };
  if (eggV !== 'chick') {
  // 白身と黄身
  cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath(); cx.ellipse(x, GROUND - 1, r * (.8 + e * 1.6), 4 + e * 3, 0, 0, Math.PI * 2); cx.fill();
  cx.beginPath(); cx.ellipse(x + r * .9 * e, GROUND, r * .6 * e, 3 * e, 0, 0, Math.PI * 2); cx.fill();
  const bob = 1 + Math.sin(k * 18) * (1 - k) * .25;
  for (const dx of eggV === 'twin' ? [-r * .55, r * .55] : [0]) {   // ふたごなら黄身が 2 つ
    const sc = eggV === 'twin' ? .85 : 1;
    cx.fillStyle = '#ffa418'; cx.beginPath(); cx.ellipse(x - r * .1 * e + dx * e, GROUND - 5, r * .55 * bob * sc, r * .4 / bob * sc, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); cx.ellipse(x - r * .3 + dx * e, GROUND - 8, 3, 2, -.4, 0, Math.PI * 2); cx.fill();
  }
  if (eggV === 'twin' && k >= 1) { cx.font = '13px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText(T('twinYolk'), x, GROUND - 30); }
  }
  // 下のカラ（左にたおれる）
  cx.save(); cx.translate(x - r * (.2 + e * 1.3), GROUND - r * .35); cx.rotate(-e * 1.1);
  cx.fillStyle = '#fbf3e2'; cx.strokeStyle = '#8a7a5a'; cx.lineWidth = 1.5;
  cx.beginPath(); cx.moveTo(-r * .85, 0); jag(r * .85); cx.ellipse(0, 0, r * .85, r * .75, 0, 0, Math.PI); cx.closePath(); cx.fill(); cx.stroke();
  cx.restore();
  // 上のカラ（はねて右へ）
  cx.save(); cx.translate(x + r * (.3 + e * 1.6), GROUND - r * .4 - Math.sin(k * Math.PI) * r * 1.2); cx.rotate(e * 2.6);
  cx.fillStyle = '#fbf3e2'; cx.strokeStyle = '#8a7a5a'; cx.lineWidth = 1.5;
  cx.beginPath(); cx.moveTo(-r * .75, 0); jag(r * .75); cx.ellipse(0, 0, r * .75, r * .9, 0, 0, Math.PI, true); cx.closePath(); cx.fill(); cx.stroke();
  cx.restore();
  // 小さなカラのかけら
  cx.fillStyle = '#fbf3e2';
  for (const [dx, h] of [[-2.6, 1], [2.9, .7], [-1.5, .5], [1.6, .8]]) cx.fillRect(x + dx * r * e, GROUND - 4 - Math.sin(k * Math.PI) * 14 * h, 4, 3);
  if (eggV === 'chick') { const k2 = (performance.now() - dropT) / 1000; drawChick(x, GROUND - 12, k2); }
}
// 太陽：けるたびにふくらむ（ぐぐっと大きくなる・10 回で画面より大きい）。画面はじんわり暖かい色になるだけで、点滅しない
let sunShow = 1;
function sunScale() {
  if (!S || !S.ball.sun || mode === 'title') return 1;
  const want = KR.sunG(S);   // ラスボスのときは宇宙人をたおすほど大きく（logic.js の sunG）
  sunShow += (want - sunShow) * .08; if (Math.abs(want - sunShow) < .002) sunShow = want;
  return sunShow;
}
function drawSun() {
  const a = Math.min(.28, (sunShow - 1) * .04);
  if (a > 0) { cx.fillStyle = 'rgba(255,170,60,' + a + ')'; cx.fillRect(0, 0, W, H); }
}
// ---- ラスボス：宇宙人（2026-12-19・本人）----
function drawAlien(x, y, t, k, big) {
  const z = big ? 2 : 1;
  cx.save(); cx.translate(x, y + Math.sin(t * 4 + k) * 2); cx.scale(z, z);
  cx.fillStyle = 'rgba(160,230,255,.45)'; cx.beginPath(); cx.arc(0, -1, 9, Math.PI, 0); cx.fill();   // ドーム
  cx.fillStyle = big ? '#b06ae0' : '#6fe06a'; cx.beginPath(); cx.ellipse(0, -3, 6, 5.5, 0, 0, Math.PI * 2); cx.fill();   // 頭
  cx.fillStyle = '#111'; cx.beginPath(); cx.ellipse(-2.4, -3.5, 1.8, 2.6, -.3, 0, Math.PI * 2); cx.ellipse(2.4, -3.5, 1.8, 2.6, .3, 0, Math.PI * 2); cx.fill();   // 目
  if (big) { cx.strokeStyle = '#111'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(-4.5, -7); cx.lineTo(-1, -5.5); cx.moveTo(4.5, -7); cx.lineTo(1, -5.5); cx.stroke(); }   // 親玉はおこった眉
  cx.fillStyle = '#7a8496'; cx.beginPath(); cx.ellipse(0, 4, 17, 5.5, 0, 0, Math.PI * 2); cx.fill();   // 円盤
  cx.fillStyle = '#c8d0dc'; cx.beginPath(); cx.ellipse(0, 2.5, 15, 3.2, 0, 0, Math.PI * 2); cx.fill();
  for (let i = -2; i <= 2; i++) { cx.fillStyle = (Math.floor(t * 3) + i) % 2 ? '#ffe14d' : '#ff6a6a'; cx.fillRect(i * 6 - 1, 4, 2, 2); }   // ライト（ゆっくり入れかわる）
  cx.restore();
}
function drawAliens(t) {
  const B = S.boss;
  if (B.ms) {
    const m = B.ms; cx.globalAlpha = m.inv > 0 ? .55 : 1; drawAlien(m.x, m.y, t, 0, 1); cx.globalAlpha = 1;
    for (let i = 0; i < KR.MS_HP; i++) { cx.fillStyle = i < m.hp ? '#ff5a5a' : 'rgba(255,255,255,.25)'; cx.fillRect(W / 2 - KR.MS_HP * 13 + i * 26 + 2, 30, 22, 8); }   // 親玉の HP
  } else for (let i = 0; i < B.al.length; i++) { const a = B.al[i]; if (!a.dead) drawAlien(a.x, a.y, t, i); }
  if (mode === 'play' && !B.done) {
    const left = B.ms ? B.ms.hp : B.left + (KR.WAVES - B.wave) * B.al.length;
    cx.font = '14px DotGothic16'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#0b1a2e'; cx.fillStyle = '#7dff9b';
    const s = B.ms ? '🛸 HP ' + left : T('alienLeft', left); cx.strokeText(s, W / 2, 304); cx.fillText(s, W / 2, 304);
  }
}
// ---- エンディング：宇宙人をたおしたあと、スタッフロールのように流れる（タップでとばせる）----
let ending = null, endWait = 0;
function lapBanner() { if (!S.lapUp) return; banner = { t: 0, s: T('lap', S.lapUp), sm: 1 }; pops.push({ x: W / 2, y: 120, t: 0, s: T('backSoccer'), big: 1 }); S.lapUp = 0; SND.cheer(); flash = 1; }
function bossCont(k) {
  pops.push({ x: W / 2, y: 200, t: 0, s: 'CLEAR!', big: 1 });
  if (k > 1) { lapBanner(); return; }   // 2 回目からは、エンディングなしでそのまま次の周へ
  endWait = 1;                          // はじめてのクリア：止めて、爆発を見せてからエンディング → 次の周へ
  setTimeout(() => { if (mode !== 'play') { endWait = 0; return; } ending = { t0: performance.now(), fin: () => { endWait = 0; KR.retry(S); getReady(); lapBanner(); } }; SND.fanfare(); }, 1600);
}
const END_S = 15;
function endFinish() { const e = ending; ending = null; if (e) e.fin(); }
function drawEnding(now) {
  const e = (now - ending.t0) / 1000;
  if (e > END_S + 3) { endFinish(); return; }
  const a = Math.min(1, e / 1.2);
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1030'); g.addColorStop(.7, '#3a2a6a'); g.addColorStop(1, '#ff9a4a');
  cx.globalAlpha = a; cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  for (let i = 0; i < 50; i++) { cx.fillStyle = 'rgba(255,255,255,' + (.35 + (i % 3) * .2) + ')'; cx.fillRect((i * 97) % W, (i * 53) % (H * .6), 2, 2); }   // 星（点滅しない）
  // 朝日のように太陽がのぼる（にっこり）
  const sy = H + 40 - Math.min(1, e / 4) * 190; cx.save(); cx.translate(W / 2, sy); DRAW.sun(70, 1); cx.restore();
  // 宇宙人が逃げていく
  if (e < 5) { const k = e / 5; cx.globalAlpha = a * (1 - k); drawAlien(W * .2 + k * 300, 200 - k * 260, now / 1000, 0, 1); cx.globalAlpha = a; }
  const L = [['CLEAR!', 40, '#ffe14d'], ['', 20], [T('endSaved'), 18, '#fff'], [T('endPeace'), 15, '#fff'], ['', 40],
    [T('gameName'), 22, '#ffe14d'], ...(KL.lang === 'ja' || T('gameName') === 'リフティングの達人' ? [['～KEEPY-UPPY MASTER～', 14, '#ffe14d']] : []), ['', 30],
    [T('endKicks', S.n), 16, '#fff'], [T('endScore', S.score), 16, '#fff'], [T('endBalls', runBalls.length), 16, '#fff'], ['', 40],
    [T('endMade'), 13, '#c8d0dc'], ['ROBIT', 24, '#fff'], ['', 60], [T('endThanks'), 20, '#7dff9b']];
  // 文字は太陽の上の空だけに流す（太陽に重ならないように・2026-12-19・本人）。BOT より下は出さず、BOT の近くでふわっと出る
  const BOT = sy - 120, total = L.reduce((p, l) => p + l[1] + 14, 0), y0 = BOT + (BOT * 0.42 - total - BOT) * Math.min(e / END_S, 1);
  cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#0b1a2e'; let y = y0;
  for (const [txt, sz, col] of L) { y += sz + 14; if (!txt || y < -20 || y > BOT) continue; cx.globalAlpha = a * Math.min(1, (BOT - y) / 40); cx.font = sz + 'px DotGothic16'; cx.fillStyle = col; cx.strokeText(txt, W / 2, y); cx.fillText(txt, W / 2, y); }
  cx.globalAlpha = a;
  if (e > 1.2) { cx.font = '11px DotGothic16'; cx.textAlign = 'right'; cx.fillStyle = 'rgba(255,255,255,.7)'; cx.fillText(T('endTap'), W - 10, H - 12); }
  cx.globalAlpha = 1;
}
function drawBoom(x, y) {
  const k = Math.min(1, (performance.now() - boomT) / 700);
  if (k >= 1) return;
  cx.globalAlpha = 1 - k;
  cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.arc(x, y, 40 + k * 120, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#ff6a2a'; cx.beginPath(); cx.arc(x, y, 25 + k * 80, 0, Math.PI * 2); cx.fill();
  cx.globalAlpha = 1;
}
// たこの墨
const inks = []; let inkSeen = 0;
function drawInk(dt) {
  while (S.inked > inkSeen) {
    inkSeen++; SND.ink();
    for (let i = 0; i < 3; i++) inks.push({ x: 40 + Math.random() * (W - 80), y: 200 + Math.random() * 300, r: 45 + Math.random() * 35, t: 0, d: Array.from({ length: 7 }, () => [Math.random() * 6.28, .9 + Math.random() * .7, 6 + Math.random() * 10]) });
  }
  for (let i = inks.length - 1; i >= 0; i--) {
    const k = inks[i]; k.t += dt; if (k.t > 2) { inks.splice(i, 1); continue; }
    const g = k.t < .1 ? k.t / .1 : 1;
    cx.globalAlpha = k.t > 1.2 ? (2 - k.t) / .8 * .92 : .92; cx.fillStyle = '#0d0a14';   // 一度 .8 にしたが、うすすぎたので戻した（2026-12-18・本人）
    cx.beginPath(); cx.arc(k.x, k.y, k.r * g, 0, Math.PI * 2); cx.fill();
    for (const [a, dd, rr] of k.d) { cx.beginPath(); cx.arc(k.x + Math.cos(a) * k.r * dd * g, k.y + Math.sin(a) * k.r * dd * g, rr, 0, Math.PI * 2); cx.fill(); }
  }
  cx.globalAlpha = 1;
}
// ボールのひとこと（ニャッ・ころんだ！）
// ニワトリのたまごが地面で割れた
function drawSplats() {
  while (S.splat.length) { const e = S.splat.shift(); SND.splat(); for (let i = 0; i < 10; i++) fx.push({ x: e.x, y: GROUND - 6, vx: (Math.random() - .5) * 200, vy: -Math.random() * 200, t: 0, c: i % 2 ? '#ffb020' : '#fff' }); }
}
// スマホの通知（上から出る）
function drawNotif(dt) {
  if (!notif) return;
  notif.t += dt; if (notif.t > 1.6) { notif = null; return; }
  const y = notif.t < .2 ? -40 + notif.t / .2 * 70 : notif.t > 1.3 ? 30 - (notif.t - 1.3) / .3 * 70 : 30;
  cx.fillStyle = 'rgba(245,245,250,.95)'; cx.beginPath(); cx.roundRect(30, y - 18, W - 60, 40, 10); cx.fill();
  cx.fillStyle = '#3a8aff'; cx.beginPath(); cx.roundRect(40, y - 9, 22, 22, 5); cx.fill();
  cx.fillStyle = '#222'; cx.font = '14px DotGothic16'; cx.textAlign = 'left'; cx.fillText(notif.s, 70, y + 7);
}
// トイレットペーパーの紙（ボールのうしろにのびる）
const tpTrail = [];
function drawTp() {
  if (S.ball.id !== 'tp') { tpTrail.length = 0; return; }
  if (mode === 'play') { tpTrail.push([S.x, S.y]); const max = 6 + (S.n - S.bn) * 22; while (tpTrail.length > max) tpTrail.shift(); }
  if (tpTrail.length < 2) return;
  // 紙の帯：やわらかく波うち、ミシン目で 1 枚ずつ区切る
  const pts = tpTrail.map(([x, y], i) => [x, y + Math.sin(i * .45 + performance.now() / 300) * 4]);
  cx.lineJoin = 'round'; cx.lineCap = 'butt';
  cx.strokeStyle = 'rgba(120,110,90,.25)'; cx.lineWidth = 12; cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x + 1, y + 2) : cx.moveTo(x + 1, y + 2)); cx.stroke();
  cx.strokeStyle = '#f6f4ec'; cx.lineWidth = 11; cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
  cx.fillStyle = 'rgba(170,165,150,.5)';
  for (let i = 2; i < pts.length; i += 2) cx.fillRect(pts[i][0] - .75, pts[i][1] - .75, 1.5, 1.5);   // エンボス
  cx.strokeStyle = '#bdb8a8'; cx.lineWidth = 1; cx.setLineDash([2, 2]);
  for (let i = 8; i < pts.length; i += 8) {                                    // ミシン目
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; let dx = x1 - x0, dy = y1 - y0; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    cx.beginPath(); cx.moveTo(x1 - dy * 5.5, y1 + dx * 5.5); cx.lineTo(x1 + dy * 5.5, y1 - dx * 5.5); cx.stroke();
  }
  cx.setLineDash([]);
}
function drawSay() {
  if (!S.say) return;
  if (S.say === 'ねこジャンプ') { SND.fuwa(); }
  else if (S.say === 'ニャッ') { SND.bounce(.5); S.catT = .3; }
  else if (S.say === 'ふわっ' || S.say === 'コケッ') { S.catT = .3; pops.push({ x: Math.max(50, Math.min(W - 50, S.x)), y: S.y - 30, t: .4, s: T(S.say === 'コケッ' ? 'cluck' : 'fuwa') }); }
  else if (/^dr\d+$/.test(S.say)) {                             // だるま：けるたびに 1 文字ずつ。10 文字目の「だ」で止まる
    const i = +S.say.slice(2), ch = 'だるまさんがころんだ'[i - 1];
    if (i >= 10) { SND.stop(); pops.push({ x: W / 2, y: 150, t: 0, s: T('daruma'), big: 1 }); }
    else SND.tick();
    pops.push({ x: Math.max(50, Math.min(W - 50, S.x)), y: Math.max(60, S.y - 46), t: 0, s: ch, big: 1 });
  }
  else if (S.say === 'ボヨン') SND.bounce(.6);
  else if (S.say === 'スカッ') { rkHitT = performance.now(); SND.miss(true); pops.push({ x: Math.max(50, Math.min(W - 50, S.rkx)), y: KR.RACKET_Y + 40, t: 0, s: T('rkMiss'), big: 1 }); }   // ピンポン：ラケットが空ぶり
  else if (S.say === 'ころんだ！') { SND.stop(); pops.push({ x: W / 2, y: 150, t: 0, s: T('daruma'), big: 1 }); }
  S.say = '';
}
function drawBoot() {
  if (!boot) return;
  const k = boot.t / .22; if (k > 1) { boot = null; return; }
  cx.save(); cx.globalAlpha = 1 - k * k;
  cx.translate(boot.x, boot.y + 10 - Math.sin(k * Math.PI) * 18); cx.rotate(-.5 + k * .6 + boot.off * .3); if (boot.big) cx.scale(1.9, 1.9);   // デカ足
  cx.fillStyle = '#f2f2f2'; cx.fillRect(-8, -46, 16, 34);             // くつした
  cx.fillStyle = '#d8452b'; cx.fillRect(-8, -40, 16, 5);
  cx.fillStyle = '#111'; cx.beginPath(); cx.roundRect(-10, -14, 34, 16, 6); cx.fill(); // スパイク
  cx.fillStyle = '#ffe14d'; cx.fillRect(2, -10, 14, 3);
  cx.fillStyle = '#666'; for (let i = 0; i < 4; i++) cx.fillRect(-6 + i * 8, 2, 3, 3);
  cx.restore();
}
function drawHud(t) {
  if (mode === 'title' || !$('over').hidden) return;
  cx.textAlign = 'center'; cx.fillStyle = '#ffe14d';
  cx.font = '64px DotGothic16'; cx.lineWidth = 6; cx.strokeStyle = '#0b1a2e';
  cx.strokeText(S.n, W / 2, 262); cx.fillText(S.n, W / 2, 262);
  cx.font = '13px DotGothic16'; cx.fillStyle = '#fff'; cx.fillText(S.prac && !S.boss ? T('pracCnt', S.n) : KR.lapOf(KR.pn(S)) ? T('hudLap', KR.lapOf(KR.pn(S)) + 1) : T('unit'), W / 2, 282);
  cx.textAlign = 'right'; cx.font = '18px DotGothic16'; cx.fillStyle = '#ffe14d'; cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 4;
  cx.strokeText(T('score', S.score), W - 10, 210); cx.fillText(T('score', S.score), W - 10, 210);
  cx.font = '12px DotGothic16'; cx.fillStyle = '#fff'; cx.fillText(T('hiScore', Math.max(best, S.score)), W - 10, 228);
  { cx.textAlign = 'left'; cx.font = '18px sans-serif'; for (let i = 0; i < S.maxLives; i++) { cx.globalAlpha = i < S.lives ? 1 : .25; cx.fillText(i < S.lives ? '❤️' : '🖤', 10 + i * 24, 236); } cx.globalAlpha = 1; }
  drawGauge(t);
  // 画面の上に出たボールの印
  if (S.y < -S.r) { cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.moveTo(S.x, 4); cx.lineTo(S.x - 9, 18); cx.lineTo(S.x + 9, 18); cx.fill(); }
}
// 風の旗（2026-12-16・本人：文字の「風 →→」から旗に・KERITAI CUP の看板の上）：旗がなびく向きが風の向き、強いほどぴんと張って速くはためく。風がないとたれ下がる
let flagF = 0, flagS = 1;
function drawFlag(t, px, bot, top) {
  const w = S.wind || 0, f = Math.min(1, Math.abs(w) / 200);
  if (w) flagS = w > 0 ? 1 : -1;
  flagF += (f - flagF) * .08;                     // 向き・強さが変わるときは、なめらかに
  const L = 26 + flagF * 8, H = 18, dr = (1 - flagF) * 1.3, n = 10;
  cx.save(); cx.lineCap = 'round';
  cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(px, bot); cx.lineTo(px, top); cx.stroke();
  cx.strokeStyle = '#d9dde3'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(px, bot); cx.lineTo(px, top); cx.stroke();   // 金属のさお
  cx.fillStyle = '#0b1a2e'; cx.fillRect(px - 5, bot - 4, 10, 5); cx.fillStyle = '#9aa3ae'; cx.fillRect(px - 4, bot - 3, 8, 3);   // 看板にとめる台
  cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.arc(px, top - 1, 3, 0, 7); cx.fill();
  const dx = flagS * Math.cos(dr), dy = Math.sin(dr);   // 旗ののびる向き（さおに付いた辺はいつもたて）
  const amp = 1.2 + flagF * 2.2, sp = 4 + flagF * 10, pt = (i, e) => { const k = i / n, wv = Math.sin(t * sp - k * 5) * amp * k;
    return [px + dx * L * k, top + 2 + dy * L * k + e * H + wv]; };
  for (const [col, e0, e1] of [['#ffd21f', 0, 1]]) {   // 黄色 1 色の応援の旗（2 色だと国旗に見えたので・2026-12-16・本人）
    cx.fillStyle = col; cx.beginPath();
    for (let i = 0; i <= n; i++) { const [x, y] = pt(i, e0); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const [x, y] = pt(i, e1); cx.lineTo(x, y); }
    cx.closePath(); cx.fill();
  }
  cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 1.5; cx.beginPath();
  for (let i = 0; i <= n; i++) { const [x, y] = pt(i, 0); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const [x, y] = pt(i, 1); cx.lineTo(x, y); }
  cx.closePath(); cx.stroke();
  if (flagF > .55) {                              // 強い風：旗のうしろに風のすじ
    cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 1.5;
    for (let j = 0; j < 3; j++) { const ph = (t * 1.6 + j / 3) % 1, x0 = px + flagS * (L + 4 + ph * 12), y0 = top + 4 + j * 7;
      cx.globalAlpha = .7 * (1 - ph); cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x0 + flagS * 8, y0); cx.stroke(); }
    cx.globalAlpha = 1;
  }
  cx.restore();
}
// 必殺技（2026-12-16・本人）：ゲージ・くじ・効いている間の印
const PW_IC = { big: '👟', mag: '🧲', slow: '🐢', x2: '✨', life: '❤️', all: '🌈' };
function drawGauge(t) {
  const x0 = 10, y0 = 246, p = S.pw;
  cx.textAlign = 'left'; cx.font = '14px sans-serif'; cx.fillText('⚡', x0, y0 + 12);
  if (p && p.sp <= 0 && p.t > 0) {               // 効いている：絵と、のこりのバー
    cx.font = '16px sans-serif'; cx.fillText(PW_IC[p.id], x0 + 20, y0 + 13);
    cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(x0 + 42, y0 + 3, 70, 9);
    cx.fillStyle = p.t < 2 && Math.floor(t * 8) % 2 ? '#fff' : '#ffe14d'; cx.fillRect(x0 + 42, y0 + 3, 70 * p.t / KR.PW_T, 9);
    return;
  }
  const g = p ? KR.GAUGE_MAX : (S.gauge || 0);
  for (let i = 0; i < KR.GAUGE_MAX; i++) { cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(x0 + 20 + i * 18, y0 + 2, 15, 11); if (i < g) { cx.fillStyle = p ? (Math.floor(t * 10) % 2 ? '#fff' : '#ff8a2a') : '#ffe14d'; cx.fillRect(x0 + 21 + i * 18, y0 + 3, 13, 9); } }
}
// くじ：まんなかでくるくる回って止まる
function drawSlot(t) {
  const p = S.pw; if (!p || p.sp <= 0 || mode !== 'play') return;
  const ids = Object.keys(PW_IC), k = 1 - p.sp / KR.PW_SPIN;
  const step = Math.floor(Math.pow(k, .55) * 26), id = p.sp < .18 ? p.id : ids[step % ids.length];
  if (step !== slotStep) { slotStep = step; if (p.sp >= .18) SND.tick(); }
  cx.save(); cx.translate(W / 2, 330);
  cx.fillStyle = 'rgba(11,26,46,.85)'; cx.strokeStyle = '#ffe14d'; cx.lineWidth = 3; cx.beginPath(); cx.roundRect(-46, -40, 92, 80, 12); cx.fill(); cx.stroke();
  cx.textAlign = 'center'; cx.font = '44px sans-serif'; cx.fillText(PW_IC[id], 0, 16);
  cx.restore();
}
let slotStep = -1;
// 効いている間の見た目（ボールのまわり）
function drawPwFx(t) {
  if (!S.pw || mode !== 'play' || S.over) return;
  const r = S.r;
  if (KR.pwOn(S, 'big')) {                          // デカ足：当たりの広さを金の点線で見せる
    const reach = Math.max(34, r * 1.25 + 6) * KR.BIG_REACH;
    cx.save(); cx.setLineDash([6, 6]); cx.lineDashOffset = -t * 30; cx.strokeStyle = 'rgba(255,225,77,.7)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(S.x, S.y, reach, 0, Math.PI * 2); cx.stroke(); cx.restore();
  }
  if (KR.pwOn(S, 'mag')) {                          // マグネット：赤と青のわっかが回る
    cx.save(); cx.translate(S.x, S.y); cx.rotate(t * 3); cx.lineWidth = 5;
    cx.strokeStyle = '#e8303a'; cx.beginPath(); cx.arc(0, 0, r + 9, 0, Math.PI * .8); cx.stroke();
    cx.strokeStyle = '#2a7ae8'; cx.beginPath(); cx.arc(0, 0, r + 9, Math.PI, Math.PI * 1.8); cx.stroke();
    cx.restore();
    cx.strokeStyle = 'rgba(160,200,255,.35)'; cx.lineWidth = 1;
    for (const it of S.items) { if (it.k === 'ufo' || it.k === 'egg') continue; const dx = it.x - S.x, dy = it.y - S.y; if (dx * dx + dy * dy < 230 * 230) { cx.beginPath(); cx.moveTo(S.x, S.y); cx.lineTo(it.x, it.y); cx.stroke(); } }
  }
  if (KR.pwOn(S, 'x2')) { cx.textAlign = 'center'; cx.font = '16px DotGothic16'; cx.fillStyle = '#ff8a2a'; cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 3; cx.strokeText('×2', S.x + r + 10, S.y - r - 4); cx.fillText('×2', S.x + r + 10, S.y - r - 4); }
  if (S.pw.id === 'all') { cx.save(); cx.globalAlpha = .5 + Math.sin(t * 8) * .2; cx.strokeStyle = 'hsl(' + ((t * 300) % 360) + ',90%,60%)'; cx.lineWidth = 4; cx.beginPath(); cx.arc(S.x, S.y, r + 16, 0, Math.PI * 2); cx.stroke(); cx.restore(); }
  if (KR.pwOn(S, 'slow')) { cx.fillStyle = 'rgba(120,180,255,.12)'; cx.fillRect(0, 0, W, H); }
}
function drawFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i]; p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.t > .5) { fx.splice(i, 1); continue; }
    cx.globalAlpha = 1 - p.t / .5; cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 3, 3);
  }
  cx.globalAlpha = 1;
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt; if (p.t > 1) { pops.splice(i, 1); continue; }
    cx.globalAlpha = 1 - p.t; cx.textAlign = 'center'; cx.font = (p.big ? 20 : 18) + 'px DotGothic16';
    cx.fillStyle = p.big ? '#bfe8ff' : '#ffe14d'; cx.strokeStyle = '#0b1a2e'; cx.lineWidth = 4;
    cx.strokeText(p.s, p.x, p.y - p.t * 40); cx.fillText(p.s, p.x, p.y - p.t * 40);
  }
  cx.globalAlpha = 1;
  if (banner) {
    banner.t += dt; const k = banner.t;
    if (k > 1.6) banner = null; else {
      const sc = k < .2 ? k / .2 * 1.3 : k < .35 ? 1.3 - (k - .2) / .15 * .3 : 1;
      cx.save(); cx.translate(W / 2, 330); cx.scale(sc, sc); cx.rotate(-.06);
      cx.globalAlpha = k > 1.2 ? (1.6 - k) / .4 : 1;
      cx.fillStyle = '#d8452b'; cx.fillRect(-150, -34, 300, 60);
      cx.font = (banner.sm ? 24 : 40) + 'px DotGothic16'; cx.textAlign = 'center'; cx.fillStyle = '#ffe14d'; cx.fillText(banner.s, 0, banner.sm ? 6 : 12);
      cx.restore();
    }
  }
  if (flash > 0) { cx.fillStyle = 'rgba(255,255,255,' + flash * .35 + ')'; cx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 3); }
}

// ---- ボール図鑑：けったことのあるボールが集まる（localStorage の keritai-zukan = { id: けった回数 }） ----
const ZLIST = KR.POOL.concat([KR.GOLD, KR.RARE]);
let zk = {}; try { zk = JSON.parse(localStorage.getItem('keritai-zukan')) || {}; } catch (e) { zk = {}; }
let zNew = 0, runBalls = [], weakT = 0;                                                     // この 1 回で新しく登録した数
function zAdd(id) {
  const first = !zk[id]; zk[id] = (zk[id] || 0) + 1; if (first) zNew++;
  try { localStorage.setItem('keritai-zukan', JSON.stringify(zk)); } catch (e) {}
  return first && S.n > 1;                                        // 最初のサッカーボールは知らせない
}
const zCount = () => ZLIST.filter(b => zk[b.id]).length;
// ずかんの「どこで出る？」：1 周目のはじめの 5 種類と惑星は決まった所、ほかは 1 周目のあいだのどこか（2 周目からは全部ランダム）
const zWhere = (b) => { if (b.rare) return T('whereRare'); if (b.gold) return T('whereGold');
  const o = KR.lapOrder(0), i = o.indexOf(b), mid = i >= KR.FIXED_N && !b.planet;
  return mid ? T('whereMid', KR.FIXED_N * KR.PER + 1, (KR.BALLS.length) * KR.PER) : T('whereFrom', i * KR.PER + 1, i + 1) + (b.sun ? T('whereSun2') : ''); };
// ボールの絵だけを別の canvas に描く（black：まだのボールは黒いかげ）
function ballImg(b, size, black) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const k = c.getContext('2d'), keep = [cx, S];
  cx = k; S = Object.assign(KR.newGame(1), { ball: b, t: 0 });
  const r = Math.min(b.r, 40), sc = size / (r * 2 * (b.id === 'saturn' ? 2.2 : b.id === 'phone' ? 2 : b.id === 'chicken' || b.id === 'ojisan' ? 1.7 : 1.45));
  S.r = r;
  try { k.translate(size / 2, size / 2); k.scale(sc, sc); DRAW[b.id](r); } catch (e) {}
  [cx, S] = keep;
  if (black) { k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#0b1a2e'; k.fillRect(0, 0, size, size); }
  return c;
}
function openZukan() {
  const g = $('zGrid'); g.innerHTML = '';
  $('zCnt').textContent = T('zCnt', zCount(), ZLIST.length);
  $('zInfo').textContent = T('zTap'); $('zPrac').hidden = true;
  ZLIST.forEach((b) => {
    const got = !!zk[b.id], d = document.createElement('button'); d.className = 'zc' + (got ? '' : ' no');
    const im = ballImg(b, 88, !got); im.style.width = im.style.height = '44px'; d.appendChild(im);
    const nm = document.createElement('div'); nm.textContent = got ? BN(b) : '？？？'; d.appendChild(nm);
    d.onclick = () => { const pb = $('zPrac'); pb.hidden = !got; if (got) { pb.textContent = T(b.sun ? 'pracBoss' : 'pracBtn'); pb.onclick = () => { $('zukan').hidden = true; start('prac:' + b.id); }; }
      $('zInfo').innerHTML = got ? '<b>' + BN(b) + '</b>' + T('zKicked', zk[b.id]) + '<br>' + (KL.hint(b.id) || (b.heavy ? T('heavy') : T('normalBall'))) + '<br><small>' + T('zWhere', zWhere(b)) + '</small>' : '？？？<br><small>' + T('zWhere', zWhere(b)) + '</small>'; };
    g.appendChild(d);
  });
  $('zukan').hidden = false;
}
$('zBtn').onclick = openZukan; $('zBtn2').onclick = openZukan; $('zClose').onclick = () => { $('zukan').hidden = true; };

// ---- ランキング（オイコシタイと同じ作り・2026-12-16・本人）----
// 公開サイト（games.robit-devworks.com・前は robit-devworks.github.io）では Firebase（デストロイ碁と同じプロジェクトの keritai の下）。全員分は読まない：
// 上位 100 人・自分のまわり・スコアごとの人数 hist で順位を出す。それ以外（claude.ai・手元）は、この端末の記録 5 つ
// モードは 'normal' だけ（ハードは 2026-12-16 になくした・本人：やることが同じ）。ランダム（テスト用）は記録しない
const RANK_MODES = ['normal'], TOP_N = 100, NEAR_N = 3;
const FB_CONFIG = { apiKey: 'AIzaSyDFyXeLsfvOTFrJhPFBFuSbk5_GcDffR9k', authDomain: 'destroy-go.firebaseapp.com', databaseURL: 'https://destroy-go-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: 'destroy-go' };
const FB_VER = '10.12.2';
// 手元のテストで本番に書かないように、公開サイトだけ（?rank=fb で手元からも試せる・?rank=off で切る）
const fbAllowed = !(window.claude && window.claude.use) && (location.hostname === 'robit-devworks.github.io' || /(^|\.)robit-devworks\.com$/.test(location.hostname) || /[?&]rank=fb\b/.test(location.search)) && !/[?&]rank=off/.test(location.search);
let lastRank = null;                                               // いま終わったゲームのみんなの中の順位（シェア用）
let fbWait = null, fbIdleT = 0, fbOff = false, myId = null, rankSeq = 0, rankMode = 'normal', lastPlace = { mode: '', now: 0 };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function loadScript(src) { return new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(el); }); }
function fbTouch(F) {                                              // 使い終わって 30 秒たったら切る（同時接続の無料枠を使い切らないように）
  if (!F) return F;
  if (fbOff) { try { F.db.goOnline(); } catch (e) {} fbOff = false; }
  clearTimeout(fbIdleT); fbIdleT = setTimeout(() => { try { F.db.goOffline(); fbOff = true; } catch (e) {} }, 30000);
  return F;
}
function firebaseReady() {                                         // ランキングを見る・記録するときに初めて読みこむ（匿名ログイン）
  if (!fbAllowed) return Promise.resolve(null);
  if (!fbWait) fbWait = withTimeout((async () => {
    if (!window.firebase) for (const m of ['app', 'auth', 'database']) await loadScript('https://cdn.jsdelivr.net/npm/firebase@' + FB_VER + '/firebase-' + m + '-compat.js');
    const fb = window.firebase, app = fb.apps.length ? fb.app() : fb.initializeApp(FB_CONFIG), auth = app.auth();
    if (/[?&]emu\b/.test(location.search) && !window.__krEmu) { window.__krEmu = 1; auth.useEmulator('http://127.0.0.1:9099'); app.database().useEmulator('127.0.0.1', 9000); }
    const prev = await new Promise((res) => { const off = auth.onAuthStateChanged((u) => { off(); res(u); }); });
    const user = prev || (await auth.signInAnonymously()).user;
    myId = user.uid;
    return { db: app.database(), uid: user.uid, TS: fb.database.ServerValue.TIMESTAMP };
  })(), 12000).catch((e) => { fbWait = null; throw e; });
  return fbWait.then(fbTouch);
}
// 名前：自分で入れた名前だけを出す。この端末に覚える。開発者の名前は ?dev=robit をつけて一度開くと付く（書けるのは決まりに入れた端末だけ）
const NAME_KEY = 'keritai-name', NONAME = '名なし', DEV_NAME = 'ROBIT（開発者）', DEV_KEY = 'keritai-dev';
const cleanName = (t) => String(t || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 10);
const isDev = () => { try { return localStorage.getItem(DEV_KEY) === '1'; } catch (e) { return false; } };
if (/[?&]dev=robit\b/.test(location.search)) {
  try { localStorage.setItem(DEV_KEY, '1'); localStorage.setItem(NAME_KEY, DEV_NAME); } catch (e) {}
  try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]dev=robit\b/, '').replace(/^&/, '?') + location.hash); } catch (e) {}
}
const allowName = (n) => KR.nameOK(n) || (n === DEV_NAME && isDev());
const okName = (t) => { const n = cleanName(t); return KR.nameOK(n) || n === DEV_NAME ? n : ''; };
const noName = (n) => !n || n === NONAME ? T('noname') : n;   // 記録には日本語の「名なし」で書き、出すときに今の言語へ
const getName = () => { try { const n = cleanName(localStorage.getItem(NAME_KEY)); return allowName(n) ? n : ''; } catch (e) { return ''; } };
function saveName(t) { const n = cleanName(t); if (!allowName(n)) return false; try { localStorage.setItem(NAME_KEY, n); } catch (e) {} return true; }
// この端末の記録（スコアが高い順に 5 つ）
const rkey = () => 'keritai-rank';
const loadRank = (m) => { try { return JSON.parse(localStorage.getItem(rkey(m)) || '[]'); } catch (e) { return []; } };
function addRank(m) {
  const d = new Date(), rec = { s: S.score, c: S.n, day: (d.getMonth() + 1) + '/' + d.getDate(), now: Date.now() };
  const list = loadRank(m); list.push(rec); list.sort((a, b) => b.s - a.s || b.c - a.c); const top = list.slice(0, 5);
  try { localStorage.setItem(rkey(m), JSON.stringify(top)); } catch (e) {}
  lastPlace = { mode: m, now: rec.now }; return top.indexOf(rec) + 1;
}
async function fbSubmit(m, sc, n) {                               // 自己ベストなら書く（名前が変わっていたら名前だけ書きなおす）
  const F = await firebaseReady(); if (!F) throw new Error('no firebase');
  const ref = F.db.ref('keritai/best/' + m + '/' + F.uid), old = (await withTimeout(ref.get(), 8000)).val();
  const name = getName() || NONAME, better = !old || sc > old.s;
  if (!better && old.n === name) return;
  const d = new Date();
  await withTimeout(ref.set(better ? { n: name, s: sc, c: n, k: -sc, d: (d.getMonth() + 1) + '/' + d.getDate(), t: F.TS } : Object.assign({}, old, { n: name, t: F.TS })), 8000);
  if (better && (!old || KR.rankBucket(old.s) !== KR.rankBucket(sc))) {   // スコアごとの人数（順位を出すのに使う）
    const hist = (b, dd) => withTimeout(F.db.ref('keritai/hist/' + m + '/b' + b).transaction((v) => Math.max(0, (v || 0) + dd)), 8000).catch(() => {});
    await hist(KR.rankBucket(sc), 1); if (old) await hist(KR.rankBucket(old.s), -1);
  }
}
async function fbPushName() {
  const F = await firebaseReady(); if (!F) return;
  for (const m of RANK_MODES) {
    const ref = F.db.ref('keritai/best/' + m + '/' + F.uid), old = (await withTimeout(ref.get(), 8000)).val();
    if (old && old.n !== (getName() || NONAME)) await withTimeout(ref.set(Object.assign({}, old, { n: getName() || NONAME, t: F.TS })), 8000);
  }
}
const fbRow = (id, v) => ({ id, s: Math.max(0, Math.round(+v.s || 0)), c: Math.max(0, Math.round(+v.c || 0)), k: +v.k || 0, name: okName(v.n) });
async function fbFetch(m) {                                       // { top: 上位 100, total: 人数, mine: 自分の順位（0＝記録なし）, near: 自分のまわり }
  const F = await firebaseReady(); if (!F) throw new Error('no firebase');
  const base = F.db.ref('keritai/best/' + m), list = (snap) => { const a = []; snap.forEach((c) => { a.push(fbRow(c.key, c.val() || {})); }); return a; };
  const [topS, histS, meS] = await Promise.all([base.orderByChild('k').limitToFirst(TOP_N).get(), F.db.ref('keritai/hist/' + m).get(), base.child(F.uid).get()].map((p) => withTimeout(p, 8000)));
  const top = list(topS).map((x, i) => Object.assign(x, { rank: i + 1 })), hist = histS.val() || {}, me = meS.val();
  const total = Object.values(hist).reduce((a, v) => a + (+v || 0), 0);
  let mine = 0, near = [];
  if (me) {
    const j = top.findIndex((x) => x.id === F.uid);
    if (j >= 0) mine = j + 1;
    else {                                                         // 自分より上のますの人数 + 1（同じますの中の順番は、まわりの人から数える）
      const [a, b] = await Promise.all([base.orderByChild('k').endAt(me.k).limitToLast(NEAR_N + 1).get(), base.orderByChild('k').startAt(me.k).limitToFirst(NEAR_N + 1).get()].map((p) => withTimeout(p, 8000)));
      const seen = new Set(); near = list(a).concat(list(b)).filter((x) => !seen.has(x.id) && seen.add(x.id)).sort((x, y) => x.k - y.k);
      const mb = KR.rankBucket(me.s), above = Object.entries(hist).reduce((s2, [b2, v]) => s2 + (+b2.slice(1) > mb ? +v || 0 : 0), 0);
      const mi = near.findIndex((x) => x.id === F.uid), sameBefore = near.slice(0, mi).filter((x) => KR.rankBucket(x.s) === mb).length;
      mine = Math.max(TOP_N + 1, above + sameBefore + 1);
      near = near.map((x, i) => Object.assign(x, { rank: Math.max(1, mine + i - mi) }));
    }
  }
  return { top, total: Math.max(total, top.length, mine), mine, near };
}
const rankRow = (x) => '<li class="' + (x.id === myId ? 'me' : '') + '"><span>' + T('rankN', x.rank) + '</span><span class="nm">' + esc(noName(x.name)) + (x.id === myId ? T('you') : '') + '</span><b>' + x.s.toLocaleString() + '</b><span class="c">' + T('kicksN', x.c) + '</span></li>';
async function showRank(m) {
  const seq = ++rankSeq; rankMode = m;
  const empty = '<li class="empty">' + T('empty') + '</li>';
  $('rSum').textContent = ''; $('rNear').innerHTML = '';
  if (fbAllowed) {
    $('rNote').textContent = T('noteFb');
    $('rList').innerHTML = '<li class="empty">' + T('loading') + '</li>';
    try {
      const { top, total, mine, near } = await fbFetch(m);
      if (seq !== rankSeq) return;
      $('rSum').innerHTML = mine > 0 ? T('youRank', mine, total.toLocaleString(), Math.max(1, Math.ceil(mine / total * 100))) : total ? T('players', total.toLocaleString()) : '';
      $('rList').innerHTML = top.length ? top.map(rankRow).join('') : empty;
      $('rNear').innerHTML = near.length ? '<div class="nearHead">' + T('near') + '</div><ol>' + near.map(rankRow).join('') + '</ol>' : '';
      const me = $('rList').querySelector('.me'); if (me) $('rList').scrollTop = me.offsetTop - $('rList').clientHeight / 2;
      return;
    } catch (e) { if (seq !== rankSeq) return; $('rNote').textContent = T('fbFail'); }
  } else $('rNote').textContent = T('noteLocal');
  const list = loadRank(m);
  $('rList').innerHTML = list.length ? list.map((x, i) => '<li class="' + (x.now === lastPlace.now && m === lastPlace.mode ? 'me' : '') + '"><span>' + T('rankN', i + 1) + '</span><span class="nm">' + esc(x.day) + '</span><b>' + x.s.toLocaleString() + '</b><span class="c">' + T('kicksN', x.c) + '</span></li>').join('') : empty;
}
function openRank(m) { track('ランキング'); $('pname').value = getName(); $('nameErr').hidden = true; $('rank').hidden = false; showRank(m || rankMode); }
$('rBtn').onclick = () => openRank('normal'); $('rBtn2').onclick = () => openRank('normal');
$('rClose').onclick = () => { $('rank').hidden = true; };
$('nameSave').onclick = () => {
  if (!saveName($('pname').value)) { $('nameErr').hidden = false; return; }
  $('nameErr').hidden = true; $('pname').value = getName(); $('nameSave').textContent = T('saved'); setTimeout(() => { $('nameSave').textContent = T('saveName'); }, 1500);
  if (fbAllowed) fbPushName().then(() => showRank(rankMode)).catch(() => {});
};
$('pname').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('nameSave').click(); } });
// 終わったときに記録して、結果の画面に順位を出す
function recordRank() {
  const m = rndMode ? '' : 'normal';
  $('oR').textContent = ''; lastRank = null;
  if (!m || S.why === 'quit' || S.score <= 0) return;
  const place = addRank(m), sc = S.score, n = S.n;
  if (!fbAllowed) { if (place) $('oR').textContent = T('oRLocal', place); return; }
  $('oR').textContent = T('oRSaving');
  fbSubmit(m, sc, n).then(() => fbFetch(m)).then(({ mine, total }) => {
    if (mode !== 'over') return;
    if (mine > 0) { lastRank = { mine, total }; shareImg = null; }   // シェアの画像と文に順位を入れる
    $('oR').innerHTML = mine > 0 ? T('oRAll', mine, total.toLocaleString()) : '';
  }).catch(() => { if (mode === 'over') $('oR').textContent = T('oRFail'); });
}

// ---- シェア：結果の画像（1080×1350）と文 ----
const SHARE_URL = 'https://games.robit-devworks.com/keepyuppy/?ref=share';   // ゲームの中の共有ボタンは ?ref=share
let shareImg = null;
function makeShare() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const k = c.getContext('2d');
  const HZ = 640, n = S.n, tier = n >= KR.LAP ? 3 : n >= 100 ? 2 : n >= 30 ? 1 : 0;   // 回数で見た目が豪華になる（30・100・1 周）
  const DG = (px) => px + 'px DotGothic16', fit = (t, px, w) => { k.font = DG(px); const m = k.measureText(t).width; if (m > w) k.font = DG(Math.floor(px * w / m)); };
  const out = (t, x, y, fill, st, lw) => { k.lineJoin = 'round'; k.lineWidth = lw; k.strokeStyle = st; k.strokeText(t, x, y); k.fillStyle = fill; k.fillText(t, x, y); };
  // 夜のスタジアム：空・照明・観客・看板・芝生
  const g = k.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, '#050d1c'); g.addColorStop(1, '#1d3d5e'); k.fillStyle = g; k.fillRect(0, 0, 1080, HZ);
  for (const lx of [90, 990]) { const lg = k.createRadialGradient(lx, 60, 10, lx, 60, 520); lg.addColorStop(0, 'rgba(255,250,210,.45)'); lg.addColorStop(1, 'rgba(255,250,210,0)'); k.fillStyle = lg; k.fillRect(0, 0, 1080, HZ); }
  for (let i = 0; i < 520; i++) { k.fillStyle = ['#e84a3a', '#ffe14d', '#3aa0ff', '#fff', '#ff8ac0'][i % 5]; k.globalAlpha = .35; k.fillRect((i * 37.3) % 1080, 470 + ((i * 53) % 130), 8, 12); } k.globalAlpha = 1;
  const gg = k.createLinearGradient(0, HZ, 0, 1350); gg.addColorStop(0, '#34923f'); gg.addColorStop(1, '#1b5e25'); k.fillStyle = gg; k.fillRect(0, HZ, 1080, 710);
  k.fillStyle = 'rgba(255,255,255,.07)'; for (let y = HZ + 40; y < 1350; y += 120) k.fillRect(0, y, 1080, 60);
  k.fillStyle = '#c8302a'; k.fillRect(0, HZ - 34, 1080, 40); k.font = DG(26); k.textAlign = 'left'; k.fillStyle = 'rgba(255,255,255,.85)'; for (let x = 10; x < 1080; x += 260) k.fillText('KEEPY-UPPY CUP', x, HZ - 6);
  // 光の筋（回数が多いほど）
  if (tier) { k.save(); k.beginPath(); k.rect(0, 0, 1080, HZ - 34); k.clip(); k.translate(540, 330); for (let i = 0; i < 18; i++) { k.rotate(Math.PI / 9); k.fillStyle = tier === 3 ? 'hsla(' + i * 20 + ',100%,65%,.16)' : 'rgba(255,225,77,' + (tier === 2 ? .17 : .09) + ')'; k.beginPath(); k.moveTo(0, 0); k.lineTo(900, -70); k.lineTo(900, 70); k.fill(); } k.restore(); }
  k.textAlign = 'center';
  fit(T('gameName'), 100, 1000); out(T('gameName'), 540, 125, '#ffe14d', '#0b1a2e', 14);
  k.font = DG(46); out(T('lifting'), 540, 205, '#fff', '#0b1a2e', 10);
  // 大きな回数
  k.font = DG(250); const nw = k.measureText(String(n)).width; k.font = DG(84); const uw = k.measureText(T('unit')).width; const nx = 540 - (nw + 16 + uw) / 2;
  k.textAlign = 'left'; k.font = DG(250);
  let fill = '#ffe14d'; if (tier >= 2) { const ng = k.createLinearGradient(nx, 250, nx + nw, 450); if (tier === 3) ['#ff5a5a', '#ffd21e', '#5aff7d', '#5ab8ff', '#c77dff'].forEach((cc, i) => ng.addColorStop(i / 4, cc)); else { ng.addColorStop(0, '#fff6b0'); ng.addColorStop(.5, '#ffd21e'); ng.addColorStop(1, '#ff9a1e'); } fill = ng; }
  k.fillStyle = '#d8452b'; k.fillText(n, nx + 12, 452); out(String(n), nx, 440, fill, '#0b1a2e', 14);
  k.font = DG(84); out(T('unit'), nx + nw + 16, 440, '#fff', '#0b1a2e', 10);
  k.textAlign = 'center';
  k.fillStyle = '#ffe14d'; k.beginPath(); k.roundRect(330, 470, 420, 84, 16); k.fill(); k.strokeStyle = '#0b1a2e'; k.lineWidth = 6; k.stroke();
  k.fillStyle = '#0b1a2e'; k.font = DG(54); k.fillText(T('score', S.score.toLocaleString()), 540, 530);
  if (lastRank) { fit(T('rankLine', lastRank.mine, lastRank.total.toLocaleString()), 42, 900); out(T('rankLine', lastRank.mine, lastRank.total.toLocaleString()), 540, 598, '#7dff9b', '#0b1a2e', 8); }
  // 最後のボール（ななめに・かげつき）と、どうなったか
  k.fillStyle = 'rgba(0,0,0,.3)'; k.beginPath(); k.ellipse(540, 912, 120, 20, 0, 0, Math.PI * 2); k.fill();
  k.save(); k.translate(540, 790); k.rotate(-.12); k.drawImage(ballImg(S.ball, 280), -140, -140); k.restore();
  const why = $('oW').firstChild ? $('oW').firstChild.textContent : $('oW').textContent;
  fit(why, 50, 1000); out(why, 540, 990, '#fff', '#0b1a2e', 10);
  // 称号のリボン
  const tt = '🏅 ' + TT(n); fit(tt, 54, 760); const tw = Math.min(800, k.measureText(tt).width + 120);
  k.fillStyle = '#b8862a'; k.beginPath(); k.moveTo(540 - tw / 2 - 40, 1030); k.lineTo(540 - tw / 2, 1030); k.lineTo(540 - tw / 2, 1110); k.lineTo(540 - tw / 2 - 40, 1110); k.lineTo(540 - tw / 2 - 18, 1070); k.fill();
  k.beginPath(); k.moveTo(540 + tw / 2 + 40, 1030); k.lineTo(540 + tw / 2, 1030); k.lineTo(540 + tw / 2, 1110); k.lineTo(540 + tw / 2 + 40, 1110); k.lineTo(540 + tw / 2 + 18, 1070); k.fill();
  const rg = k.createLinearGradient(0, 1022, 0, 1102); rg.addColorStop(0, '#ffe98a'); rg.addColorStop(1, '#e8b12a'); k.fillStyle = rg; k.beginPath(); k.roundRect(540 - tw / 2, 1018, tw, 88, 12); k.fill(); k.strokeStyle = '#7a5418'; k.lineWidth = 5; k.stroke();
  k.fillStyle = '#3a2508'; k.fillText(tt, 540, 1080);
  // 今回けったボールの行列
  const bs = runBalls.slice(-11), sz = 76, gap = Math.min(88, 1000 / Math.max(1, bs.length)), x0 = 540 - gap * (bs.length - 1) / 2;
  k.font = DG(32); out(T('runBalls', runBalls.length), 540, 1146, '#ffe14d', '#0b1a2e', 7);
  bs.forEach((id, i) => { const b = ZLIST.find((q) => q.id === id); if (b) k.drawImage(ballImg(b, sz * 2), x0 + i * gap - sz / 2, 1158 + (i % 2) * 6, sz, sz); });
  k.fillStyle = 'rgba(0,0,0,.45)'; k.fillRect(0, 1248, 1080, 102);
  fit(T('shareFoot'), 42, 1020); k.fillStyle = '#fff'; k.fillText(T('shareFoot'), 540, 1292);
  k.fillStyle = '#ffe14d'; { const ft = 'games.robit-devworks.com/keepyuppy　' + T('tags'); fit(ft, 34, 1020); k.fillText(ft, 540, 1334); }
  return c;
}
const shareText = () => T('shareText', T('gameName'), S.n, S.score, S.bestStreak) + '\n' + (lastRank ? T('rankLine', lastRank.mine, lastRank.total) + '\n' : '') + $('oW').textContent + '\n' + T('titleL', TT(S.n)) + '\n' + (SHARE_URL ? SHARE_URL + '\n' : '') + T('tags');
$('share').onclick = () => { track('シェア：開いた'); shareImg = shareImg || makeShare(); $('shImg').src = shareImg.toDataURL('image/png'); $('shBox').hidden = false; };   // まず画像を見せる
$('shClose').onclick = () => { $('shBox').hidden = true; };
$('shGo').onclick = async () => { track('シェア：送った');
  const c = shareImg || makeShare(); const text = shareText();
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const file = blob && new File([blob], 'keritai.png', { type: 'image/png' });
  try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  let saved = false;
  try { const dl = window.claude && window.claude.use && await window.claude.use('downloads'); if (dl && blob) { await dl.save({ filename: 'keritai.png', data: blob }); saved = true; } } catch (e) {}   // claude.ai の版
  if (!saved) try { const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'keritai.png'; a.click(); } catch (e) {}
  try { window.open('https://x.com/intent/post?text=' + encodeURIComponent(text), '_blank'); } catch (e) {}
};

// キックライン：これより下に来たボールだけけれる
function drawKickLine(t) {
  const y = KR.KICK_Y, ok = mode !== 'play' || S.y >= y;
  cx.fillStyle = ok ? 'rgba(255,225,77,.07)' : 'rgba(255,255,255,.03)'; cx.fillRect(0, y, W, GROUND - y);
  cx.strokeStyle = ok ? 'rgba(255,225,77,.75)' : 'rgba(255,255,255,.35)'; cx.lineWidth = 2; cx.setLineDash([10, 8]); cx.lineDashOffset = -t * 20;
  cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); cx.setLineDash([]);
  cx.font = '11px DotGothic16'; cx.textAlign = 'left'; cx.fillStyle = ok ? 'rgba(255,225,77,.9)' : 'rgba(255,255,255,.5)'; cx.fillText(T('kickLine'), 6, y - 5);
}
function drawReady(t) {
  if (ready <= 0 && goT <= 0) return;
  cx.save(); cx.textAlign = 'center'; cx.textBaseline = 'middle';
  if (ready > 0) {
    const dots = '.'.repeat(1 + Math.floor((READY_S - ready) / (READY_S / 3)) % 3 + 0);
    cx.font = '44px DotGothic16'; cx.lineWidth = 8; cx.strokeStyle = '#0b1a2e'; cx.fillStyle = '#fff';
    cx.strokeText('READY' + dots, W / 2, 300); cx.fillText('READY' + dots, W / 2, 300);
  } else {
    const k = 1 - goT / GO_S, sc = k < .15 ? .6 + k / .15 * .6 : 1.2 - Math.min(.2, (k - .15) * .5);
    cx.globalAlpha = goT < .25 ? goT / .25 : 1;
    cx.translate(W / 2, 300); cx.scale(sc, sc); cx.rotate(-.05);
    cx.font = '64px DotGothic16'; cx.lineWidth = 10; cx.strokeStyle = '#d8452b'; cx.fillStyle = '#ffe14d';
    cx.strokeText('GO!!!', 0, 0); cx.fillText('GO!!!', 0, 0);
  }
  cx.restore();
}
function frame(now) {
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  if (mode === 'play') {
    if (ready > 0) { ready -= dt; if (ready <= 0) { goT = GO_S; acc = 0; SND.whistle(); } }   // GO はいつもホイッスル（ライフを失ったあとも・2026-12-16・本人）
    else if (!endWait) { acc += dt; while (acc > 1 / 240) { KR.step(S, 1 / 240); acc -= 1 / 240; } }
    if (goT > 0) goT = Math.max(0, goT - dt);
    if (S.catT) S.catT = Math.max(0, S.catT - dt);
    if (S.pwNew) { S.pwNew = 0; slotStep = -1; SND.change(); flash = .4; pops.push({ x: W / 2, y: 268, t: 0, s: T('pwFull'), big: 1 }); }
    if (S.pwGo) { const id = S.pwGo; S.pwGo = 0; banner = { t: 0, s: PW_IC[id] + ' ' + T('pw_' + id), sm: 1 }; flash = 1; shake = 8; SND.cheer(); SND.get('star'); }
    if (S.pwEnd) { S.pwEnd = 0; SND.miss(true); }
    if (S.over && S.why !== 'quit' && S.why !== 'clear' && S.lives > 1 && !lifeWait) {   // ライフがのこっている：割れる・爆発するのを見せてから、同じボールを投げ入れなおす
      const lx = S.x, id = S.ball.id, why = S.why, brk = why === 'boom' || (why === 'drop' && !!SPLAT[id]);
      shake = 10; flash = .5; dropT = performance.now(); eggRoll(); if (why === 'boom') boomT = now;
      if (why === 'boom') { addScorch(lx); SND.boom(); for (let i = 0; i < 30; i++) fx.push({ x: lx, y: GROUND - 10, vx: (Math.random() - .5) * 600, vy: -Math.random() * 500, t: 0, c: ['#ff8a2a', '#ffe14d', '#333'][i % 3] }); }
      else if (SPLAT[id]) { SND.splat(); for (let i = 0; i < 16; i++) fx.push({ x: lx, y: GROUND - 6, vx: (Math.random() - .5) * 400, vy: -Math.random() * 300, t: 0, c: SPLAT[id][i % 2] }); }
      else if (id === 'phone') SND.crack(); else SND.miss(true);
      lifeWait = { t: brk ? BREAK_WAIT : 0, id: why === 'invade' ? 'invade' : id };   // 割れたときは BREAK_WAIT 秒見せる（2026-12-16・本人：ライフが残っていると割れるのが見えなかった）
    }
    if (lifeWait) {
      lifeWait.t -= dt;
      if (lifeWait.t <= 0) { const id = lifeWait.id; lifeWait = null; KR.loseLife(S); getReady(); pops.push({ x: W / 2, y: 150, t: 0, s: T('lifeLeft', S.lives, KL.lost(id)), big: 1 }); }
    } else if (S.over && (S.why === 'quit' || S.why === 'clear' || S.lives <= 1)) { if (S.why === 'boom') boomT = now; gameOver(); }
  } else if (mode === 'over' && S.ball.id === 'cat' && S.why === 'drop') {
    S.y = GROUND - S.r; S.catT = .3;   // ねこが毛糸玉にじゃれつく
  } else if (mode === 'over' && S.ball.id === 'chicken' && S.why === 'drop') {
    S.y = GROUND - S.r; S.rot = .4;   // シャトルは落ちたまま（前のニワトリは走って逃げた）
  } else if (mode === 'over' && BOUNCE[S.ball.id]) {
    const r = S.r, e = BOUNCE[S.ball.id];
    S.vy += 1600 * dt; S.x += S.vx * dt; S.y += S.vy * dt; S.vx *= Math.pow(.6, dt); S.rot += S.vx / r * dt;
    if (S.x < r) { S.x = r; S.vx = Math.abs(S.vx) * .7; }
    if (S.x > W - r) { S.x = W - r; S.vx = -Math.abs(S.vx) * .7; }
    if (S.y > GROUND - r) {
      S.y = GROUND - r;
      if (S.vy > 160) { SND.bounce(Math.min(1, S.vy / 900)); S.vy = -S.vy * e; } else S.vy = 0;
    }
  } else if (mode === 'title') {
    // タイトルではボールがふわふわ
    S.x = W / 2 + Math.sin(now / 900) * 60; S.y = 420 + Math.sin(now / 300) * 20; S.rot = now / 600;
  }
  if (boot) boot.t += dt;
  const t = now / 1000;
  cx.save();
  if (shake > 0) { cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake = Math.max(0, shake - dt * 40); }
  drawBg(t); if (mode !== 'title') drawScorch(); drawHud(t); if (mode !== 'title') drawKickLine(t); if (mode !== 'title') drawPins(t); drawRacket(); if (mode !== 'title') drawItems(t); if (mode !== 'title') drawTp(); drawCatPal(dt); drawPwFx(t); drawBall(S.x, S.y, S.rot); drawBoot(); drawSlot(t); if (mode !== 'title') { drawInk(dt); drawSay(); drawSplats(); drawNotif(dt); } if (S.ball.sun && mode !== 'title') drawSun(); if (S.boss && mode !== 'title') drawAliens(t); drawFx(dt); drawHold(); if (mode === 'play') drawReady(t); if (ending) drawEnding(now);
  cx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__KR = { get S() { return S; }, set lastRank(v) { lastRank = v; }, get ready() { return ready; }, start, doKick, get mode() { return mode; }, get notif() { return notif; }, makeShare, ballImg, zk };
}
