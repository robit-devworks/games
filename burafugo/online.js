// ブラフ豪のフレンドマッチのつなぎ（Firebase の Realtime Database・2026-12-13・本人）
// 本番は公開サイト（games.robit-devworks.com・前は robit-devworks.github.io）か ?rank=fb だけ。?online=local で、同じブラウザの別タブどうしで試せる
'use strict';
(() => {
const Q = new URLSearchParams(location.search);
const LOCAL = Q.get('online') === 'local', EMU = Q.has('emu');
const ALLOWED = LOCAL || location.hostname === 'robit-devworks.github.io' || /(^|\.)robit-devworks\.com$/.test(location.hostname) || Q.get('rank') === 'fb';
const FB_VER = '10.12.2';
const FB_CONFIG = { apiKey: 'AIzaSyDFyXeLsfvOTFrJhPFBFuSbk5_GcDffR9k', authDomain: 'destroy-go.firebaseapp.com', databaseURL: 'https://destroy-go-default-rtdb.asia-southeast1.firebasedatabase.app', projectId: 'destroy-go' };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
const loadScript = src => new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(el); });

// 同じブラウザのタブどうし（BroadcastChannel）で、Firebase と同じ形の道具（メクリタイの kan.js と同じ作り）
function localNet() {
  const ch = new BroadcastChannel('burafugo-net'); let store = {};
  const subs = [], disc = [];
  let uid = null; try { uid = sessionStorage.getItem('bf-uid'); } catch (_) {}
  if (!uid) { uid = 'L' + Math.random().toString(36).slice(2, 8); try { sessionStorage.setItem('bf-uid', uid); } catch (_) {} }
  const segs = p => p.split('/').filter(Boolean), clone = v => (v == null ? null : JSON.parse(JSON.stringify(v)));
  const getP = p => { const v = segs(p).reduce((o, k) => (o == null ? undefined : o[k]), store); return v === undefined ? null : v; };
  const setP = (p, v) => {
    const ks = segs(p); let o = store; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    if (v == null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = clone(v);
  };
  const notify = p => { for (const s of subs.slice()) if (s.path.startsWith(p) || p.startsWith(s.path)) s.cb(clone(getP(s.path))); };
  const ts = v => { if (v && typeof v === 'object') { if (v['.sv']) return Date.now(); const o = Array.isArray(v) ? [] : {}; for (const k in v) o[k] = ts(v[k]); return o; } return v; };
  const apply = (op, p, v) => { if (op === 'set') setP(p, v); else if (op === 'update') { for (const k in v) setP(p + '/' + k, v[k]); } else setP(p, null); notify(p); };
  ch.onmessage = e => { const m = e.data; if (m.t === 'op') apply(m.op, m.p, m.v); else if (m.t === 'hello') ch.postMessage({ t: 'store', s: store }); else if (m.t === 'store' && !Object.keys(store).length && m.s) { store = m.s; notify(''); } };
  ch.postMessage({ t: 'hello' });
  window.addEventListener('pagehide', () => { for (const p of disc) ch.postMessage({ t: 'op', op: 'remove', p }); });
  const write = (op, p, v) => { v = ts(v); apply(op, p, v); ch.postMessage({ t: 'op', op, p, v }); return Promise.resolve(); };
  return {
    uid, TS: { '.sv': 'timestamp' },
    get: p => Promise.resolve(clone(getP(p))),
    set: (p, v) => write('set', p, v), update: (p, v) => write('update', p, v), remove: p => write('remove', p),
    on: (p, cb) => { const s = { path: p, cb }; subs.push(s); setTimeout(() => cb(clone(getP(p)))); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }; },
    onDisconnectRemove: p => { disc.push(p); },
  };
}

async function fbNet() {
  if (!window.firebase) for (const m of ['app', 'auth', 'database']) await loadScript(`https://cdn.jsdelivr.net/npm/firebase@${FB_VER}/firebase-${m}-compat.js`);
  const fb = window.firebase, app = fb.apps.length ? fb.app() : fb.initializeApp(FB_CONFIG), auth = app.auth();
  if (EMU && !fb.emuOn) { fb.emuOn = 1; auth.useEmulator('http://127.0.0.1:9099'); app.database().useEmulator('127.0.0.1', 9000); }
  const prev = await new Promise(res => { const off = auth.onAuthStateChanged(u => { off(); res(u); }); });
  const user = prev || (await auth.signInAnonymously()).user;
  const db = app.database(), T = p => withTimeout(p, 10000);
  return {
    uid: user.uid, TS: fb.database.ServerValue.TIMESTAMP,
    get: async p => (await T(db.ref(p).get())).val(),
    set: (p, v) => T(db.ref(p).set(v)), update: (p, v) => T(db.ref(p).update(v)), remove: p => db.ref(p).remove(),
    on: (p, cb) => { const r = db.ref(p), h = sn => cb(sn.val()); r.on('value', h); return () => r.off('value', h); },
    onDisconnectRemove: p => { try { db.ref(p).onDisconnect().remove(); } catch (_) {} },
  };
}

let NETP = null;
const net = () => NETP || (NETP = (LOCAL ? new Promise(res => { const n = localNet(); setTimeout(() => res(n), 250); }) : withTimeout(fbNet(), 12000)).catch(e => { NETP = null; throw e; }));
window.BFNET = { allowed: ALLOWED, local: LOCAL, net };
})();
