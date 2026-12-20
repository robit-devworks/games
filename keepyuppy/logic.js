// ケリタイ！ の決まり（描画なし・Node でテストできる）
(function (root) {
  const W = 360, H = 640, GROUND = 560, R = 24;

  // 回数でボールが変わる（from 回目から・5 回ごと・100 回で 1 周）
  // r：大きさ・g：重さ（落ちる速さ）・k：ける強さ・w：風の効き方・side：けったときに横へずれる
  // heavy：重い（タップではほとんど上がらない。ためて強くける。g は小さめにして、ためる時間がとれるよう長く空中にいる）・slip：はしをけると横へ大きく流れる
  // twitch：空中で勝手に向きを変える・puff：ふくらんだりしぼんだり・shrink：けるたびに小さくなる
  // freeze：空中でピタッと止まって急に落ちる・fuse：この秒数けらないと爆発・ink：けると墨をはく
  const FULL_P = 0.9;                                     // full：これより強くけらないと上がらない（土星は FULL_P・メディシンボールは 0.6）
  const BALLS = [
    { id: 'soccer',  name: 'サッカーボール',   from: 0,  r: 24, g: 1.0,  k: 1.0,  w: 1.0 },
    { id: 'giant',   name: '巨大サッカーボール', from: 10, r: 46, g: 1.15, k: 1.0, w: 0.5 },
    { id: 'balloon', name: '風船',             from: 20, r: 24, g: 0.38, k: 0.62, w: 2.4, vmax: 480 },   // vmax：落ちる速さの上限（強くけり上げても速く落ちてこない・2026-12-16・本人）
    { id: 'melon',   name: 'スイカ',           from: 30, r: 30, g: 1.05, k: 1.0,  w: 0.6, slip: 1.6 },
    { id: 'tennis',  name: 'テニスボール',     from: 40,  r: 17, g: 1.0,  k: 1.05, w: 1.1 },
    { id: 'rugby',   name: 'ラグビーボール',   from: 50, r: 22, g: 1.1,  k: 1.05, w: 0, odd: 1, aim: 2.4 },   // 風も受けない。odd：けった高さがばらばら。aim：ど真ん中ならまっすぐ上・ずれるほど大きく横へ（空中では変わらない・2026-12-18・本人）
    { id: 'cat',     name: '毛糸玉',             from: 60, r: 21, g: 1.0,  k: 1.0,  w: 0.8, twitch: 1 },
    { id: 'tp',      name: 'トイレットペーパー', from: 70, r: 30, g: 0.9, k: 0.95, w: 1.3, shrink: 1.8, min: 14, tp: 1 },
    { id: 'baseball',name: 'ブーメラン',       from: 80, r: 20, g: 0.95, k: 1.0,  w: 0, boomer: 1 },   // けると横へ弧をえがいて、けった所へもどってくる（前は野球ボール。id はずかんの記録のためそのまま・2026-12-18・本人）
    { id: 'ojisan',  name: 'おじさん',         from: 90, r: 25, g: 1.1,  k: 1.0,  w: 0.6, talk: 1 },   // けるたびにひとこと（画面で）
    { id: 'medicine',name: 'メディシンボール', from: 100, r: 26, g: 0.75, k: 1.05, w: 0.2, heavy: 1, full: 0.6, tapNo: 1 },   // タップ（かち）だけでははじく。少しでもためればける（2026-12-18・本人）
    { id: 'onigiri', name: 'ルービックキューブ', from: 110, r: 22, g: 1.0,  k: 1.0,  w: 0.9, side: 160 },   // 角ばっていて、どこへとぶか分からない（前はおにぎり。id はずかんの記録のためそのまま・2026-12-16・本人）
    { id: 'beach',   name: 'ビーチボール',     from: 120, r: 32, g: 0.65, k: 0.8,  w: 1.7 },
    { id: 'phone',   name: 'スマホ',           from: 130, r: 20, g: 1.1,  k: 1.0,  w: 0.7, side: 70, phone: 1 },
    { id: 'octopus', name: 'たこ',             from: 140, r: 22, g: 1.0,  k: 1.0,  w: 1.0, ink: 1 },   // 風が 3 回ごとに変わるようにしたので、少し軽く（2026-12-16）
    { id: 'chicken', name: 'シャトル',         from: 150, r: 22, g: 0.9,  k: 0.95, w: 1.2, flap: 1 },   // バドミントンの羽根：ときどきふわっと浮く（前はニワトリ。id はずかんの記録のためそのまま・2026-12-16・本人）
    { id: 'fugu',    name: 'ハリセンボン',     from: 160, r: 21, g: 1.05, k: 1.0,  w: 1.0, puff: 1 },
    { id: 'pingpong',name: 'ピンポン玉',       from: 170, r: 15, g: 0.9,  k: 0.95, w: 1.6, side: 40, racket: 1 },   // 上のラケットが打ち返してくる（2026-12-18・本人）
    { id: 'snow',    name: '雪玉',             from: 180, r: 28, g: 1.05, k: 1.0,  w: 1.0, shrink: 1.5, min: 21 },
    { id: 'daruma',  name: 'だるま',           from: 190, r: 24, g: 1.1,  k: 1.05, w: 0.6, freeze: 1 },
    { id: 'bomb',    name: 'ばくだん',         from: 200, r: 24, g: 1.0,  k: 1.0,  w: 0.6, fuse: 1.9 },
    { id: 'bowling', name: 'ボウリングの球',   from: 210, r: 26, g: 0.8,  k: 1.05, w: 0.3, heavy: 1, pins: 1 },   // 上にピンが 10 本。1 本 10 点・10 回のうちに全部たおすと 300 点（2026-12-18・本人）
    { id: 'egg',     name: '生たまご',         from: 220, r: 16, g: 1.05, k: 1.0,  w: 1.0, side: 60 },
    { id: 'peach',   name: '桃',               from: 230, r: 26, g: 1.0,  k: 1.0,  w: 0.7, peach: 1 },   // 10 回けると中から桃太郎（2026-12-18・本人）
    { id: 'clock',   name: '時計',             from: 240, r: 32, g: 1.0,  k: 1.0,  w: 0.6, accel: 0.1, t0: 0.55 },   // 加速を上げたぶん少し大きく（r 24 → 32・2026-12-18・本人）。けるたびに時間が速く進む（2026-12-18・本人）
  ];
  // 惑星（火星と木星は 2026-12-18・本人：いらない）。1 周目の最後に 地球 → 月 → 土星 → 太陽。2 周目からは太陽が毎周の最後で、ほかはランダムに入る
  const PLANETS = [
    { id: 'earth',   name: '地球', r: 30, g: 0.85, k: 1.0,  w: 0.1, heavy: 1, planet: 1 },
    { id: 'moon',    name: '月',   r: 22, g: 0.3,  k: 0.72, w: 0.3, planet: 1 },                 // 重力 1/6 くらい。ふわーっと上がる
    { id: 'saturn',  name: '土星', r: 28, g: 0.85, k: 0.95, w: 0.2, heavy: 1, planet: 1, side: 90, full: FULL_P },  // 輪っかで横にそれる・フルパワーでけらないと上がらない（2026-12-18・本人）
    { id: 'sun',     name: '太陽', r: 38, g: 0.95, k: 1.32, w: 0,   heavy: 1, planet: 1, sun: 1 },
  ];
  // 金のボール：10 回目からの、ボールが切りかわる時（5 回ごと）に 12% で出る。
  // 次の切りかわりまでの 5 回、けるたびに +10（そのあいだ、いつものボールの代わりになる）
  const GOLD = { id: 'gold', name: '金のボール', r: 24, g: 1.0, k: 1.0, w: 1.0, gold: 1 };
  const GOLD_P = 0.12, GOLD_N = 5, GOLD_PTS = 10;
  // レアの ROBIT のボール（2026-12-16・本人）：ボールの切りかえのときに RARE_P で出て、RARE_N 回のあいだ、けるたびに RARE_PTS
  const RARE = { id: 'robit', name: 'ROBIT', r: 24, g: 1.0, k: 1.0, w: 1.0, rare: 1 };
  const RARE_P = 0.01, RARE_N = 5, RARE_PTS = 30;
  const CUBE_PTS = 10, CUBE_STOP = 0.9, MOMO_PTS = 30, MOMO_STOP = 1.6, DARUMA_STOP = 1.0;   // 桃：10 回けると桃太郎（MOMO_STOP 秒見せる）  // CUBE_STOP：そろったあと止まって見せる秒数                                     // ルービックキューブ：10 回けるとそろう
  // 1 周はボール 25 種類＋惑星 4 つ＝290 回。周ごとにボールはサッカーボールからやりなおし、むずかしさは上がりつづける（終わりなし）
  const PER = 10;                                         // 1 つのボールをける回数（2026-12-16・本人：5 → 10）
  const POOL = BALLS.concat(PLANETS);                      // 全部のボール（ランダムモードのくじ・ずかん）
  const LAP = POOL.length * PER;
  function lapOf(n) { return Math.floor(n / LAP); }
  const pn = (s) => { const v = s.n - (s.bk || 0); return s.boss && s.bp != null ? Math.min(v, s.bp + PER - 1) : v; };   // 周の中でどこまで来たか（ラスボスでけった分はのぞく。ラスボスの間は太陽のところで止める＝速さも変わらない）
  function lapMul(n) { return 1 + 0.5 * lapOf(n); }    // 周ごとに速さ +50%（ライフがあるので強め）
  // ボールの順番（2026-12-18・本人）：
  //  1 周目：はじめの FIXED_N 種類（サッカー〜テニス）は固定 → 残りのボールはランダム → 最後に 地球・月・土星・太陽（固定）
  //  2 周目から：最初はサッカーボール・最後は太陽で、あいだは全部（惑星も）ランダム。ランダムはゲームの seed と周で決まる
  const FIXED_N = 5, SUN = PLANETS[PLANETS.length - 1];
  function shuffle(a, seed, lap) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(seed * 97.1 + lap * 131.7 + i * 7.3) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const orderCache = new Map();
  function lapOrder(lap, seed = 1) {
    const key = seed + ':' + lap; let o = orderCache.get(key); if (o) return o;
    o = lap === 0 ? BALLS.slice(0, FIXED_N).concat(shuffle(BALLS.slice(FIXED_N), seed, 0), PLANETS)
      : [BALLS[0]].concat(shuffle(POOL.filter(b => b !== BALLS[0] && b !== SUN), seed, lap), [SUN]);
    if (orderCache.size > 50) orderCache.clear(); orderCache.set(key, o); return o;
  }
  function ballOf(n, seed = 1) { return lapOrder(lapOf(n), seed)[Math.floor((n % LAP) / PER)]; }
  // いまの大きさ（ハリセンボン・雪玉は変わる）
  function radiusOf(s) {
    const b = s.ball;
    if (b.puff) return 28 + 8 * Math.max(-1, Math.min(1, Math.sin(s.t * 3.6) * 2));    // 20〜36
    if (b.shrink) return Math.max(b.min || 11, b.r - b.shrink * (s.n - s.bn));     // bn：このボールになった回
    return b.r;
  }

  // 重さ：回数と周でだんだん速くなる
  function gravity(n, b) { return Math.min(1600 + n * 6, 2500) * (b || ballOf(n)).g * lapMul(n); }
  // 10 回から風。10 回ごとに向きと強さが変わる
  const WIND_EVERY = 3;                                   // 風が変わる回数
  function windOf(n, seed) {
    if (n < 10) return 0;
    // 3 回ごとに変わり、だいたい左右交互。強さは 20〜80%（平均は前と同じ）（2026-12-16・本人：風船がずっと右にいた。前は 10 回ごとにくじ）
    const k = Math.floor((n - 10) / 10), j = Math.floor((n - 10) / WIND_EVERY);
    let sg = 1, kept = false;                              // 向き：ふだんは前と逆。4 回に 1 回は同じ向き（2 回続けては同じにしない＝同じ向きは最大 6 回）
    for (let i = 1; i <= j; i++) { const keep = !kept && rnd(seed * 31 + i * 7.7) < 0.25; if (!keep) sg = -sg; kept = keep; }
    const r = rnd(seed * 7919 + j * 104729);
    const s = Math.min(80 + k * 12, 240 + lapOf(n) * 40);
    return Math.round(sg * (0.2 + r * 0.6) * s);
  }
  function rnd(x) { x = Math.sin(x) * 43758.5453; return x - Math.floor(x); }

  // 空中のポイント。ボールを当てると点。UFO は激レア（横に飛んでいく）
  const ITEMS = {
    coin: { pts: 5,   r: 12, life: 7, name: 'コイン' },
    star: { pts: 20,  r: 13, life: 5, name: 'スター' },
    gem:  { pts: 50,  r: 12, life: 4, name: 'ダイヤ' },
    ufo:  { pts: 300, r: 16, life: 7, name: 'UFO' },
    egg:  { pts: 20,  r: 10, life: 4, name: 'たまご' },   // ニワトリが産む。落ちてくる。ボールで当てると +20   // 速く・不規則に動く（ufoMove）
  };
  // けるたびに 1 回くじ（u：0〜1）。出るものを返す（出ないときは null）
  function rollItem(u, n) {
    if (u < 0.015) return 'ufo';
    if (n < 3) return null;
    if (u < 0.06) return 'gem';
    if (u < 0.20) return 'star';
    if (u < 0.55) return 'coin';
    return null;
  }
  function spawn(s) {
    if (s.boss) return;                                    // ラスボスの間はアイテムを出さない
    if (s.items.filter(i => i.k !== 'ufo').length >= 3) return;
    const u = rnd(s.seed * 13 + s.n * 7.77);
    const k = rollItem(u, s.n); if (!k) return;
    if (k === 'ufo') {
      if (s.items.some(i => i.k === 'ufo')) return;
      const d = rnd(s.n * 3.3 + s.seed) < .5 ? 1 : -1;
      s.items.push({ k, x: d > 0 ? -30 : W + 30, y: 70 + rnd(s.n + s.seed * 5) * 90, vx: d * 220, vy: 0, t: 0, nc: 0.5, j: 0 });
    } else {
      // コインはふつうにけって届く高さ。スター・ダイヤは高い所（強くけらないと届かない）
      const hy = k === 'coin' ? 200 + rnd(s.n * 2.9 + s.seed * 3) * 100 : 38 + rnd(s.n * 2.9 + s.seed * 3) * 45;   // 右上の「やりなおす」とかさならないよう 38 から（2026-12-16）
      s.items.push({ k, x: 40 + rnd(s.n * 1.7 + s.seed) * (W - 80), y: hy, vx: 0, t: 0 });
    }
  }

  // UFO の動き：0.25〜0.7 秒ごとに向きと速さを急に変える。ときどきダッシュ。画面の上のほう（y 40〜300）からは出ない。
  // 時間（life）がすぎたら、上へ飛んで帰る
  function ufoMove(it, dt, seed) {
    if (it.t > ITEMS.ufo.life) { it.vy -= 900 * dt; it.x += it.vx * dt; it.y += it.vy * dt; return; }
    it.nc -= dt;
    if (it.nc <= 0) {
      it.j++;
      const a = rnd(seed * 3.1 + it.j * 12.7) * Math.PI * 2;
      const dash = rnd(seed * 5.3 + it.j * 4.9) < 0.25;
      const sp = dash ? 420 : 180 + rnd(seed + it.j * 8.1) * 140;
      it.vx = Math.cos(a) * sp; it.vy = Math.sin(a) * sp * 0.7;
      it.nc = dash ? 0.25 : 0.3 + rnd(seed * 7 + it.j) * 0.4;
    }
    it.x += it.vx * dt; it.y += it.vy * dt + Math.sin(it.t * 14) * 30 * dt;
    if (it.t > 0.8) {                                         // 入ってきたら、画面の中ではねる
      if (it.x < 24) { it.x = 24; it.vx = Math.abs(it.vx); }
      if (it.x > W - 24) { it.x = W - 24; it.vx = -Math.abs(it.vx); }
    }
    if (it.y < 40) { it.y = 40; it.vy = Math.abs(it.vy); }
    if (it.y > 300) { it.y = 300; it.vy = -Math.abs(it.vy); }
  }

  // ボウリングのピン：上に 10 本（奥から 4・3・2・1）。1 本 PIN_PTS・全部たおすと STRIKE_PTS をたす（合わせて 200・2026-12-18・本人：ストライク 100 点）
  const PIN_PTS = 10, STRIKE_PTS = 100, PIN_R = 12, PIN_SC = 1.35;   // ピンを少し大きく（2026-12-18・本人：前は PIN_R 9）
  function rack() { const a = []; for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) a.push({ x: W / 2 + (i - (3 - row) / 2) * 40, y: 92 + row * 28, down: 0 }); return a; }
  // ピンポン玉：上のラケット（RACKET_Y）が玉を追いかけて、とどくと打ち返す
  const RACKET_Y = 190, RACKET_V = 520, RACKET_W = 46, RACKET_MISS = 42, WHIFF_PTS = 30, SMASH_V = 0;   // SMASH_V：スマッシュにはラケットが反応できない（動けない）・空ぶりで +30（2026-12-18・本人）   // マックスまでためて（スマッシュ）、ラケット 1 個分（RACKET_MISS）より離れていたら空ぶり

  // ラスボス：太陽の回は宇宙人が攻めてくる（2026-12-19・本人）。宇宙人 8 人 × 2 波 → 親玉の UFO（HP MS_HP）。全部たおすと CLEAR（エンディング）
  // 太陽はたおすほど大きくなり（見た目と宇宙人への当たり）、さいごは画面より大きい。けれる所の当たりは前のまま。ラスボスでないとき（練習など）は、けるたびに大きくなる
  // 宇宙人は左右にゆれながら下りてきて、キックラインまで来たら「侵略された」でライフが 1 つへる
  const SUN_GROW_ON = false, SUN_GROW = 1.3, SUN_MAX = 10, ALIEN_R = 14, ALIEN_PTS = 20, CLEAR_PTS = 500, ALIEN_V = [55, 85], ALIEN_DOWN = 0, WAVES = 1,   // 第 2 波はなし・下りてこない（強いキックでないと届かない高さにいる・2026-12-19・本人）
   
    MS_HP = 4, MS_R = 30, MS_V = 120, MS_INV = 0.7, MS_PTS = 50;
  function bossProg(B) { const per = B.al.length, all = per * WAVES + MS_HP; return ((B.wave - 1) * per + (per - B.left) + (B.ms ? MS_HP - B.ms.hp : 0)) / all; }
  function sunG(s) {
    if (!SUN_GROW_ON || !s.ball || !s.ball.sun) return 1;   // 太陽の大きさは変えない（2026-12-19・本人）。true にすると前の「たおすほど大きく」にもどる
    const k = s.boss ? SUN_MAX * bossProg(s.boss) : Math.min(SUN_MAX, Math.max(0, s.n - s.bn));
    return Math.pow(SUN_GROW, k);
  }
  function wave(B) { B.al = []; for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) B.al.push({ x: 60 + i * 80, y: 50 + row * 40, dead: 0 }); B.left = B.al.length; B.dir = 1; }
  function makeBoss() { const B = { wave: 1 }; wave(B); return B; }
  function bounce(s) { if (s.vy < 0) s.vy = -s.vy * 0.25 + 40; }
  const bossOn = (s) => !!(s.boss && !s.boss.done);
  function bossStep(s, dt) {
    const B = s.boss; if (!bossOn(s)) return;
    const R = s.r * sunG(s) * 0.92, hit = (x, y, r) => s.vy < 0 && (x - s.x) ** 2 + (y - s.y) ** 2 < (R + r) ** 2;   // 当たるのは上がっていくときだけ（1 回けって 1 人）
    if (B.ms) {                                            // 親玉の UFO：上を速く行ったり来たり。当たるたびに HP が 1 へる（少しのあいだ無敵）
      const m = B.ms; m.x += m.dir * MS_V * dt; if (m.x > W - 40) m.dir = -1; if (m.x < 40) m.dir = 1; m.inv = Math.max(0, m.inv - dt);
      if (!m.inv && hit(m.x, m.y, MS_R)) { m.hp--; bounce(s); m.inv = MS_INV; const v = pts(s, MS_PTS); s.score += v; s.got.push({ k: 'msHit', pts: v, x: m.x, y: m.y }); }
      if (m.hp <= 0) {
        B.done = 1; s.score += CLEAR_PTS; s.bossClear = 1;
        if (s.prac || s.random) { s.got.push({ k: 'bossClear', pts: CLEAR_PTS, x: m.x, y: m.y }); s.over = true; s.why = 'clear'; }   // 練習・テスト用：ここでおしまい
        else {   // ふつう：エンディングのあと、次の周へ続ける（2026-12-19・本人：2 つを合わせた形）
          s.cleared = (s.cleared || 0) + 1; s.got.push({ k: 'bossClear', pts: CLEAR_PTS, x: m.x, y: m.y, cont: s.cleared });
          const lap = lapOf(s.bp != null ? s.bp : pn(s)); s.bk = s.n - (lap + 1) * LAP; s.boss = null; s.bp = null; s.lapUp = lap + 2;   // ラスボスでけった分は周の数に入れない（次の周はサッカーから）
          setBall(s, ballOf(pn(s), s.seed));
        }
      }
      return;
    }
    const live = B.al.filter(a => !a.dead);
    for (const a of live) a.x += B.dir * ALIEN_V[B.wave - 1] * dt;
    if (live.some(a => (B.dir > 0 ? a.x > W - 24 : a.x < 24))) { B.dir = -B.dir; for (const a of live) a.y += ALIEN_DOWN; }
    const d2 = (a) => (a.x - s.x) ** 2 + (a.y - s.y) ** 2, a = live.filter(a => hit(a.x, a.y, ALIEN_R)).sort((p, q) => d2(p) - d2(q))[0];   // 当たった中でいちばん近い 1 人
    if (a) { a.dead = 1; B.left--; const v = pts(s, ALIEN_PTS); s.score += v; s.got.push({ k: 'alien', pts: v, x: a.x, y: a.y }); bounce(s); }   // 当たったら太陽ははね返って落ちてくる（1 回で 1 人）
    if (B.left <= 0) {
      if (B.wave < WAVES) { B.wave++; wave(B); s.got.push({ k: 'wave', pts: 0, x: W / 2, y: 120 }); }
      else { B.ms = { x: W / 2, y: 78, dir: 1, hp: MS_HP, inv: 1 }; s.got.push({ k: 'mother', pts: 0, x: W / 2, y: 120 }); }
      return;
    }
    if (live.some(a => !a.dead && a.y + ALIEN_R >= KICK_Y)) { s.over = true; s.why = 'invade'; }
  }

  // mode：'random' ランダムモード（ためし用）。5 回ごとに全種類からくじで選ぶ（同じボールは続けない）
  const cubeNeed = (s) => PER - ((s.bn - (s.bk || 0)) % PER);             // ルービックキューブがそろうまでの回数
  function newGame(seed, mode) {
    const prac = typeof mode === 'string' && mode.indexOf('prac:') === 0;   // ずかんから練習：そのボールだけで 10 回けったらクリア（2026-12-18・本人）
    if (prac) mode = 'pick:' + mode.slice(5);
    const random = mode === 'random' || mode === true || mode === 'mix' || (typeof mode === 'string' && mode.indexOf('pick:') === 0);
    const s = { x: W / 2, y: 420, vx: 0, vy: 0, rot: 0, spin: 0, n: 0, perfect: 0, score: 0, items: [], got: [],
      seed: seed || 1, wind: 0, over: false, why: '', t: 0, ball: BALLS[0], r: BALLS[0].r, changed: null,
      gold: 0, fuse: 0, fz: null, ka: 0, tw: 0, twj: 0, say: '', inked: 0, bn: 0, random, talk: 0, splat: [], lives: LIVES, maxLives: LIVES, streak: 0, bestStreak: 0 };
    if (mode === 'pw') { s.pwTest = 1; s.gauge = GAUGE_MAX - 1; }   // テスト用：コインでもゲージがたまり、はじめから満タンの 1 つ手前
    if (mode === 'robit') { s.ball = RARE; s.r = RARE.r; s.rare = RARE_N; s.test = 1; }   // テスト用：はじめから ROBIT
    if (typeof mode === 'string' && mode.indexOf('pick:') === 0) {   // テスト用：えらんだ 1 種類だけ（2026-12-18・本人）
      const id = mode.slice(5), b = POOL.concat([GOLD, RARE]).find(x => x.id === id) || BALLS[0];
      s.pool = [b]; s.ball = b; s.r = radiusOf(s); s.fuse = b.fuse || 0; s.pick = 1; if (b.gold) s.gold = 1e9; if (b.rare) s.rare = 0;
    }
    if (prac) { s.prac = 1; if (s.ball.gold) s.gold = 0; }
    if (mode === 'mix') s.pool = BALLS.filter(b => b.id === 'onigiri' || b.id === 'chicken').concat([RARE]);   // テスト用：ルービックキューブ・ROBIT・シャトルだけ（2026-12-16・本人。前は毛糸玉とシャトル）
    if (random && !s.pick) { s.ball = randomBall(s); s.r = s.ball.r; }
    if (s.ball.pins) s.pins = rack();
    if (s.ball.sun && (!s.random || s.pick)) s.boss = makeBoss();   // テスト用・ずかんの練習で太陽をえらんだときもラスボス（練習は宇宙人を全部たおしたらクリア・2026-12-19・本人）
    s.rkx = W / 2;
    return s;
  }
  function randomBall(s) {
    const P = s.pool || POOL, cur = s.ball && P.indexOf(s.ball);
    let i = Math.floor(rnd(s.seed * 17.3 + s.n * 3.7) * P.length);
    if (i === cur) i = (i + 1 + Math.floor(rnd(s.seed + s.n) * (P.length - 1))) % P.length;
    return P[i];
  }
  // 落としたとき：同じボールを下から投げ入れなおす
  function retry(s) {
    Object.assign(s, { over: false, why: '', x: W / 2, y: 380, vx: 0, vy: -620, fz: null, ka: 0, cj: 0, bx0: null, bT: 0, odd: 0, fuse: s.ball.fuse || 0, bn: s.n });
    s.r = radiusOf(s);
  }
  // ライフ：落としたら 1 つへらして、同じボールを下から投げ入れなおす（回数はそのまま・続いた回数は 0 から）
  const LIVES = 3;
  function loseLife(s) {
    if (!s.over || s.why === 'quit' || s.lives <= 1) return false;
    s.lives--; s.lost = s.why; s.streak = 0; const keep = s.bn; retry(s); s.bn = keep; s.r = radiusOf(s);
    if (bossOn(s) && !s.boss.ms) { const low = Math.max(...s.boss.al.filter(a => !a.dead).map(a => a.y)); if (low > KICK_Y - 170) for (const a of s.boss.al) a.y -= low - (KICK_Y - 170); }   // 侵略されたら宇宙人を上へもどす
    return true;
  }
  function nextBall(s) {                                   // 次にけるボール（金のボールの前）
    if (!s.random) return ballOf(pn(s), s.seed);
    if (s.pick) return s.pool[0];                         // テスト用：えらんだボールのまま
    return s.n % PER === 0 ? randomBall(s) : (s.ball.gold ? s.rb : s.ball);
  }

  // ける。p：強さ 0（弱い）〜 TAP_P（タップ・ふつう）〜 1（ボールが来る前から長押しして、来たら離す・いちばん強い）
  // 当たれば {hit, perfect}。上がっている途中（勢いよく上向き）はけれない
  const HOLD = { min: 0.08, full: 0.4 };                   // 長押しの秒数 → 強さ
  const CAT_JUMP = 0.22;                                   // 毛糸玉：ねこが跳んでからはたくまで
  const SHUTTLE_MAX = 680;                                 // シャトル：落ちる速さの上限
  const KICK_Y = 350;                                     // キックライン：これより下に来たボールだけける（前は画面の下 5 分の 2＝384）
  // 必殺技（2026-12-16・本人）：スター 1・ダイヤ 2・UFO 3 でゲージがたまり、GAUGE_MAX で満タン。くじで 1 つ出る（くるくる回る PW_SPIN 秒のあと、PW_T 秒）
  const GAUGE_MAX = 5, GAUGE_ADD = { star: 1, gem: 2, ufo: 3 }, PW_T = 8, PW_SPIN = 1.1, BIG_REACH = 1.6, SLOW = 0.55, MAG_R = 230, MAG_V = 320, LIFE_FULL_PTS = 100;
  const POWERS = [{ id: 'big', w: 30 }, { id: 'mag', w: 30 }, { id: 'slow', w: 15 }, { id: 'x2', w: 15 }, { id: 'life', w: 5 }, { id: 'all', w: 5 }];
  function pickPower(u) { let a = 0; for (const p of POWERS) { a += p.w / 100; if (u < a) return p.id; } return POWERS[0].id; }
  // いま効いている必殺技か（ぜんぶのせ＝デカ足・マグネット・点数 2 倍）
  function pwOn(s, id) { const p = s.pw; return !!p && p.sp <= 0 && p.t > 0 && (p.id === id || (p.id === 'all' && (id === 'big' || id === 'mag' || id === 'x2'))); }
  const pts = (s, v) => (pwOn(s, 'x2') ? v * 2 : v);      // 点数 2 倍のときは 2 倍
  function addGauge(s, k) {
    const a = GAUGE_ADD[k] || (s.pwTest ? 1 : 0); if (!a || s.pw) return;   // 必殺技のあいだはたまらない
    s.gauge = Math.min(GAUGE_MAX, (s.gauge || 0) + a);
    if (s.gauge >= GAUGE_MAX) { s.gauge = 0; s.pwN = (s.pwN || 0) + 1; s.pw = { id: s.pwForce || pickPower(rnd(s.seed * 61.7 + s.pwN * 13.3 + s.n)), sp: PW_SPIN, t: PW_T }; s.pwNew = 1; }
  }
  function pwStep(s, dt) {                                 // 必殺技の時計（落としている間・READY の間は止まる）
    const p = s.pw; if (!p) return;
    if (p.sp > 0) { p.sp -= dt; if (p.sp <= 0) { p.sp = 0; s.pwGo = p.id;
      if (p.id === 'life') { if (s.lives < s.maxLives) s.lives++; else { s.score += LIFE_FULL_PTS; s.got.push({ k: 'life', pts: LIFE_FULL_PTS, x: s.x, y: s.y }); } s.pw = null; } }
      return; }
    p.t -= dt; if (p.t <= 0) { s.pw = null; s.pwEnd = 1; }
  }
  const BOOM_A = 95;                                       // ブーメラン：輪をえがく横の大きさ（はしをけるほど速く回り、大きく回る：真ん中 0.65 倍〜はし 1.1 倍。前ははし 1.75 倍で、外れたときがむずかしすぎた・2026-12-20・本人）
  const REACH_MIN = 34;                                   // 小さいボールでも当たりはこれより狭くしない
  const TAP_P = 0.45, HOLD_ANY = 0.1;                                      // タップしたときの強さ（ふつう）
  function powerOf(sec) { return Math.max(0, Math.min(1, (sec - HOLD.min) / (HOLD.full - HOLD.min))); }
  function kick(s, tx, ty, p = 0) {
    if (s.over) return { hit: false };
    const b = s.ball, r = s.r;
    const reach = Math.max(REACH_MIN, r * 1.25 + 6) * (pwOn(s, 'big') ? BIG_REACH : 1);   // 周で当たりはせまくしない（2026-12-16・本人）   // 当たりの広さ（小さいボールほどむずかしい）
    const dx = tx - s.x, dy = ty - s.y;
    if (dx * dx + dy * dy > reach * reach) return { hit: false };
    if (s.y < KICK_Y) return { hit: false, high: true };     // キックラインより上はけれない
    if (s.vy < -350) return { hit: false, early: true };
    if (b.full && p < b.full) return { hit: false, weak: true };   // 重いボール（メディシン・土星）：弱いと動かず、数えない（連打でクリアできないように・2026-12-18・本人）
    const off = Math.max(-1, Math.min(1, dx / r));         // -1（左はし）〜 1（右はし）
    const perfect = Math.abs(off) < 0.15;
    s.vy = -(880 + Math.min(s.n, 120) * 1.25) * Math.sqrt(lapMul(pn(s))) * b.k * (b.full ? 0.25 + 0.85 * p : b.heavy ? 0.25 + 0.85 * p : 0.8 + 0.42 * p + 0.25 * Math.max(0, (p - TAP_P) / (1 - TAP_P)));   // ためると、ふつうのボールもぐんと上がる
    s.vx = -off * 380 * (b.slip || 1) + s.vx * 0.3;         // 左をけると右へ
    if (b.side) s.vx += (rnd(s.seed * 31 + s.n * 17) * 2 - 1) * b.side;  // ラグビーなどは変なほうへはねる
    if (b.racket) {                                        // ピンポン玉：やさしくけってもラケットまでとどく。マックスまでためたかを覚える（2026-12-18・本人）
      const need = Math.sqrt(2 * gravity(pn(s), b) * Math.max(0, s.y - RACKET_Y + 30)); if (-s.vy < need) s.vy = -need;
      s.pf = p >= 1 ? 1 : 0; s.rkMiss = 0; if (s.pf) s.smash = 1;   // マックスまでためたら「スマッシュ！」（画面で）
    }
    if (b.boomer) {                                        // ブーメラン：右側をけると反時計回り（右へ出て上を回り左から）、左側をけると時計回りで、けった所へもどる（2026-12-18・本人）
      const dir = off > 0.15 ? 1 : off < -0.15 ? -1 : (s.x < W / 2 ? 1 : -1), room = dir > 0 ? W - r - 4 - s.x : s.x - r - 4;
      s.bx0 = s.x; s.bt = 0; s.bT = 2 * -s.vy / gravity(pn(s), b); s.bA = dir * Math.max(0, Math.min(BOOM_A * (0.65 + Math.abs(off) * 0.45), room)); s.spin = 26 * dir;
    }
    if (b.odd) s.vy *= 0.8 + rnd(s.seed * 3.9 + s.n * 5.1) * 0.35;   // ラグビー：高さもばらばら（空中でのボヨンは 2026-12-18 にやめた・本人）
    if (b.aim) s.vx = perfect ? 0 : -off * 380 * b.aim;     // ラグビー：ど真ん中ならまっすぐ上、ずれた分だけ大きく横へ
    s.spin = -off * 14 + (rnd(s.n) - 0.5) * (b.odd ? 22 : 4);
    if (b.boomer) s.spin = Math.sign(s.bA || 1) * -(14 + Math.abs(off) * 22);   // ブーメラン：どこをけってもくるくる回る（はしほど速い・2026-12-18・本人）
    s.n++;
    s.perfect = perfect ? s.perfect + 1 : 0;
    s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.wind = windOf(pn(s), s.seed);
    let nb = nextBall(s);
    if (s.random && s.n % PER === 0) s.rb = nb;            // ランダムモードで選んだボール（金のあとにもどす）
    const solved = (b.id === 'onigiri' || b.peach || b.freeze) && s.n - s.bn === cubeNeed(s);
    if (b.freeze) s.say = 'dr' + Math.min(PER, s.n - s.bn);   // だるま：けるたびに「だ・る・ま・さ・ん・が・こ・ろ・ん・だ」を 1 文字ずつ（2026-12-18・本人）
    if (solved && b.peach) {                               // 桃：10 回けると中から桃太郎
      s.score += pts(s, MOMO_PTS); s.got.push({ k: 'momo', pts: pts(s, MOMO_PTS), x: s.x, y: s.y }); s.say = '桃太郎';
    } else if (solved && !b.freeze) {                      // ルービックキューブ：10 回けるとそろう（金のボールのあとから出たときは、のこりの回数で）
      s.score += pts(s, CUBE_PTS); s.got.push({ k: 'cube', pts: pts(s, CUBE_PTS), x: s.x, y: s.y }); s.say = 'そろった';
    }
    if (b.rare && s.pool) {                                // テスト用のモードの ROBIT：10 回のあいだ、けるたびに点
      s.score += pts(s, RARE_PTS); s.got.push({ k: 'robit', pts: pts(s, RARE_PTS), x: s.x, y: s.y });
    } else if (s.rare > 0) {                               // ROBIT の間は、けるたびに点
      s.rare--; s.score += pts(s, RARE_PTS); s.got.push({ k: 'robit', pts: pts(s, RARE_PTS), x: s.x, y: s.y });
      if (s.rare > 0) nb = RARE; else if (s.test) nb = ballOf(pn(s), s.seed);
    } else if (s.gold > 0 && s.pick && !s.prac) {                    // テスト用のモードの金のボール：ずっと金
      s.score += pts(s, GOLD_PTS); s.got.push({ k: 'gold', pts: pts(s, GOLD_PTS), x: s.x, y: s.y });
    } else if (s.gold > 0) {                                      // 金のボールの間は、けるたびにコイン
      s.gold--; s.score += pts(s, GOLD_PTS); s.got.push({ k: 'gold', pts: pts(s, GOLD_PTS), x: s.x, y: s.y });
      if (s.gold > 0) nb = GOLD;
    } else if (bossOn(s)) { nb = b;                       // ラスボスの間は太陽のまま（宇宙人を全員たおすまで）
    } else if (!s.pool && s.n >= PER && pn(s) % PER === 0 && rnd(s.seed * 53 + s.n * 1.7) < RARE_P) { s.rare = RARE_N; nb = RARE; }
    else if (!s.pool && s.n >= PER && pn(s) % PER === 0 && rnd(s.seed * 41 + s.n * 2.3) < GOLD_P) { s.gold = GOLD_N; nb = GOLD; }
    s.ka = 0;
    if (s.prac && !s.boss && s.n >= PER) { s.over = true; s.why = 'clear'; s.score += pts(s, perfect ? 2 : 1); return { hit: true, perfect, off, p }; }   // 練習：10 回でクリア
    if (solved) { s.solved = { at: b.freeze ? 0.2 : 0.15, left: b.peach ? MOMO_STOP : b.freeze ? DARUMA_STOP : CUBE_STOP, nb, peach: b.peach ? 1 : 0, daruma: b.freeze ? 1 : 0 }; s.fz = null; s.odd = 0; }   // だるまは 10 回目の「だ」で 1 秒止まる   // そろったキューブを空中で見せてから、次のボールへ（2026-12-16・本人）
    else setBall(s, nb);
    if (b.ink) s.inked++;                                  // たこをけると墨（画面で知らせる）
    if (b.talk) s.talk++;                                  // おじさんのひとこと（画面で）
    if (b.lay && rnd(s.seed * 6.1 + s.n * 1.3) < 0.5)      // たまごを産む（前のニワトリ。いまは産むボールなし）
      s.items.push({ k: 'egg', x: s.x, y: s.y + 10, vx: 0, vy: 60, t: 0 }), s.say = 'コケッ';
    s.tw = 0.3;
    if (pn(s) % LAP === 0 && !bossOn(s)) s.lapUp = lapOf(pn(s)) + 1;       // 何周目に入ったか（画面で知らせる）
    s.score += pts(s, perfect ? 2 : 1);
    spawn(s);
    return { hit: true, perfect, off, p };
  }

  function setBall(s, nb) {
    if (nb !== s.ball) { s.ball = nb; s.changed = nb; s.bn = s.n; if (nb.sun && !s.boss && (!s.random || s.pick)) { s.boss = makeBoss(); s.bp = s.n - (s.bk || 0); } }   // ランダムモード（ためし用）ではラスボスにしない   // 重いボールも、ほかと同じ（上から降らせるのはやめた・2026-12-16・本人）
    s.r = radiusOf(s);
    s.fz = null;   // だるま：前は空中でときどき止まった。いまは 10 回目の「だ」で 1 秒止まる（2026-12-18・本人）
    s.fuse = nb.fuse || 0;
    if (nb.pins) { if (s.bn === s.n || pn(s) % PER === 0 || !s.pins) s.pins = rack(); } else s.pins = null;   // ボウリングの球になったとき（テスト用では 10 回ごと）にピンを並べなおす
  }
  // dt 秒すすめる。地面に落ちると over（横は壁ではねる・上へ出るのはよい）
  function step(s, dt) {
    if (s.over) return;
    pwStep(s, dt);
    if (pwOn(s, 'slow')) dt *= SLOW;                       // スロー：世界がゆっくり
    const b = s.ball;
    if (b.accel && !s.solved) dt *= (b.t0 || 0.7) + b.accel * Math.min(10, s.n - s.bn);   // 時計：はじめはゆっくり、けるたびに時間が速く進む（t0 倍から 1 回ごとに +accel・2026-12-18・本人：加速をもう少し上げた。前は 0.7 倍から +0.05）
    s.t += dt; s.ka += dt;
    s.r = radiusOf(s);
    if (b.fuse && s.n > 0) { s.fuse -= dt; if (s.fuse <= 0) { s.over = true; s.why = 'boom'; return; } }
    // ルービックキューブがそろった：少し上がったところで止まって見せ、それから次のボールにかわる（勢いはそのまま）
    if (s.solved && s.ka >= s.solved.at) {
      s.solved.left -= dt;
      if (s.solved.left > 0) return;
      const nb = s.solved.nb; if (s.solved.daruma) { s.vx = 0; s.vy = 0; } s.solved = null;   // だるまは止まった所から自然に落ちる
       s.ka = 0; setBall(s, nb); s.bn = s.n; return;   // 同じボールが続くとき（テスト用）も、そこから数えなおす
    }
    // だるまさんがころんだ：空中でピタッと止まり、そのあと急に落ちる
    if (s.fz && s.ka >= s.fz.at) {
      if (s.fz.left === 0.5) s.say = 'ころんだ！';
      s.fz.left -= dt;
      if (s.fz.left > 0) return;
      s.vy = 0; s.vx = 0; s.fz = null;   // 止まったあとは、その場から自然に落ちる（勢いはつけない）
    }
    // 毛糸玉：ねこがジャンプして手ではたき、向きが変わる（2026-12-16・本人）。
    // ねこが跳ぶのはキックラインより上にいるときだけ（ねこをけらないように）。跳んでから CAT_JUMP 秒後にはたく
    if (b.twitch) {
      if (s.cj > 0) {
        s.cj -= dt;
        if (s.cj <= 0) {
          s.cj = 0;
          s.vx += (rnd(s.seed * 2.7 + s.twj * 5.3) < 0.5 ? -1 : 1) * (70 + rnd(s.twj * 1.9) * 60);
          s.tw = 0.75 + rnd(s.seed + s.twj * 3.3) * 0.45; s.say = 'ニャッ';
        }
      } else {
        s.tw -= dt;
        if (s.tw <= 0 && s.y > 130 && s.y < KICK_Y - 60) { s.twj++; s.cj = CAT_JUMP; s.say = 'ねこジャンプ'; }
      }
    }
    if (b.flap) s.tw -= dt;                                  // シャトル：上がっている間も時計は進む（落ちはじめたらすぐ浮ける）
    if (b.flap && s.vy > 120 && s.y < KICK_Y - 15) {      // シャトル：キックラインより上で落ちてくるとき、ときどきふわっと浮く（けれる所では浮かない・2026-12-16・本人：むずすぎた）
      if (s.tw <= 0) { s.twj++; s.vy -= 180 + rnd(s.twj * 2.1) * 140; s.vx += (rnd(s.seed + s.twj * 4.4) - 0.5) * 110; s.tw = 0.3 + rnd(s.seed * 1.3 + s.twj) * 0.25; s.say = 'ふわっ'; }
    }
    if (b.odd && s.odd && s.vy > 0) {                     // ラグビー：落ちはじめに、変な向きへボヨンとはねる
      s.odd = 0; s.twj++; s.vx = (rnd(s.seed * 4.7 + s.twj * 9.1) - 0.5) * 340; s.vy = -(80 + rnd(s.twj * 3.7 + s.seed) * 160); s.spin = (rnd(s.twj + s.seed * 2) - 0.5) * 30; s.say = 'ボヨン';
    }
    if (b.racket) {                                        // ピンポン玉：ラケットが玉を追いかけ、とどいたら打ち返す
      const d = s.x - s.rkx, mv = RACKET_V * (s.pf && s.vy < 0 ? SMASH_V : 1) * dt; s.rkx += Math.max(-mv, Math.min(mv, d));
      if (s.vy < 0 && !s.rkMiss && s.y - s.r < RACKET_Y + 8 && s.pf && Math.abs(s.x - s.rkx) >= RACKET_MISS) { s.rkMiss = 1; s.say = 'スカッ'; s.score += pts(s, WHIFF_PTS); s.got.push({ k: 'whiff', pts: pts(s, WHIFF_PTS), x: s.x, y: s.y }); }   // スマッシュがラケット 1 個分より離れたら空ぶり
      else if (s.vy < 0 && !s.rkMiss && s.y - s.r < RACKET_Y + 8) {   // それ以外はかならず打ち返す（とどかない所へは飛びつく）
        if (Math.abs(s.x - s.rkx) >= RACKET_W) s.rkx = s.x - Math.sign(s.x - s.rkx) * RACKET_W * 0.6;
        s.rally = (s.rally || 0) + 1; s.rkHit = 1; s.say = 'カッ';
        s.vy = (150 + rnd(s.seed * 2.3 + s.rally * 6.1) * 100) * (s.pf ? 1.5 : 1); s.vx = (rnd(s.seed * 1.9 + s.rally * 4.3) - 0.5) * 200;   // かならず打ち返すので、前（260〜420・±160）より少しやさしく s.y = RACKET_Y + 8 + s.r;
      }
    } else s.rkx += (W / 2 - s.rkx) * Math.min(1, dt * 3);
    s.vy += gravity(pn(s), b) * dt;
    if (b.flap && s.vy > SHUTTLE_MAX) s.vy = SHUTTLE_MAX;   // シャトルは羽根の空気でゆっくり落ちる（いちばん速くても SHUTTLE_MAX）
    if (b.vmax && s.vy > b.vmax) s.vy = b.vmax;             // 風船も空気でゆっくり落ちる
    s.vx += s.wind * b.w * dt;
    s.vx *= Math.pow(0.85, dt);
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (b.boomer && s.bT) {                                // ブーメラン：上がって落ちてくるあいだに横へ 1 周（輪）。おりてきた高さで、けった所へもどる
      s.bt += dt; const q = s.bt / s.bT, w = 2 * Math.PI / s.bT;   // けった所を過ぎても、そのまま同じ回り方で落ちていく（急にまっすぐ落ちない・2026-12-18・本人）
      s.x = s.bx0 + s.bA * Math.sin(2 * Math.PI * q); s.vx = s.bA * w * Math.cos(2 * Math.PI * q);
    }
    s.rot += s.spin * dt;
    const r = s.r;
    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i], d = ITEMS[it.k];
      it.t += dt;
      if (it.k === 'ufo') ufoMove(it, dt, s.seed);
      else if (it.k === 'egg') { it.vy += 500 * dt; it.y += it.vy * dt; if (it.y > GROUND - 8) { s.splat.push({ x: it.x }); s.items.splice(i, 1); continue; } }
      else it.x += it.vx * dt;
      const dx = it.x - s.x, dy = it.y - s.y;
      if (dx * dx + dy * dy < (d.r + r) ** 2) { const v = pts(s, d.pts); s.score += v; s.got.push({ k: it.k, pts: v, x: it.x, y: it.y }); s.items.splice(i, 1); addGauge(s, it.k); continue; }
      if (pwOn(s, 'mag') && it.k !== 'ufo' && it.k !== 'egg') {   // マグネット：近くのアイテムをボールへ吸いよせる
        const dd = Math.sqrt(dx * dx + dy * dy); if (dd < MAG_R) { const v = MAG_V * (1.4 - dd / MAG_R) * dt; it.x -= dx / dd * v; it.y -= dy / dd * v; it.t = Math.min(it.t, d.life - 0.5); }
      }
      else if (it.k === 'ufo' ? it.t > d.life + 2 || (it.t > d.life && (it.x < -40 || it.x > W + 40 || it.y < -40)) : it.t > d.life) s.items.splice(i, 1);
    }
    if (s.pins) for (const p of s.pins) if (!p.down) {     // ボウリングのピン：当てるとたおれる
      const dx = p.x - s.x, dy = p.y - s.y;
      if (dx * dx + dy * dy < (PIN_R + r) ** 2) {
        p.down = 1; p.dir = dx < 0 ? -1 : 1; const v = pts(s, PIN_PTS); s.score += v; s.got.push({ k: 'pin', pts: v, x: p.x, y: p.y });
        if (s.pins.every(q => q.down)) { const v2 = pts(s, STRIKE_PTS); s.score += v2; s.got.push({ k: 'strike', pts: v2, x: W / 2, y: 130 }); }
      }
    }
    if (s.x < r) { s.x = r; s.vx = Math.abs(s.vx) * 0.7; }              // 壁ではねかえる
    if (s.x > W - r) { s.x = W - r; s.vx = -Math.abs(s.vx) * 0.7; }
    if (s.y > GROUND - r) { s.y = GROUND - r; s.over = true; s.why = b.fuse ? 'boom' : 'drop'; return; }   // ばくだんは落とすと爆発
    bossStep(s, dt);
  }

  // 結果の称号
  // 回数で決まる（中盤のボールはランダムなので、ボールの名前の称号は 1 周目の最後の惑星だけ・2026-12-18）
  const TITLES = [[0, 'ボールに嫌われた人'], [3, '休み時間の人'], [10, '部活の一年生'], [20, 'レギュラー'],
    [30, 'エースストライカー'], [50, '球技なんでも屋'], [80, 'なんでもける人'], [130, '町内のリフティング王'], [170, '世界のリフター'], [210, 'リフティングの鬼'],
    [250, '地球をけった人'], [260, '月までけった人'], [270, '土星の輪をくぐった人'], [280, '太陽をけった人'], [290, '2 周目の人'], [580, '3 周目の人'], [870, '伝説のリフター']];
  function titleOf(n) { let t = TITLES[0][1]; for (const [k, v] of TITLES) if (n >= k) t = v; return t; }
  const MILES = [50, 100, 200, 500, 1000];

  // ---- ランキング（オイコシタイと同じ作り・2026-12-16・本人）----
  // スコアごとの人数（hist）のます：50 点ごと。20,000 点より上は 1 つにまとめる
  const RANK_STEP = 50, RANK_TOP_B = 400;
  const rankBucket = (s) => Math.max(0, Math.min(RANK_TOP_B, Math.floor((+s || 0) / RANK_STEP)));
  // プレイヤー名の決まり（オイコシタイと同じ）：全角→半角・小文字・カタカナ→ひらがな・すき間や記号をとってから、使えない言葉を見る
  function normName(t) {
    return String(t || '').normalize('NFKC').toLowerCase()
      .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s　・･\-_.,、。!！?？~〜ー―'"`*+=/\\|()（）「」【】\[\]{}<>＜＞♪☆★♡♥]/g, '');
  }
  const NG_WORDS = [
    'しね', '死ね', 'ころす', '殺す', 'きえろ', '消えろ', 'うざい', 'きもい', 'ぶす', 'ごみくず', 'かす',
    'ちんこ', 'ちんぽ', 'まんこ', 'おまんこ', 'ぺにす', 'せっくす', 'えっち', 'えろ', 'おっぱい', 'ちくび', 'ふぇら', 'おなに', 'やりまん', 'やりちん',
    'sex', 'porn', 'fuck', 'dick', 'pussy', 'boobs',
    'ちかん', '痴漢', 'へんたい', '変態', 'れいぷ', '強姦', '盗撮', 'とうさつ',
    'がいじ', 'きちがい', '気違い', 'かたわ', 'めくら', 'つんぼ', 'しな人', '支那', 'ちょんこ', 'にがー', 'nigger', 'nigga', 'じっぷ', '部落', 'えた', 'ひにん',
    'shit', 'bitch', 'asshole', 'retard', 'kill',
    'robit', '運営', 'うんえい', '公式', 'こうしき', '開発', 'かいはつ', '管理人', 'かんりにん', 'admin', 'official', 'gm',
  ].map(normName);
  const NG_EXACT = ['えた', 'かす', 'gm', 'えろ', 'ぶす', 'kill'].map(normName);
  function nameOK(t) {
    const n = normName(t);
    if (!n) return true;                                   // 空は「名なし」
    if (/https?|www|\.(com|net|jp|io)|@|#/.test(String(t).normalize('NFKC').toLowerCase())) return false;   // URL・連絡先・ハッシュタグ
    if (/\d{5,}/.test(n)) return false;                    // 電話番号など長い数字
    for (const w of NG_EXACT) if (n === w) return false;
    for (const w of NG_WORDS) if (!NG_EXACT.includes(w) && n.includes(w)) return false;
    return true;
  }

  const K = { rankBucket, RANK_STEP, RANK_TOP_B, normName, nameOK, W, H, GROUND, R, PER, LAP, LIVES, loseLife, KICK_Y, CAT_JUMP, lapOf, lapOrder, FIXED_N, randomBall, retry, PLANETS, POOL, BALLS, GOLD, GOLD_N, RARE, RARE_P, RARE_N, RARE_PTS, CUBE_PTS, cubeNeed, MOMO_PTS, PIN_PTS, STRIKE_PTS, PIN_R, PIN_SC, rack, RACKET_Y, RACKET_W, RACKET_MISS, WHIFF_PTS, radiusOf, ITEMS, rollItem, GAUGE_MAX, GAUGE_ADD, PW_T, PW_SPIN, BIG_REACH, POWERS, pickPower, pwOn, LIFE_FULL_PTS, HOLD, HOLD_ANY, TAP_P, powerOf, ballOf, gravity, windOf, newGame, kick, step, pn, titleOf, MILES, SUN_GROW, SUN_MAX, sunG, makeBoss, bossOn, bossProg, ALIEN_R, ALIEN_PTS, CLEAR_PTS, MS_HP, MS_R, MS_INV, WAVES };
  if (typeof module !== 'undefined') module.exports = K; else root.KR = K;
})(this);
