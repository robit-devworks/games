// ブラフ豪 の決まり（描画なし・Node でボットを回せる）
// 大富豪（4 人・52 枚・ジョーカーなし・階段なし）に「1 枚だけ伏せて出せる」を足したもの
//  - 2 枚以上出すときに 1 枚だけ伏せられる。1 枚出しで伏せるのは 1 試合に 1 回まで
//  - 出てから 5 秒以内に（はじめ 3 秒・2026-12-11 に本人が 5 秒に）、いちばん早く「うそ！」と言った 1 人だけが指摘できる
//  - うそだった：出したカードは手札に戻り、指摘した人からカードを押しつけられる。場は流れて、指摘した人から始める
//  - 本物だった：指摘した人が、出した人からカードを押しつけられる。出したカードはそのまま場に
//  - 押しつけ方は試すため切りかえ（rule.give：何枚・rule.sel：どう選ぶ）
//  - 8 切り・4 枚で革命。伏せたカードで 8 切り・革命をしてもよい
'use strict';

const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2', 'JK'];
const R8 = 5;            // 8 の位置
const R5 = 2, R7 = 4, R10 = 7, RJ = 8, RQ = 9; // ローカルルールの位（5 スキップ・7 渡し・10 捨て・11 バック・Q ボンバー）
const JK = 13;           // ジョーカーの位（カードの番号は 200・201）
const NP = 4;

const isJk = c => c === 200 || c === 201;
// 🔔 号令の札（特殊ルール・2026-12-13・本人）：202・203。出すと、みんなが 1 枚ずつ伏せて出し合い（競り）、いちばん強い札を出した人が全部引き取る
const BL = 14;
const isBell = c => c >= 202;
const rankOf = c => (c >= 202 ? BL : c >= 200 ? JK : (c % 52) >> 2); // 6 人以上は 2 組（104 枚）。52 から先は 2 組目。200・201 はジョーカー
const DISC = 99; // pub の「捨て札」（前は 4。5 人以上のため）
const name = c => (isBell(c) ? '号令の札' : isJk(c) ? 'ジョーカー' : RANKS[rankOf(c)] + '♠♥♦♣'[c & 3]);
// 表で出すカードの位（ジョーカーはほかのカードに合わせる。ジョーカーだけなら JK・なければ -1）
const upRank = up => { const x = up.find(c => !isJk(c)); return x !== undefined ? rankOf(x) : up.length ? JK : -1; };

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// 押しつけのルール
//  give: 'n' 出した枚数まで / '1' 1 枚
//  sel : 'free' 好きなカード / 'pick3' 手札からくじで 3 枚出して、その中から選ぶ / 'rand' くじ
const RULES = {
  'n-free': { give: 'n', sel: 'free' },
  'n-pick3': { give: 'n', sel: 'pick3' },
  'n-rand': { give: 'n', sel: 'rand' },
  '1-free': { give: '1', sel: 'free' },
  '1-pick3': { give: '1', sel: 'pick3' },
  '1-rand': { give: '1', sel: 'rand' },
  // 釣り合いを直す試し
  '1-free-keep': { give: '1', sel: 'free', back: false },        // ばれても出したカードは戻さない
  '1-free-w2': { give: '1', sel: 'free', wrongX: 2 },            // 外れた指摘は +2 枚
  'n-free-keep': { give: 'n', sel: 'free', back: false },
  'n-free-w2': { give: 'n', sel: 'free', wrongX: 2 },
  '1-free-keep-w2': { give: '1', sel: 'free', back: false, wrongX: 2 },
  // ばれたら伏せたカードだけ戻す（2026-12-10・本人：この形で押しつけ方を比べる）
  'n-free-hid': { give: 'n', sel: 'free', back: 'hidden' },
  'n-pick3-hid': { give: 'n', sel: 'pick3', back: 'hidden' },
  'n-rand-hid': { give: 'n', sel: 'rand', back: 'hidden' },
  '1-free-hid': { give: '1', sel: 'free', back: 'hidden' },
  '1-pick3-hid': { give: '1', sel: 'pick3', back: 'hidden' },
  '1-rand-hid': { give: '1', sel: 'rand', back: 'hidden' },
  // 1 枚・好きなカードで決定（2026-12-10・本人）。うそが通ったら場を流す形を試す
  '1-free-hid-fl': { give: '1', sel: 'free', back: 'hidden', flush: 'lie' },     // うそが通ったときだけ流す（流れたらうそだったと分かる）
  '1-free-hid-fh': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden' },  // 伏せて出して通ったら、本物でも流す
  '1-free-hid-fl-w1': { give: '1', sel: 'free', back: 'hidden', flush: 'lie', wrongX: 1 }, // ＋外れた指摘は 2 枚
  '1-free-hid-fl-w2': { give: '1', sel: 'free', back: 'hidden', flush: 'lie', wrongX: 2 }, // ＋外れた指摘は 3 枚
  '1-pick3-keep': { give: '1', sel: 'pick3', back: false },
  // 画面つきの試作のルール（2026-12-11・本人）：1 枚・好きなカード／ばれたら伏せたカードだけ戻す／伏せて通ったら本物でも流す／外れた指摘は 3 枚
  'play': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 2 },
  // 伏せる回数を 1 試合にまとめて制限する（2026-12-11・本人：本物を毎回伏せるのは違う。1・2・3 回をくらべる）
  'h1': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 2, hides: 1 },
  'h2': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 2, hides: 2 },
  'h3': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 2, hides: 3 },
  // 場を流さず、うそがばれたときの損を軽くする（2026-12-11・本人）。外れた指摘は 3 枚のまま
  'nf': { give: '1', sel: 'free', back: 'hidden', wrongX: 2 },                            // 場を流さないだけ
  'nf-nopush': { give: '1', sel: 'free', back: 'hidden', wrongX: 2, cg: 0 },              // ＋ばれても押しつけなし
  'nf-nolead': { give: '1', sel: 'free', back: 'hidden', wrongX: 2, lead: 'next' },        // ＋ばれても先手は取られない
  'nf-light': { give: '1', sel: 'free', back: 'hidden', wrongX: 2, cg: 0, lead: 'next' },  // ＋両方
  // 当たった指摘は 1 枚押しつけを残す（2026-12-11・本人：押しつけがないと指摘する得がない）
  'nf-nolead-w1': { give: '1', sel: 'free', back: 'hidden', wrongX: 1, lead: 'next' },   // 先手は取られない・外れた指摘 2 枚
  'nf-nolead-w3': { give: '1', sel: 'free', back: 'hidden', wrongX: 3, lead: 'next' },   // 先手は取られない・外れた指摘 4 枚
  'nf-keep': { give: '1', sel: 'free', back: false, wrongX: 2 },                         // 伏せたカードも戻さない（場に残る）・指摘した人から
  'nf-keep-w0': { give: '1', sel: 'free', back: false, wrongX: 0 },                      // 戻さない・指摘した人から・外れた指摘も 1 枚（2026-12-11・本人）
  'eq': { give: '1', sel: 'free', back: false, wrongX: 0, eq: true },                   // nf-keep-w0 ＋伏せたまま通った出し方には同じ数字でも出せる（2026-12-11・本人）
  'nl': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true },               // 案 3：伏せた出し方で流れても先手なし（2026-12-12・本人）
  'nl-a': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: 'next' }, // 3a：＋ばれても先手は取られない（うそをついた人の次から・2026-12-12・本人）
  'nl-a-rv': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: 'next', reveal: true }, // 3a ＋通った伏せカードを公開（2026-12-12・本人）
  'nl-a-rv2': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, nlReal: true, lead: 'next', reveal: true }, // ＋先手なしは本物を伏せたときだけ（うそが通れば先手あり）
  'd2': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: 'next', dbl: true },                  // 3a ＋1 試合に 1 回 2 枚伏せ（ばれても外れても 2 枚・2026-12-12・本人）
  'd2-rv': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: 'next', dbl: true, reveal: true }, // 公開の形 ＋2 枚伏せ
  'd2b': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: 'next', dbl: true, dblCg: 1 },                  // 2 枚伏せ：ばれたら 1 枚・外れたら 2 枚（2026-12-12・本人）
  'd2b-rv': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, lead: 'next', dbl: true, dblCg: 1, reveal: true },
  'nl-b': { give: '1', sel: 'free', back: false, wrongX: 0, nolead: true, cg: 0 },        // 3b：＋ばれても押しつけなし（先手は指摘した人）
  'dr': { give: '1', sel: 'free', back: false, wrongX: 0, draw: true },                  // 案 4：伏せてばれなかったら流れたカードから 1 枚引く
  'nf-w0': { give: '1', sel: 'free', back: 'hidden', wrongX: 0 },                        // 伏せたカードは戻る・外れた指摘も 1 枚
  'nf-keep-nolead': { give: '1', sel: 'free', back: false, wrongX: 2, lead: 'next' },    // 戻さない・先手も取られない
  'play-w1': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 1 }, // 外れた指摘は 2 枚（くらべる用）
  'play-w3': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 3 }, // 4 枚
  'play-w4': { give: '1', sel: 'free', back: 'hidden', flush: 'hidden', wrongX: 4 }, // 5 枚
};

// ボットの性格
//  lie  : うそをつける場面で、うそをつく割合
//  chal : 本物か分からないとき、指摘する割合（ありえない宣言は必ず指摘する）
//  trap : 2 枚以上を本物だけで出すとき、わざと 1 枚伏せる割合
const BASE = { lie: 0.4, chal: 0.25, trap: 0.3 };

function newGame(opt) {
  const R = rng(opt.seed || 1);
  // 人数（3〜8・はじめ 4）と組の数（6 人以上は 2 組・2026-12-13・本人）
  const np = Math.max(3, Math.min(8, opt.np || NP)), decks = opt.decks || (np >= 6 ? 2 : 1), N = 52 * decks;
  const rl = RULES[opt.rule] || opt.rule || {};
  const jks = Array.from({ length: Math.max(0, Math.min(2, rl.jk || 0)) }, (_, i) => 200 + i); // ジョーカー 0〜2 枚（2026-12-13・本人）
  const bells = Array.from({ length: Math.max(0, Math.min(2, rl.bell || 0)) }, (_, i) => 202 + i);
  const deck = [...Array(N).keys(), ...jks, ...bells];
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hands = Array.from({ length: np }, () => []);
  deck.forEach((c, i) => hands[i % np].push(c));
  const turn = Math.floor(R() * np);
  return {
    np, decks, jks, bells, back: false, bid: null, // back：11 バック中
    R, rule: RULES[opt.rule] || opt.rule || RULES['n-free'],
    bots: opt.bots || Array(np).fill(BASE),
    hands, out: [], rev: false,
    field: null,           // { r：宣言した位, n：枚数, by：出した人 }
    pile: [],              // 場に出たカード（流れるまで）
    passed: Array(np).fill(false),
    turn, first: turn, lead: true, // first：はじめに出した人（順番の ①・2026-12-13・本人）
    // 伏せの残り：ふつうは 1 枚出しの伏せだけ 1 回。rule.hides があれば、本物もうそも 1 枚出しもまとめて、その回数まで
    lim: (RULES[opt.rule] || opt.rule || {}).hides != null,
    dbl: new Array(np).fill((RULES[opt.rule] || opt.rule || {}).dbl ? 1 : 0), // rule.dbl：2 枚伏せの残り（newGame の終わりで入れる）
    single: new Array(np).fill((RULES[opt.rule] || opt.rule || {}).hides ?? 1),
    burnt: Array.from({ length: np }, () => new Set()), // 見ぬかれた位（その試合はもうその位でうそをつかない）
    dead: [], // 流れたカード（rule.draw で引く）
    pub: new Array(204).fill(-1), // みんなが知っている置き場：-1 不明・DISC 捨て札・0〜 だれかの手札
    st: { flush: 0, lie: 0, trap: 0, chal: 0, caught: 0, wrongChal: 0, plays: 0, turns: 0, sLie: 0, given: 0 },
    phase: 'turn', pend: null, gv: null, human: opt.human ?? -1,
    ev: opt.ev ? [] : null,
  };
}

// 強さ（革命と 11 バックで逆になる。ジョーカーはいつもいちばん強い）
const str = (g, r) => (r === JK ? 13 : g.rev !== !!g.back ? 12 - r : r);
// rule.eq：伏せたまま通った出し方には、同じ数字でも上から出せる（伏せると少し弱くなる・2026-12-11・本人）
// rule.sp3：1 枚のジョーカーには 3（♠3）だけ出せる（スペ 3 返し）
const beats = (g, r, n) => !g.field || (!g.field.kd && g.field.n === n && (str(g, r) > str(g, g.field.r) || g.field.h && r === g.field.r || g.rule.sp3 && n === 1 && g.field.r === JK && r === 0));
const alive = (g, p) => g.hands[p].length > 0;
// ---- 階段（rule.kd・トランプ 2 組のときだけ・2026-12-13・本人）----
// 同じマークで続いた数字を 3 枚以上（3〜2 の順・ジョーカーは入れない）。場が階段なら、同じ枚数で、いちばん弱いカードが強い階段だけ出せる
// 1 枚だけ伏せてよい。伏せたカードは「どの数字のどのマークか」が決まる（2 組なので同じカードは 2 枚ある）
const kdOn = g => !!g.rule.kd && g.decks >= 2;
const suitOf = c => c & 3;
const kdStr = (g, lo, n) => (g.rev !== !!g.back ? 12 - (lo + n - 1) : lo);
const beatsKd = (g, lo, n) => !g.field || (!!g.field.kd && g.field.n === n && kdStr(g, lo, n) > kdStr(g, g.field.r, g.field.n));
// 表のカード up・伏せたカード hidden・伏せたカードの数字 hr から階段を読む。階段の形でなければ null
//  → { lo, n, s, hr（伏せたカードの数字・決まらないときは -1）, opts（伏せたカードがなれる数字）}
function kdRead(g, up, hidden, hr) {
  if (!kdOn(g) || !Array.isArray(up)) return null;
  const n = up.length + (hidden >= 0 ? 1 : 0);
  if (n < 3 || up.length < 2 || up.some(c => c >= 200)) return null;
  const rs = up.map(rankOf), s = suitOf(up[0]);
  if (new Set(rs).size !== rs.length || up.some(c => suitOf(c) !== s)) return null;
  const lo = Math.min(...rs), hi = Math.max(...rs);
  if (hidden < 0) return hi - lo + 1 === n ? { lo, n, s, hr: -1, opts: [] } : null;
  let opts = [];
  if (hi - lo + 1 === n) { for (let r = lo; r <= hi; r++) if (!rs.includes(r)) opts.push(r); }
  else if (hi - lo + 1 === n - 1) { if (lo > 0) opts.push(lo - 1); if (hi < 12) opts.push(hi + 1); }
  if (!opts.length) return null;
  const h = opts.length === 1 ? opts[0] : opts.includes(hr) ? hr : -1;
  return { lo: h >= 0 ? Math.min(lo, h) : lo, n, s, hr: h, opts };
}
const kdLie = (k, hidden) => hidden >= 0 && !isJk(hidden) && (isBell(hidden) || !(rankOf(hidden) === k.hr && suitOf(hidden) === k.s)); // 伏せた号令の札はいつもうそ
// 伏せた階段のカード（数字 r・マーク s）が「ありえない」と p に分かるか（2 枚とも居場所が分かっている）
function impossibleKd(g, p, by, r, s) {
  const jkU = (g.jks || []).filter(c => !(g.hands[p].includes(c) && p !== by) && !(g.pub[c] >= 0 && g.pub[c] !== by)).length;
  let known = 0;
  for (let d = 0; d < g.decks; d++) {
    const c = d * 52 + r * 4 + s;
    if (g.hands[p].includes(c) && p !== by) known++;
    else if (g.pub[c] >= 0 && g.pub[c] !== by) known++;
  }
  return g.decks - known + jkU < 1;
}
// 伏せたい階段のカードのうち、もうみんなに見えたもの（場に出た）の数。1 枚見えていると、もう 1 枚を持っている人には必ずばれる
const kdSeen = (g, p, r, s) => { let k = 0; for (let d = 0; d < g.decks; d++) { const c = d * 52 + r * 4 + s; if (g.pub[c] >= 0 && g.pub[c] !== p) k++; } return k; };
// ボットが出せる階段（本物と、1 枚たりないところを伏せるうそ。ばれやすいうそはつかない）
function kdOpts(g, p) {
  if (!kdOn(g) || g.field && !g.field.kd) return [];
  const h = g.hands[p], out = [];
  for (let s = 0; s < 4; s++) {
    const at = new Array(13).fill(-1);
    for (const c of h) if (c < 200 && suitOf(c) === s) at[rankOf(c)] = c;
    for (const n of g.field ? [g.field.n] : [3, 4, 5]) for (let lo = 0; lo + n <= 13; lo++) {
      if (!beatsKd(g, lo, n)) continue;
      const rr = Array.from({ length: n }, (_, i) => lo + i), miss = rr.filter(r => at[r] < 0);
      if (!miss.length) out.push({ kd: true, r: lo, n, s, up: rr.map(r => at[r]), hr: -1, lie: false });
      else if (miss.length === 1 && h.length >= n && !impossibleKd(g, p, p, miss[0], s) && kdSeen(g, p, miss[0], s) === 0) out.push({ kd: true, r: lo, n, s, up: rr.filter(r => r !== miss[0]).map(r => at[r]), hr: miss[0], lie: true });
    }
  }
  return out;
}
// 人が操作する席（フレンドマッチでは何人も・g.human は数か配列）
const isHuman = (g, p) => Array.isArray(g.human) ? g.human.includes(p) : p === g.human;
function counts(h) { const c = new Array(15).fill(0); for (const x of h) c[rankOf(x)]++; return c; }

// 宣言 r（n 枚・本物の r が n-1 枚見えている）が「ありえない」と p に分かるか
function impossible(g, p, by, r, faceUp, need = 1) {
  if (r === JK) return false;
  let known = 0;
  // 居場所の分からないジョーカーは、どの数字にもなれる
  const jkU = (g.jks || []).filter(c => !(g.hands[p].includes(c) && p !== by) && !(g.pub[c] >= 0 && g.pub[c] !== by)).length;
  const realUp = faceUp.filter(c => !isJk(c) && rankOf(c) === r).length;
  for (let s = 0; s < 4 * g.decks; s++) {
    const c = (s >> 2) * 52 + r * 4 + (s & 3);
    if (faceUp.includes(c)) continue;
    const loc = g.pub[c];
    if (g.hands[p].includes(c) && p !== by) { known++; continue; }
    if (loc >= 0 && loc !== by) known++;
  }
  return 4 * g.decks - realUp - known + jkU < need;
}

// 出せる手の候補を作る
function options(g, p) {
  const h = g.hands[p], cnt = counts(h), B = g.bots[p];
  const byStr = (a, b) => str(g, rankOf(a)) - str(g, rankOf(b));
  const opts = [];
  // ジョーカーはまとめてだけ出す（ほかのカードには混ぜない）
  for (let n = 1; n <= cnt[JK]; n++) if (beats(g, JK, n)) opts.push({ r: JK, n, lie: false, split: cnt[JK] > n });
  const sp3Only = g.field && g.field.r === JK; // ジョーカーには ♠3 だけ
  for (let r = 0; r < 13; r++) {
    const c = cnt[r];
    if (sp3Only && !(r === 0 && h.some(x => x % 52 === 0))) continue;
    // 本物
    for (let n = 1; n <= c; n++) if (beats(g, r, n)) opts.push({ r, n, lie: false, split: c > n });
    // うそ：本物 n-1 枚＋ほかのカード 1 枚を伏せる
    const n = c + 1;
    if (n <= 4 && beats(g, r, n) && (n >= 2 && !g.lim || g.single[p] > 0) && h.length >= n) {
      const real = h.filter(x => rankOf(x) === r);
      if (impossible(g, p, p, r, real) || g.burnt[p].has(r)) continue; // ばれるうそはつかない
      opts.push({ r, n, lie: true });
    }
    // 2 枚伏せのうそ（rule.dbl・1 試合に 1 回）：本物 c 枚＋ほかのカード 2 枚
    const n2 = c + 2;
    if (g.dbl[p] > 0 && n2 >= 2 && n2 <= 4 && beats(g, r, n2) && h.length >= n2) {
      const real = h.filter(x => rankOf(x) === r);
      if (!impossible(g, p, p, r, real, 2) && !g.burnt[p].has(r)) opts.push({ r, n: n2, lie: true, two: true });
    }
  }
  return { opts, byStr };
}

// ボットが手を選ぶ（null ならパス）
// rule.mh：2 枚以上出すときは必ず 1 枚伏せる（ローカルルール・2026-12-14・本人）。ボットの手で伏せていなければ、表のカードを 1 枚伏せる（本物を伏せる）
function choose(g, p) { const mv = choose0(g, p); return g.rule.mh ? mustHide(mv) : mv; }
function mustHide(mv) {
  if (!mv || mv.bell !== undefined || mv.n < 2 || mv.hidden >= 0 || !mv.up || mv.up.length < 2) return mv;
  const up = [...mv.up]; let i = up.findIndex(c => !isJk(c)); if (i < 0) i = up.length - 1;
  const hidden = up.splice(i, 1)[0], o = { ...mv, up, hidden };
  if (mv.kd) { o.hr = rankOf(hidden); o.kd = { ...mv.kd, hr: rankOf(hidden) }; }
  return o;
}
function choose0(g, p) {
  const { opts, byStr } = options(g, p), B = g.bots[p], R = g.R, h = g.hands[p];
  // 🔔 号令の札：手札が号令の札だけなら出す。出せないとき（パスしそう）は半分くらい・先に出すときはたまに
  const bell = h.find(isBell);
  if (bell !== undefined) {
    if (h.every(isBell)) return { bell };
    const canPlay = opts.length > 0 || kdOpts(g, p).length > 0;
    if (h.length >= 3 && (!canPlay && R() < 0.5 || g.lead && h.length >= 5 && R() < 0.15)) return { bell };
  }
  const honest = opts.filter(o => !o.lie), lies = opts.filter(o => o.lie);
  const key = o => str(g, o.r) * 10 + (o.split ? 200 : 0) - o.n; // 弱い位・割らない・多く出す
  honest.sort((a, b) => key(a) - key(b));
  lies.sort((a, b) => str(g, a.r) - str(g, b.r) || b.n - a.n);
  let pick = honest[0] || null;
  const cnt = counts(h);
  if (pick && g.lead) { // 先に出すときは、いちばん弱い位をまとめて
    pick = honest.filter(o => o.r === pick.r && o.n === cnt[pick.r])[0] || pick;
  }
  // うそで捨てるカード：ひとりぼっちのいちばん弱いカード（なければいちばん弱いカード）
  const junkFor = r => {
    const bl = h.find(isBell); if (bl !== undefined && R() < 0.3) return bl; // 号令の札を伏せてうそに使う
    const rest = h.filter(x => rankOf(x) !== r && x < 200).sort(byStr);
    return rest.find(x => cnt[rankOf(x)] === 1) ?? rest[0];
  };
  // 得になるうそだけを選ぶ（4 枚のうそは、残りの 1 枚を持っている人に必ずばれるのでつかない）
  const junk2For = r => { const rest = h.filter(x => rankOf(x) !== r && x < 200).sort(byStr); const lone = rest.filter(x => cnt[rankOf(x)] === 1); return (lone.length >= 2 ? lone : rest).slice(0, 2); };
  const good = lies.filter(o => {
    if (o.two) { // 2 枚伏せ：要らない 2 枚が宣言より弱いときだけ。手札が少なくなってから（たまに早め）
      const j = junk2For(o.r); if (j.length < 2 || j.some(x => str(g, rankOf(x)) >= str(g, o.r))) return false;
      return h.length <= 8 || R() < 0.15;
    }
    if (o.n > 3) return false;
    const j = junkFor(o.r); if (j === undefined) return false;
    if (o.n === 1) return !pick && h.length <= 3;                         // 1 枚出しのうそは、出せないときに上がりが近いときだけ
    if (o.r === R8) return str(g, rankOf(j)) < 9;                         // うその 8 切りで先手をとる（強いカードは捨てない。革命中は 3・4 などが強い・2026-12-14）
    if (str(g, rankOf(j)) >= str(g, o.r)) return false;                   // 捨てるカードが宣言より強いなら意味がない
    if (g.rule.flush && !g.lead) return true;                             // 通れば場が流れて先手がとれる
    if (g.lead) return str(g, o.r) <= 6 || h.length <= 4;                 // 弱い位にひとりぼっちのカードをつけて減らす
    return !pick ? str(g, o.r) <= 9 || h.length <= 4 : str(g, o.r) <= str(g, pick.r); // 出せないとき／本物より弱い位で出せるとき
  });
  // 回数に制限があるときは使いどころを選ぶ：手札が少なくなってから（残り 2 回なら 7 枚以下・1 回なら 5 枚以下）。たまに早めにも使う
  const useNow = !g.lim || h.length <= 3 + 2 * g.single[p] || R() < 0.08;
  // 手札が全部出せるなら必ず出す
  const fin = opts.find(o => o.n === h.length && !o.lie) || good.find(o => o.n === h.length);
  if (fin) pick = fin;
  else if (good.length && useNow && R() < B.lie) pick = good.find(o => o.two) || good[0];
  // 階段（rule.kd）
  const kds = kdOpts(g, p);
  if (kds.length && !fin) {
    const mx = o => Math.max(...o.up.map(c => str(g, rankOf(c))), o.hr >= 0 ? str(g, o.hr) : 0);
    const hon = kds.filter(o => !o.lie).sort((a, b) => mx(a) - mx(b) || b.n - a.n);
    const kl = kds.filter(o => o.lie).sort((a, b) => mx(a) - mx(b) || b.n - a.n);
    const junkKd = o => h.filter(x => x < 200 && !o.up.includes(x)).sort(byStr).find(x => cnt[rankOf(x)] === 1) ?? h.filter(x => x < 200 && !o.up.includes(x)).sort(byStr)[0];
    let k = null;
    if (hon.find(o => o.n === h.length)) k = hon.find(o => o.n === h.length);
    else if (g.field) k = hon[0] || (kl.length && R() < B.lie ? kl[0] : null); // 場が階段：出せる中でいちばん弱い階段
    else if (hon.length && (mx(hon[0]) <= 8 || h.length <= hon[0].n + 3) && R() < 0.8) k = hon[0]; // 先に出すとき：弱い階段で手札を減らす
    else if (kl.length && mx(kl[0]) <= 7 && R() < B.lie * 0.4) k = kl[0];
    if (k) {
      const up = [...k.up];
      let hidden = -1, hr = k.hr;
      if (k.lie) { hidden = junkKd(k); if (hidden === undefined) k = null; }
      else if (R() < B.trap * 0.5) { const i = Math.floor(R() * up.length); hidden = up.splice(i, 1)[0]; hr = rankOf(hidden); } // わな：本物を伏せる
      if (k) return { r: k.r, n: k.n, up, hidden, hr, kd: { lo: k.r, n: k.n, s: k.s, hr } };
    }
  }
  if (!pick) return null;
  // 出すカードを決める
  const real = h.filter(x => rankOf(x) === pick.r).sort((a, b) => (g.field && g.field.r === JK ? (a & 3) - (b & 3) : 0) || byStr(a, b)).slice(0, pick.two ? pick.n - 2 : pick.lie ? pick.n - 1 : pick.n);
  let hidden = -1;
  if (pick.two) { const [a, b] = junk2For(pick.r); return { r: pick.r, n: pick.n, up: real, hidden: a, hidden2: b }; }
  if (pick.lie) hidden = junkFor(pick.r);
  else if (g.dbl[p] > 0 && pick.n >= 2 && R() < B.trap * 0.3 && (h.length <= 8 || R() < 0.15)) { const b = real.pop(), a = real.pop(); return { r: pick.r, n: pick.n, up: real, hidden: a, hidden2: b }; } // 2 枚伏せのわな（本物 2 枚）
  else if ((g.lim ? g.single[p] > 0 : pick.n >= 2) && useNow && R() < B.trap) hidden = real.pop(); // わな：本物を伏せる（回数制限があれば 1 枚出しでも）
  return { r: pick.r, n: pick.n, up: real, hidden };
}

// 押しつけるカードを選ぶ（ボット・from が k 枚）
function giveChoice(g, from, k) {
  const h = g.hands[from], R = g.R;
  const byStr = (a, b) => str(g, rankOf(a)) - str(g, rankOf(b));
  if (g.rule.sel === 'free') return [...h].sort(byStr).slice(0, k);
  if (g.rule.sel === 'pick3') return [...h].sort(() => R() - 0.5).slice(0, k + 2).sort(byStr).slice(0, k); // くじで k+2 枚を見せ、その中から弱い順に
  return [...h].sort(() => R() - 0.5).slice(0, k);
}
function moveCards(g, from, to, cards, why) {
  for (const c of cards) { g.hands[from].splice(g.hands[from].indexOf(c), 1); g.hands[to].push(c); }
  g.st.given += cards.length;
  ev(g, { t: 'give', from, to, cards: [...cards], why });
}

function ev(g, e) { if (g.ev) g.ev.push(e); }
function nextAlive(g, p) { for (let i = 1; i <= g.np; i++) { const q = (p + i) % g.np; if (alive(g, q)) return q; } return -1; }

function clearField(g, leader) {
  g.dead.push(...g.pile); g.field = null; g.back = false; g.pile = []; g.passed = Array(g.np).fill(false); g.lead = true;
  g.turn = alive(g, leader) ? leader : nextAlive(g, leader);
}
function finishCheck(g, p) { if (!alive(g, p) && !g.out.includes(p)) { g.out.push(p); ev(g, { t: 'out', p, place: g.out.length }); } }
// 3 人上がったら終わり
function overCheck(g) {
  if (g.out.length < g.np - 1) return false;
  const last = g.hands.findIndex((_, p) => !g.out.includes(p));
  if (last >= 0) { g.out.push(last); ev(g, { t: 'out', p: last, place: g.np }); }
  g.phase = 'over';
  return true;
}

// ---- 進め方 ----
// g.phase：'turn'（g.turn の番）・'chal'（伏せたカードが出て、指摘を待つ）・'give'（g.gv.from が押しつけるカードを選ぶ）・'over'
// 人（g.human）の番は act で進める。ボットは step で 1 つずつ進む

// 出す：mv = { r：宣言した位, n, up：表で出すカード, hidden：伏せるカード（-1 でなし）}
function doPlay(g, p, mv) {
  if (g.hid) delete g.hid[p];
  const h2 = mv.hidden2 ?? -1;
  const h = g.hands[p], cards = [...mv.up]; if (mv.hidden >= 0) cards.push(mv.hidden); if (h2 >= 0) { cards.push(h2); g.dbl[p]--; g.st.dbl = (g.st.dbl || 0) + 1; }
  for (const c of cards) h.splice(h.indexOf(c), 1);
  g.st.plays++;
  const fake = c => c >= 0 && !isJk(c) && (isBell(c) || rankOf(c) !== mv.r); // 伏せたジョーカーはうそにならない・伏せた号令の札はいつもうそ
  const isLie = mv.kd ? kdLie(mv.kd, mv.hidden) : fake(mv.hidden) || fake(h2);
  if (h2 >= 0 && isLie) g.st.dblLie = (g.st.dblLie || 0) + 1;
  if (mv.hidden >= 0) { if (isLie) g.st.lie++; else g.st.trap++; if ((mv.n === 1 || g.lim) && h2 < 0) g.single[p]--; if (mv.n === 1 && isLie) g.st.sLie++; }
  for (const c of mv.up) g.pub[c] = DISC;
  const kd = mv.kd ? { lo: mv.kd.lo, n: mv.kd.n, s: mv.kd.s, hr: mv.hidden >= 0 ? mv.kd.hr : -1 } : null;
  g.pend = { p, r: mv.r, n: mv.n, up: [...mv.up], hidden: mv.hidden, hidden2: h2, isLie, cards, kd };
  ev(g, { t: 'play', p, r: mv.r, n: mv.n, up: [...mv.up], hidden: mv.hidden >= 0, two: h2 >= 0, kd });
  if (mv.hidden >= 0) { g.phase = 'chal'; return; }
  place(g, false);
}

// 指摘したいボット（ありえない宣言は必ず）
function botChal(g) {
  const pd = g.pend, want = [];
  for (let q = 0; q < g.np; q++) {
    if (q === pd.p || isHuman(g, q) || !alive(g, q)) continue;
    const imp = pd.kd ? impossibleKd(g, q, pd.p, pd.kd.hr, pd.kd.s) : impossible(g, q, pd.p, pd.r, pd.up, pd.hidden2 >= 0 ? 2 : 1);
    if (imp || g.R() < g.bots[q].chal * (g.rule.mh && pd.n >= 2 ? 0.4 : 1)) want.push(q); // 2 枚以上は伏せる：伏せは本物が多いので、勘の指摘は少なめ
  }
  return want;
}

// 指摘の答え（q = 指摘した人・-1 ならだれも指摘しなかった）
function resolveChal(g, q) {
  const pd = g.pend, p = pd.p;
  if (q < 0) { // だれも指摘しなかった。rule.reveal なら伏せたカードをみんなに見せる（答え合わせ・2026-12-12・本人）
    if (g.rule.reveal) { g.pub[pd.hidden] = DISC; if (pd.hidden2 >= 0) g.pub[pd.hidden2] = DISC; ev(g, { t: 'nochal', p, card: pd.hidden, card2: pd.hidden2, lie: pd.isLie }); }
    else { ev(g, { t: 'nochal', p }); (g.hid = g.hid || {})[p] = { card: pd.hidden, lie: pd.isLie }; } // 非公開：出した人は、自分が次に出すまで自分で見せられる
    return place(g, true);
  }
  g.st.chal++;
  g.pub[pd.hidden] = DISC; if (pd.hidden2 >= 0) g.pub[pd.hidden2] = DISC;
  // 2 枚伏せは、外れた指摘は 2 枚・ばれたときは rule.dblCg 枚（なければ 2 枚）
  const k = pd.hidden2 >= 0 ? (pd.isLie ? g.rule.dblCg ?? 2 : 2) : g.rule.give === '1' ? 1 : pd.n;
  if (pd.hidden2 >= 0 && pd.isLie) g.st.dblCaught = (g.st.dblCaught || 0) + 1;
  ev(g, { t: 'chal', q, p, lie: pd.isLie, card: pd.hidden, card2: pd.hidden2, lead: g.rule.lead === 'next' ? nextAlive(g, p) : q });
  if (pd.isLie) { // うそがばれた：手札に戻し、指摘した人から押しつけられ、指摘した人から始める
    g.st.caught++; if (!pd.kd) g.burnt[p].add(pd.r);
    const h = g.hands[p];
    if (g.rule.back === 'hidden') { h.push(pd.hidden); g.pub[pd.hidden] = p; g.pile.push(...pd.up); } // 伏せたカードだけ戻す
    else if (g.rule.back !== false) for (const c of pd.cards) { h.push(c); g.pub[c] = p; }
    else g.pile.push(...pd.cards);
    g.pend = null;
    // rule.cg：ばれたときに押しつける枚数（ふつう k）・rule.lead：'next' なら先手は取られず、うそをついた人の次の人から
    const kc = g.rule.cg ?? k, who = g.rule.lead === 'next' ? nextAlive(g, p) : q;
    return startGive(g, q, p, Math.min(kc, g.hands[q].length - 1), { t: 'lead', who, liar: p }); // 押しつけて上がることはできない（1 枚は残す）
  }
  // 本物だった：指摘した人が押しつけられる（出した人の手札は 1 枚残す。足りない分は、いま出したカードを引き取る）
  g.st.wrongChal++;
  const kw = k + (g.rule.wrongX || 0), h = g.hands[p];
  const fromHand = Math.min(kw, Math.max(0, h.length - 1));
  const take = [];
  for (let i = fromHand; i < kw && pd.cards.length; i++) { const c = pd.cards.pop(); g.hands[q].push(c); g.pub[c] = q; g.st.given++; take.push(c); }
  if (take.length) ev(g, { t: 'take', q, cards: take });
  return startGive(g, p, q, fromHand, { t: 'place' });
}

function startGive(g, from, to, k, after) {
  g.gv = { from, to, k: Math.max(0, k), after };
  if (g.gv.k === 0) return endGive(g, []);
  if (isHuman(g, from)) { g.phase = 'give'; return; }
  endGive(g, giveChoice(g, from, g.gv.k));
}
function endGive(g, cards) {
  const gv = g.gv; g.gv = null;
  if (cards.length) moveCards(g, gv.from, gv.to, cards);
  if (gv.after.t === 'place') return place(g, false);
  finishCheck(g, gv.after.liar); // 戻さない試しで、指摘した人が 1 枚しかなく、手札がなくなったとき
  if (overCheck(g)) return;
  clearField(g, gv.after.who);
  g.phase = 'turn';
}

// 出したカードを場に置く（ok：指摘されずに通った）
function place(g, ok) {
  const pd = g.pend, p = pd.p; g.pend = null;
  g.pile.push(...pd.cards);
  // rule.draw：伏せて出してばれなかったら、流れたカード（なければ場の下のカード）から 1 枚くじで引く（案 4・2026-12-12・本人）
  if (g.rule.draw && pd.hidden >= 0) {
    const src = g.dead.length ? g.dead : g.pile.filter(c => !pd.cards.includes(c));
    if (src.length) {
      const c = src[(g.R() * src.length) | 0];
      for (const a of [g.dead, g.pile]) { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }
      g.hands[p].push(c); g.pub[c] = -1; g.st.drawn = (g.st.drawn || 0) + 1;
      ev(g, { t: 'draw', p, c });
    }
  }
  // rule.nolead：伏せて出した出し方で場が流れても、出した人は先手を取れない（次の人から・案 3）
  const prevR = g.field ? g.field.r : -1;
  g.field = { r: pd.r, n: pd.n, by: p, h: !!(g.rule.eq && ok && pd.hidden >= 0), nl: !!(g.rule.nolead && pd.hidden >= 0 && !(g.rule.nlReal && pd.isLie)), kd: !!pd.kd }; g.lead = false;
  finishCheck(g, p);
  if (pd.n >= 4 && !g.rule.noRev) { g.rev = !g.rev; ev(g, { t: 'rev', on: g.rev }); }
  if (g.rule.j11 && !pd.kd && pd.r === RJ) { g.back = !g.back; ev(g, { t: 'back', p, on: g.back }); } // 11 バック：流れるまで強さが逆
  // 指摘されずに通ったら場を流す：'lie' うそのときだけ／'hidden' 伏せて出したら本物でも
  const flush = ok && pd.hidden >= 0 && (g.rule.flush === 'hidden' || g.rule.flush === 'lie' && pd.isLie);
  if (flush) g.st.flush++;
  g.phase = 'turn';
  g.pc = { p, r: pd.r, n: pd.n, kd: !!pd.kd, flush, sp3: g.rule.sp3 && prevR === JK && pd.r === 0 && pd.n === 1 };
  if (overCheck(g)) return;
  // 選ぶ効果（7 渡し・10 捨て・Q ボンバー）を順に
  g.fxq = [];
  if (pd.kd) return runFx(g); // 階段では 7 渡しなどの効果は出ない
  if (g.rule.s7 && pd.r === R7) g.fxq.push({ t: 'seven', k: pd.n });
  if (g.rule.t10 && pd.r === R10) g.fxq.push({ t: 'ten', k: pd.n });
  if (g.rule.qb && pd.r === RQ) g.fxq.push({ t: 'bomb', k: pd.n });
  runFx(g);
}

// ローカルルールの効果を順に進める（人が選ぶときは止まる：phase 'give'（gv.fx）か 'bomb'）
function runFx(g) {
  const p = g.pc.p;
  while (g.fxq.length) {
    if (g.phase === 'over') return;
    const f = g.fxq[0], to = nextAlive(g, p);
    const k = f.t === 'bomb' ? Math.min(f.k, 13) : Math.min(f.k, g.hands[p].length);
    if (!k || f.t === 'seven' && (to < 0 || to === p)) { g.fxq.shift(); continue; }
    g.gv = { fx: f.t, from: p, to, k };
    if (isHuman(g, p)) { g.phase = f.t === 'bomb' ? 'bomb' : 'give'; return; }
    if (f.t === 'bomb') doBomb(g, botBomb(g, p, k)); else doFxCards(g, giveChoice(g, p, k));
    if (g.phase !== 'turn') return;
  }
  placeEnd(g);
}
// 7 渡し（次の人に渡す）・10 捨て（捨てる）
function doFxCards(g, cards) {
  const gv = g.gv; g.gv = null; g.fxq.shift(); g.phase = 'turn';
  if (gv.fx === 'seven') moveCards(g, gv.from, gv.to, cards, 'seven');
  else { for (const c of cards) { const h = g.hands[gv.from]; h.splice(h.indexOf(c), 1); g.dead.push(c); g.pub[c] = DISC; } ev(g, { t: 'dump', p: gv.from, cards: [...cards] }); }
  finishCheck(g, gv.from);
  overCheck(g);
}
// Q ボンバー：えらんだ数字（Q の枚数だけ）を全員が捨てる（ジョーカーは捨てない）
function doBomb(g, ranks) {
  const gv = g.gv; g.gv = null; g.fxq.shift(); g.phase = 'turn';
  const hits = [];
  for (let i = 0; i < g.np; i++) {
    const q = (gv.from + i) % g.np, h = g.hands[q], cs = h.filter(c => !isJk(c) && ranks.includes(rankOf(c)));
    for (const c of cs) { h.splice(h.indexOf(c), 1); g.dead.push(c); g.pub[c] = DISC; }
    if (cs.length) hits.push({ p: q, cards: cs });
  }
  ev(g, { t: 'bomb', p: gv.from, ranks: [...ranks], hits });
  for (let i = 0; i < g.np; i++) finishCheck(g, (gv.from + i) % g.np);
  overCheck(g);
}
// ボットの Q ボンバー：自分がたくさん持っている数字（同じなら弱い数字）
function botBomb(g, p, k) {
  const cnt = counts(g.hands[p]);
  return [...Array(13).keys()].sort((a, b) => cnt[b] - cnt[a] || str(g, a) - str(g, b)).slice(0, k);
}
// 効果のあと：流すか、次の人へ
function placeEnd(g) {
  const pc = g.pc; g.pc = null; g.phase = 'turn';
  if (overCheck(g)) return;
  const p = pc.p, flush = pc.flush;
  // いちばん強い位（ふつうは 2・革命中は 3）が出たら、もう出せる人はいないので流す（みんながパスしたのと同じ・2026-12-13・本人）
  // ジョーカーも、スペ 3 返しがなければもう出せる人はいない。スペ 3 返しのあとも流す
  const top = !pc.kd && str(g, pc.r) >= 12 && !g.field.h && !(pc.r === JK && g.rule.sp3), eight = !pc.kd && pc.r === R8 && !g.rule.no8;
  if (eight || flush || top || pc.sp3) { const nl = g.field.nl; ev(g, { t: 'flush', p, why: flush ? 'pass' : eight ? '8' : pc.sp3 ? 'sp3' : 'top', r: pc.r, nl }); clearField(g, nl ? nextAlive(g, p) : p); return; }
  let t = nextAlive(g, p);
  // 5 スキップ：5 の枚数だけ、次の人をとばす（出せる人が残るまで）
  if (g.rule.s5 && !pc.kd && pc.r === R5) {
    const act = q => q !== p && alive(g, q) && !g.passed[q];
    let left = g.hands.filter((_, q) => act(q)).length - 1;
    const sk = [];
    for (let i = 0; i < pc.n && left > 0; i++) { while (!act(t)) t = nextAlive(g, t); sk.push(t); left--; t = nextAlive(g, t); }
    if (sk.length) ev(g, { t: 'skip', p, who: sk });
  }
  g.turn = t;
  afterMove(g);
}

// みんなパスしたら流す・次の人へ
function afterMove(g) {
  if (!g.field) return;
  const by = g.field.by;
  const others = g.hands.map((_, q) => q).filter(q => q !== by && alive(g, q) && !g.passed[q]);
  if (others.length === 0) { ev(g, { t: 'flush', p: by, why: 'all', nl: g.field.nl }); clearField(g, alive(g, by) && !g.field.nl ? by : nextAlive(g, by)); return; }
  while (g.passed[g.turn] || !alive(g, g.turn) || g.turn === by) g.turn = (g.turn + 1) % g.np;
}

// ---- 🔔 号令の札と競り ----
// 号令の札を出す：号令をかけた人のほかの、手札がある人（号令の札だけの人はのぞく）が 1 枚ずつ伏せて出し合う
function doBell(g, p, c) {
  if (g.hid) delete g.hid[p];
  const h = g.hands[p]; h.splice(h.indexOf(c), 1);
  g.dead.push(c); g.pub[c] = DISC; g.st.bell = (g.st.bell || 0) + 1;
  ev(g, { t: 'bell', p });
  finishCheck(g, p);
  if (overCheck(g)) return;
  // 号令をかけた人は出さない（2026-12-13・本人）
  const who = []; for (let i = 1; i < g.np; i++) { const q = (p + i) % g.np; if (g.hands[q].some(x => !isBell(x))) who.push(q); }
  if (!who.length) { g.phase = 'turn'; clearField(g, p); return; }
  g.bid = { from: p, who, picks: {} };
  g.phase = 'bid';
  for (const q of who) if (!isHuman(g, q)) g.bid.picks[q] = botBid(g, q);
  if (!bidPending(g).length && !g.ev) bidResolve(g); // 画面なし（ボットだけ）は、すぐ決める
}
const bidPending = g => (g.bid ? g.bid.who.filter(q => g.bid.picks[q] === undefined) : []);
// ボットが出し合う札：手札が 1 枚ならそれ（出せば上がれる）。ふだんはいちばん弱い札、ときどき 2〜3 番目
function botBid(g, q) {
  const h = g.hands[q].filter(x => !isBell(x)).sort((a, b) => str(g, rankOf(a)) - str(g, rankOf(b)));
  if (h.length <= 1 || g.R() < 0.7) return h[0];
  return h[Math.min(h.length - 1, 1 + Math.floor(g.R() * 2))];
}
// 人が出していない札をおまかせで（時間切れ）
function bidAuto(g) { for (const q of bidPending(g)) g.bid.picks[q] = botBid(g, q); if (g.phase === 'bid') bidResolve(g); }
// みんな出したら表にする：いちばん強い札（同じなら号令を出した人から近い順で先の人）が全部引き取る。場は流れて、引き取った人から
function bidResolve(g) {
  const bd = g.bid; if (!bd || bidPending(g).length) return false;
  const picks = bd.who.map(q => [q, bd.picks[q]]);
  for (const [q, c] of picks) { const h = g.hands[q]; h.splice(h.indexOf(c), 1); }
  let taker = picks[0][0], best = -1;
  for (const [q, c] of picks) { const v = str(g, rankOf(c)); if (v > best) { best = v; taker = q; } }
  for (const [, c] of picks) { g.hands[taker].push(c); g.pub[c] = taker; }
  g.bid = null; g.st.bids = (g.st.bids || 0) + 1;
  ev(g, { t: 'bid', from: bd.from, picks, taker });
  for (const [q] of picks) finishCheck(g, q);
  g.phase = 'turn';
  if (overCheck(g)) return true;
  clearField(g, taker);
  return true;
}

// 人の操作。うまくいけば true
//  { t:'play', up:[…], hidden, r } / { t:'pass' } / { t:'chal', q } / { t:'give', cards:[…] }
function act(g, a) {
  if (a.t === 'chal') { if (g.phase !== 'chal') return false; resolveChal(g, a.q); return true; }
  if (a.t === 'give') {
    if (g.phase !== 'give' || !Array.isArray(a.cards) || a.cards.length !== g.gv.k || new Set(a.cards).size !== a.cards.length || a.cards.some(c => !g.hands[g.gv.from].includes(c))) return false;
    if (g.gv.fx) { doFxCards(g, a.cards); if (g.phase === 'turn') runFx(g); return true; }
    endGive(g, a.cards); return true;
  }
  if (a.t === 'bomb') {
    const rs = a.ranks;
    if (g.phase !== 'bomb' || !Array.isArray(rs) || rs.length !== g.gv.k || new Set(rs).size !== rs.length || rs.some(r => !(r >= 0 && r < 13 && r % 1 === 0))) return false;
    doBomb(g, rs); if (g.phase === 'turn') runFx(g); return true;
  }
  if (a.t === 'bid') {
    if (g.phase !== 'bid' || !g.bid.who.includes(a.p) || g.bid.picks[a.p] !== undefined || !g.hands[a.p].includes(a.card) || isBell(a.card)) return false;
    g.bid.picks[a.p] = a.card; bidResolve(g); return true;
  }
  if (g.phase !== 'turn') return false;
  const p = g.turn;
  if (a.t === 'bell') { if (!isBell(a.card) || !g.hands[p].includes(a.card)) return false; doBell(g, p, a.card); return true; }
  if (a.t === 'pass') { if (!g.field) return false; g.passed[p] = true; ev(g, { t: 'pass', p }); afterMove(g); return true; }
  const why = checkPlay(g, p, a.up, a.hidden ?? -1, a.r, a.hr);
  if (why) return false;
  const n = a.up.length + (a.hidden >= 0 ? 1 : 0);
  const k = kdRead(g, a.up, a.hidden ?? -1, a.hr);
  if (k) { doPlay(g, p, { r: k.lo, n, up: a.up, hidden: a.hidden ?? -1, kd: k }); return true; }
  doPlay(g, p, { r: a.up.length ? upRank(a.up) : a.r, n, up: a.up, hidden: a.hidden ?? -1 });
  return true;
}

// 人が出そうとしている手が出せるか（出せないときは理由）
function checkPlay(g, p, up, hidden, r, hr) {
  const h = g.hands[p], n = up.length + (hidden >= 0 ? 1 : 0);
  if (!n) return 'カードをえらんでね';
  if ([...up, hidden].some(c => c >= 0 && !h.includes(c))) return '手札にないカード';
  if (new Set([...up, hidden]).size !== up.length + 1) return 'おなじカード';
  if (up.some(isBell) && (up.length > 1 || hidden >= 0)) return '号令の札を表で出すときは 1 枚だけ（伏せるなら、ほかのカードと出せる）';
  if (up.some(isBell)) return '号令の札は「🔔 号令をかける」で出す';
  const ur = upRank(up);
  const k = kdRead(g, up, hidden, hr);
  if (k) { // 階段
    if (hidden >= 0 && g.lim && g.single[p] <= 0) return `伏せられるのは 1 試合に ${g.rule.hides} 回まで（もう使った）`;
    if (k.hr < 0 && hidden >= 0) return '伏せたカードを何と言うかえらんでね';
    if (g.rule.mh && hidden < 0) return '2 枚以上出すときは、1 枚伏せてね（カードをもう一度タップ）';
    if (!beatsKd(g, k.lo, n)) return !g.field.kd ? '場は階段ではないので、階段は出せない' : g.field.n !== n ? `場と同じ ${g.field.n} 枚の階段で出してね` : '場より強い階段を出してね';
    return '';
  }
  if (g.field && g.field.kd) return `場は階段。同じマークで続いた ${g.field.n} 枚を出してね`;
  if (up.some(c => !isJk(c) && rankOf(c) !== ur)) return kdOn(g) ? '同じ数字か、同じマークで続いた 3 枚以上（階段）だけ出せる' : '表で出すカードは同じ数字だけ（ジョーカーはどの数字にもなる）';
  if (ur === JK && hidden >= 0 && !(g.rule.mh && n >= 2)) return 'ジョーカーだけで出すときは伏せられない';
  if (g.rule.mh && n >= 2 && hidden < 0) return '2 枚以上出すときは、1 枚伏せてね（カードをもう一度タップ）';
  if (hidden >= 0 && g.lim && g.single[p] <= 0) return `伏せられるのは 1 試合に ${g.rule.hides} 回まで（もう使った）`;
  if (n === 1 && hidden >= 0 && g.single[p] <= 0) return '1 枚だけ伏せるのは 1 試合に 1 回まで（もう使った）';
  const rr = up.length ? ur : r;
  if (rr === undefined || rr < 0 || rr > JK || !up.length && rr === JK) return '伏せたカードを何の数字と言うかえらんでね';
  if (g.field && g.field.r === JK && rr === 0 && up.length && up.some(c => !isJk(c) && (c & 3) !== 0)) return 'ジョーカーに返せるのは ♠3 だけ';
  if (!beats(g, rr, n)) return g.field ? (g.field.n !== n ? `場と同じ ${g.field.n} 枚で出してね` : '場より強いカードを出してね') : 'だせない';
  return '';
}

// ボットが 1 つ進める。終わったら true
// 非公開のとき、通った伏せカードを出した人が自分で見せる（2026-12-12・本人）
function show(g, p) {
  const L = g.hid && g.hid[p]; if (!L) return false;
  g.pub[L.card] = DISC; delete g.hid[p];
  ev(g, { t: 'show', p, card: L.card, lie: L.lie });
  return true;
}

function step(g) {
  if (g.phase === 'over') return true;
  g.st.turns++;
  if (g.st.turns > 5000) throw new Error('終わらない');
  if (g.phase === 'chal') {
    const want = botChal(g);
    resolveChal(g, want.length ? want[Math.floor(g.R() * want.length)] : -1);
    return g.phase === 'over';
  }
  if (g.phase === 'give') { if (g.gv.fx) { doFxCards(g, giveChoice(g, g.gv.from, g.gv.k)); if (g.phase === 'turn') runFx(g); } else endGive(g, giveChoice(g, g.gv.from, g.gv.k)); return g.phase === 'over'; }
  if (g.phase === 'bomb') { doBomb(g, botBomb(g, g.gv.from, g.gv.k)); if (g.phase === 'turn') runFx(g); return g.phase === 'over'; }
  if (g.phase === 'bid') { bidAuto(g); return g.phase === 'over'; }
  const p = g.turn;
  if (!alive(g, p) || g.passed[p]) { g.turn = nextAlive(g, p); afterMove(g); return false; }
  const mv = choose(g, p);
  if (!mv) { if (!g.field) throw new Error('先手でパス'); g.passed[p] = true; ev(g, { t: 'pass', p }); afterMove(g); return false; }
  if (mv.bell !== undefined) { doBell(g, p, mv.bell); return g.phase === 'over'; }
  doPlay(g, p, mv);
  return g.phase === 'over';
}

function play(opt) { const g = newGame(opt); while (!step(g)); return g; }

const BF = { BL, isBell, bidPending, bidAuto, kdOn, kdRead, kdLie, beatsKd, JK, isJk, upRank, R5, R7, R10, RJ, RQ, show, RANKS, RULES, BASE, R8, newGame, step, act, play, rng, name, rankOf, str, beats, checkPlay, botChal, resolveChal, choose, _internal: { botBid, impossibleKd, kdOpts, impossible, options, choose, giveChoice, counts, botBomb } };
if (typeof module !== 'undefined') module.exports = BF;
if (typeof window !== 'undefined') window.BF = BF;
