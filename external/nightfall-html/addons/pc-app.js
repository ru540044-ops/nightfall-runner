// パソコンの画面: アイコンが並ぶ 1 枚の画面。手に持ったパソコン・スマホの「PC」・（後で）家の机の、どこから開いても同じ。開いている間はゲームを止める。
import { createPanel } from './phone-ui.js';
import { createBankUi } from './phone-bank.js';
import { createMoneyUi } from './phone-money.js';
import { toward } from './phone-logic.js';
import { fmt } from './yen-core.js';

export const APPS = [['bank', '🏦', '銀行'], ['stock', '📈', '株'], ['money', '💱', 'お金'], ['ruin', '🧟', '跡地'], ['mail', '✉️', 'メール'], ['ai', '🤖', 'AI'], ['map', '🗺', '地図']];
export const PC_CSS = `.nrPc{background:#070b14f7}.nrPc .nrHd{background:#101a2c}.nrIco{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:12px;padding:8px 0}
.nrPnl .nrIco button{position:relative;min-height:96px;padding:8px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:#121d30;border-color:#5fe8ff44;border-radius:14px;font-size:13px}.nrIco i{font:normal 34px/1 system-ui,sans-serif}.nrIco small{color:#9db4c4;font-weight:400;font-size:11px}
.nrIco em{position:absolute;top:6px;right:6px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#ff5a4a;color:#1a0503;font:700 12px/22px system-ui,sans-serif;text-align:center}`;

/** 跡地の一覧（近い順） */
export function ruinBlocks(list, at) {
  const rows = list.map((r) => ({ ...r, ...toward(at, r) })).sort((a, b) => a.dist - b.dist), done = rows.filter((r) => r.stage).length, WORD = ['', '避難所', '住まい', '町'];
  return [{ t: 'kv', k: '取り返した跡地', v: `${done} / ${rows.length}` }, { t: 'p', text: 'ゾンビを決まった数だけ倒すと、最後に巣の主が出ます。主を倒すと人が住み、毎日の家賃が銀行に入ります。' }, ...rows.map((r) => ({ t: 'kv', k: `${r.stage ? '🏘' : '🧟'} ${r.name}`, v: `${r.stage ? `${WORD[r.stage]}・${r.pop} 人` : r.phase === 'big' ? '巣の主だけ' : `残り ${r.left}`}　${r.dist} m・${r.dir}` }))];
}
export function createPc({ G, home, bank, money, mail, ruin = () => null, ai = () => null, doc, onClose = () => {} }) {
  let app = null, letter = null; const root = doc.documentElement, css = doc.createElement('style'); css.textContent = PC_CSS; doc.head.append(css);
  const panel = createPanel({ doc, label: 'パソコン', onTab: (id) => show(id), onAct: (id) => { act(id); if (panel.isOpen) paint(); }, onClose }); panel.el.classList.add('nrPc'); G.onPause(() => panel.isOpen);
  const size = { width: () => (root.clientWidth || 390) - 28, height: () => (root.clientHeight < 480 ? 130 : 170) }, safe = createBankUi({ bank, yen: home.yen }), cash = createMoneyUi({ money, yen: home.yen, ...size });
  let late = false; const fresh = () => { late = false; if (!panel.isOpen || (app !== 'money' && app !== 'stock')) return; if (panel.busy) { late = true; setTimeout(() => late && fresh(), 600); } else paint(); }; money.onTick(fresh);
  const sub = { bank: () => fmt(bank.balance), stock: () => `${money.wallet.stocks().length} 社`, money: () => fmt(home.yen.balance), ruin: () => { const R = ruin(); return R ? `${R.core.taken().length} / ${R.core.total}` : ''; }, mail: () => (mail.unread ? `未読 ${mail.unread}` : '未読なし'), ai: () => { const A = ai(); return A ? `段階 ${A.stage} / 5` : ''; }, map: () => '街の地図' };
  const badge = (id) => (id === 'mail' ? mail.unread : id === 'bank' && bank.crew() ? '!' : id === 'ai' && ai() ? ai().ready : 0);
  function mails() {
    if (letter != null) { const m = mail.open(letter); if (m) return [{ t: 'row', acts: [{ id: 'x:back', label: '← メールの一覧へ' }] }, { t: 'h', text: m.title }, { t: 'kv', k: '差出人', v: m.from }, { t: 'p', text: m.text, lead: 1 }]; letter = null; }
    const l = mail.list(); return [...(l.length ? l.map((m) => ({ t: 'btn', id: `x:mail.${m.id}`, label: `${m.read ? '' : '● '}${m.title}`, sub: m.from })) : [{ t: 'p', text: 'メールはありません。' }]), { t: 'btn', id: 'x:clean', label: '読んだメールを消す', off: !l.some((m) => m.read) }];
  }
  function blocks() {
    if (!app) return [{ t: 'icons', list: APPS.map(([id, icon, label]) => ({ id: `x:app.${id}`, icon, label, sub: sub[id](), badge: badge(id) })) }, { t: 'p', text: '持ち替えで「ノートパソコン」を選ぶと、手に持てます。📱 の「PC」からも、いつでも開けます。' }];
    if (app === 'bank') return safe.blocks(); if (app === 'mail') return mails(); if (app === 'ai') return ai() ? ai().ui.blocks() : [{ t: 'p', text: 'AI は、まだ起動していません。' }]; if (app === 'ruin') { const R = ruin(); return R ? ruinBlocks(R.list(), G.player.p) : [{ t: 'p', text: '跡地の情報がありません。' }]; } return cash.blocks(app);
  }
  function paint() { panel.render({ title: '💻 パソコン', chip: fmt(home.yen.balance), tabs: app ? [['top', '⌂ 最初の画面'], ...APPS.map(([id, , label]) => [id, label])] : [], tab: app, blocks: blocks() }); }
  function show(id) { letter = null; safe.home(); if (ai()) ai().ui.home(); if (id === 'money' || id === 'stock') cash.home(id); if (id === 'map') { panel.close(); doc.defaultView.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' })); return; } app = id === 'top' ? null : id; paint(); panel.top(); }
  doc.addEventListener('keydown', (e) => { if (panel.isOpen && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); panel.close(); onClose(); } }, true);
  function act(id) {
    const k = id[0], v = id.slice(2); if (k === 'b') safe.act(v); else if (k === 'a') { if (ai()) ai().ui.act(v); } else if (k === 'm') { const c = cash.act(v); if (c.top) panel.top(); if (c.close) panel.close(); }
    else if (v.startsWith('app.')) show(v.slice(4)); else if (v === 'back') letter = null; else if (v === 'clean') mail.clear(); else if (v.startsWith('mail.')) { letter = Number(v.slice(5)); panel.top(); }
  }
  return {
    open(id = null) { app = APPS.some((a) => a[0] === id) ? id : null; letter = null; safe.home(); if (app === 'money' || app === 'stock') cash.home(app); paint(); panel.open(); panel.top(); }, close() { panel.close(); }, get isOpen() { return panel.isOpen; }, get app() { return app; },
    /** 手に持っている時の、小さな画面に出す物 */
    lines: () => APPS.map(([id, icon, label]) => ({ icon, label, badge: badge(id) })), dispose() { panel.dispose(); css.remove(); },
  };
}
