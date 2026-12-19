import { api, setUnauthorizedHandler, errText } from './api.js';
import { el, clear, toast, spinner } from './ui.js';
import { createAutoRefresh } from './autorefresh.js';
import { createUndo } from './undo.js';
import { createPalette, createKeys, SHORTCUTS } from './palette.js';
import { dashboard } from './views/dashboard.js';
import { inbox } from './views/inbox.js';
import { players } from './views/players.js';
import { messages } from './views/messages.js';
import { gifts } from './views/gifts.js';
import { audit } from './views/audit.js';
import { animsView } from './views/anims.js';
import { devtools } from './views/devtools.js';
import { liveView } from './views/live.js';
import { command } from './views/command.js';

const VIEWS = { dashboard: ['ダッシュボード', dashboard], inbox: ['受信トレイ', inbox], players: ['プレイヤー', players], messages: ['メッセージ', messages], gifts: ['プレゼント', gifts], audit: ['監査ログ', audit], anims: ['アニメ図鑑', animsView], command: ['コマンドセンター', command], devtools: ['開発ツール', devtools], live: ['ライブ設定', liveView] };
const $ = (id) => document.getElementById(id);
let token = 0, newCount = 0;
const undoBar = el('div', { id: 'undo', hidden: true, role: 'status' });
document.body.append(undoBar);
const undo = createUndo({
  onShow(label) { undoBar.replaceChildren(el('span', { text: label }), el('button', { type: 'button', text: '元に戻す', onclick: () => undo.undo() })); undoBar.className = 'anim-snackbar-up'; undoBar.hidden = false; },
  onHide() { undoBar.hidden = true; },
});

function parse() { const [name, ...rest] = location.hash.replace(/^#\/?/, '').split('/'); return { name: VIEWS[name] ? name : 'dashboard', arg: rest.join('/') || null }; }
const setBadge = () => { const a = document.querySelector('#nav a[href="#/inbox"]'); if (a) { a.querySelector('.badge')?.remove(); if (newCount) a.append(el('span', { class: 'badge anim-badge-pop', text: String(newCount) })); } document.title = (newCount ? `(${newCount}) ` : '') + 'NIGHTFALL 管理サイト'; };
async function refreshBadge() { const s = await api('GET', '/stats'); if (s.ok) { const changed = s.newReports !== newCount; newCount = s.newReports; setBadge(); if (changed) document.querySelector('#nav .badge')?.classList.add('anim-badge-bounce'); } }
async function render() {
  undo.flush();
  const { name, arg } = parse(), my = ++token;
  clear($('nav')).append(...Object.entries(VIEWS).map(([k, [label]]) => el('a', { href: `#/${k}`, class: k === name ? 'on' : '', text: label })));
  setBadge();
  const view = clear($('view')); view.className = 'anim-page-fade';
  try { await VIEWS[name][1](view, arg, () => my === token, { undo }); } catch (e) { view.append(el('p', { class: 'msg', text: '表示に失敗しました: ' + e.message })); }
  refreshBadge();
}
function showLogin() { auto.stop(); $('app').hidden = true; $('login').hidden = false; $('pw').value = ''; $('pw').focus(); }
const auto = createAutoRefresh({ tick: async () => { await refreshBadge(); await $('view').__refresh?.(); } });
async function showApp() { $('login').hidden = true; $('app').hidden = false; auto.start(); await render(); }

setUnauthorizedHandler(showLogin);
$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('loginMsg').textContent = '';
  const r = await api('POST', '/login', { password: $('pw').value });
  if (r.ok) showApp(); else $('loginMsg').textContent = errText(r);
});
$('logout').addEventListener('click', async () => { await api('POST', '/logout'); showLogin(); });
window.addEventListener('hashchange', () => { if (!$('app').hidden) render(); });
(async () => { const r = await api('GET', '/session'); r.ok ? showApp() : showLogin(); })();
// コマンドパレットとショートカット
const go = (v) => { location.hash = `#/${v}`; };
const palette = createPalette({ el, getCommands: () => [
  ...Object.entries(VIEWS).map(([k, [t]]) => ({ label: `${t}を開く`, hint: k, run: () => go(k) })),
  { label: '新着の報告だけ見る', hint: 'inbox new', run: () => { go('inbox'); } },
  { label: 'ショートカット一覧', hint: 'help ?', run: () => toast(SHORTCUTS.map(([k, d]) => `${k}: ${d}`).join(' / ')) },
  { label: '今すぐ更新', hint: 'refresh', run: () => auto._fire() },
  { label: 'ログアウト', hint: 'logout', run: () => $('logout').click() },
] });
const keys = createKeys({ go, openPalette: () => $('app').hidden || palette.open(), focusSearch: () => document.querySelector('[data-search]')?.focus(), help: () => palette.open('ショートカット') });
document.addEventListener('keydown', (e) => { if (!$('app').hidden) keys(e); });
$('paletteBtn').addEventListener('click', () => palette.open());
export { toast, spinner };
