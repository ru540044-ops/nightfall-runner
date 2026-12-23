// スマホとガレージ端末の画面（全画面パネル）。中身は「ブロックの表」から作る（文字は textContent のみ。HTML 文字列は使わない）。
// ボタンは 44px 以上、safe-area 対応、タッチはゲームへ渡さない、動きは使わない。開いている間はゲームを止める（呼び出し側が isOpen を見る）。
import { CHART_CSS, moneyBlock } from './phone-chart.js';
//   お金と株の部品（グラフ・銘柄の行・ボタンの並び）は phone-chart.js
//   ブロック: { t:'h', text } 見出し / { t:'p', text } 説明 / { t:'kv', k, v } 項目 / { t:'btn', id, label, sub, off } ボタン / { t:'item', text, acts:[{ id, label, off }] } 1 行 + ボタン
const CSS = `.nrPnl{position:fixed;left:0;right:0;top:0;height:100vh;height:100dvh;z-index:91;display:none;flex-direction:column;background:#04090ef5;color:#e6f3ff;font:14px/1.5 system-ui,sans-serif;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.nrPnl.on{display:flex}.nrHd{display:flex;align-items:center;gap:10px;padding:8px 14px;border-bottom:1px solid #5fe8ff66}.nrPnl h2{margin:0;font-size:16px;letter-spacing:.1em;flex:1}.nrPnl .chip{font:700 14px ui-monospace,Menlo,monospace;color:#ffe45e}
.nrTabs{display:flex;gap:6px;padding:6px 14px;overflow-x:auto;border-bottom:1px solid #5fe8ff33;-webkit-overflow-scrolling:touch}
.nrPnl button{min-height:44px;padding:0 12px;border:1px solid #5fe8ff88;border-radius:6px;background:#0b1118;color:#e6f3ff;font:600 13px system-ui,sans-serif;touch-action:manipulation}
.nrTabs button{flex:none;min-width:48px}.nrTabs button.on{background:#5fe8ff;color:#04121a}.nrPnl button[disabled]{opacity:.45}.nrPnl button.close{min-width:44px;border-color:#ffe45e88;color:#ffe45e}
.nrPnl .body{flex:1;overflow:auto;padding:10px 14px;-webkit-overflow-scrolling:touch}.nrPnl h3{margin:14px 0 6px;font-size:12px;letter-spacing:.14em;color:#5fe8ff}.nrPnl p{margin:6px 0;color:#9db4c4;font-size:12px}
.nrPnl p.lead{font-size:15px;line-height:1.7;color:#e6f3ff}.nrTabs[hidden]{display:none}
.nrPnl .kv{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #ffffff14}.nrPnl .kv b{color:#ffe45e;font-weight:600;text-align:right}
.nrPnl .big{display:block;width:100%;margin:8px 0;text-align:left;padding:8px 12px}.nrPnl .big small{display:block;color:#9db4c4;font-weight:400;font-size:11px}
.nrPnl .item{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #ffffff14}.nrPnl .item span{flex:1;min-width:0;overflow-wrap:anywhere}
.nrPhBtn{position:fixed;left:calc(50% - 150px);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);width:48px;height:44px;z-index:5;border:1px solid #5fe8ffcc;border-radius:6px;background:#06141ce6;color:#5fe8ff;font:700 18px/1 system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.nrPhBtn[hidden],.nrGrBtn[hidden],.nrLfBtn[hidden]{display:none}body.driving .nrPhBtn,body.building .nrPhBtn,body.housing .nrPhBtn{display:none}
.nrGrBtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 62px);min-width:150px;height:44px;z-index:5;border:1px solid #ffe45ecc;border-radius:6px;background:#1a1606e6;color:#ffe45e;font:700 14px system-ui,sans-serif;touch-action:manipulation}
.nrLfBtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 118px);min-width:170px;height:44px;z-index:5;border:1px solid #5fe8ffcc;border-radius:6px;background:#06141ce6;color:#5fe8ff;font:700 14px system-ui,sans-serif;touch-action:manipulation}`;

const EV = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'];
export function stopTouch(el) { const s = (e) => e.stopPropagation(); for (const ev of EV) el.addEventListener(ev, s); }

// 全画面パネル。render({ title, chip, tabs:[[id,label]], tab, blocks }) で描き直す。onTab(id) / onAct(id) は呼び出し側が受ける
export function createPanel({ doc, label, onTab, onAct, onClose }) {
  const el = doc.createElement('div'); el.className = 'nrPnl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', label);
  const h2 = doc.createElement('h2'), chip = doc.createElement('span'); chip.className = 'chip';
  const close = doc.createElement('button'); close.type = 'button'; close.className = 'close'; close.textContent = '閉じる';
  const head = doc.createElement('div'); head.className = 'nrHd'; head.append(h2, chip, close);
  // <header> と <nav> は使わない（元のゲームがその名前の部品を画面の左上や操作ボタンの場所に固定するため、文字とタブが重なる）
  const nav = doc.createElement('div'), body = doc.createElement('div'); body.className = 'body'; nav.className = 'nrTabs'; el.append(head, nav, body); doc.body.append(el); stopTouch(el);
  const txt = (tag, t, cls) => { const n = doc.createElement(tag); n.textContent = t; if (cls) n.className = cls; return n; };
  const btn = (b, cls) => { const x = doc.createElement('button'); x.type = 'button'; x.textContent = b.label; if (cls) x.className = cls; if (b.off) x.disabled = true; x.addEventListener('click', () => { if (!x.disabled) onAct(b.id); }); return x; };
  function render({ title, chip: c = '', tabs = [], tab, blocks = [] }) {
    const nx = nav.scrollLeft; h2.textContent = title; chip.textContent = c; nav.replaceChildren(); nav.hidden = !tabs.length;
    for (const [id, name] of tabs) { const x = txt('button', name); x.type = 'button'; if (id === tab) x.className = 'on'; x.addEventListener('click', () => onTab(id)); nav.append(x); }
    nav.scrollLeft = nx; const top = body.scrollTop; body.replaceChildren(); for (const b of blocks) put(body, b); body.scrollTop = top;
  }
  function put(body, b) {
    if (b.t === 'h') body.append(txt('h3', b.text)); else if (b.t === 'p') body.append(txt('p', b.text, b.lead ? 'lead' : ''));
    else if (b.t === 'kv') { const r = doc.createElement('div'); r.className = 'kv'; r.append(txt('span', b.k), txt('b', b.v)); body.append(r); }
    else if (b.t === 'btn') { const x = btn(b, 'big'); if (b.sub) x.append(txt('small', b.sub)); body.append(x); }
    else if (b.t === 'icons') { const r = doc.createElement('div'); r.className = 'nrIco'; for (const a of b.list) { const x = btn({ id: a.id, label: '' }), i = txt('i', a.icon); i.setAttribute('aria-hidden', 'true'); x.append(i, txt('span', a.label), txt('small', a.sub || '')); if (a.badge) x.append(txt('em', String(a.badge))); r.append(x); } body.append(r); }
    else if (b.t === 'cols') { const r = doc.createElement('div'); r.className = 'nrCols'; for (const list of b.cols) { const c = doc.createElement('div'); for (const x of list) put(c, x); r.append(c); } body.append(r); }
    else if (b.t === 'chart' || b.t === 'asset' || b.t === 'row') body.append(moneyBlock(doc, b, onAct));
    else if (b.t === 'item') { const r = doc.createElement('div'); r.className = 'item'; r.append(txt('span', b.text)); for (const a of b.acts || []) r.append(btn(a)); body.append(r); }
  }
  // 指を置いている間・送っている間は、裏からの描き直しを待たせる（押したボタンが消えたり、送りが止まったりしないように）
  let hold = false, moved = -1e9; const nowMs = () => (typeof performance === 'undefined' ? 0 : performance.now()), up = () => { hold = false; moved = nowMs(); };
  el.addEventListener('pointerdown', () => { hold = true; }); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); body.addEventListener('scroll', () => { moved = nowMs(); }, { passive: true });
  close.addEventListener('click', () => { hold = false; api.close(); onClose && onClose(); });
  const api = { el, render, top() { body.scrollTop = 0; }, get busy() { return hold || nowMs() - moved < 500; }, open() { el.classList.add('on'); }, close() { el.classList.remove('on'); }, get isOpen() { return el.classList.contains('on'); }, dispose() { el.remove(); } };
  return api;
}

// 📱ボタンと、ガレージ端末の近くに出るボタン
export function createPhoneUi({ doc, onOpen, onLift = () => {} }) {
  const css = doc.createElement('style'); css.textContent = CSS + CHART_CSS; doc.head.append(css);
  const mk = (cls, text, label) => { const b = doc.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.hidden = true; b.setAttribute('aria-label', label); doc.body.append(b); stopTouch(b); return b; };
  const phone = mk('nrPhBtn', '📱', 'スマホを開く'), garage = mk('nrGrBtn', '🚗 ガレージ端末', 'ガレージ端末を開く'), lift = mk('nrLfBtn', '🛗 エレベーター', 'エレベーターで別の階へ');
  phone.addEventListener('click', () => onOpen('phone')); garage.addEventListener('click', () => onOpen('garage')); lift.addEventListener('click', () => onLift());
  return { showPhone: (v) => { phone.hidden = !v; }, showGarage: (v) => { garage.hidden = !v; }, showLift: (v, text) => { lift.hidden = !v; if (v && text && lift.textContent !== text) lift.textContent = text; }, dispose() { phone.remove(); garage.remove(); lift.remove(); css.remove(); } };
}
