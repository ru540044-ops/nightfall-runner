import { api, setUnauthorizedHandler, errText } from './api.js';
import { el, clear, toast } from './ui.js';
import { dashboard } from './views/dashboard.js';
import { inbox } from './views/inbox.js';
import { players } from './views/players.js';
import { messages } from './views/messages.js';
import { gifts } from './views/gifts.js';
import { audit } from './views/audit.js';

const VIEWS = { dashboard: ['ダッシュボード', dashboard], inbox: ['受信トレイ', inbox], players: ['プレイヤー', players], messages: ['メッセージ', messages], gifts: ['プレゼント', gifts], audit: ['監査ログ', audit] };
const $ = (id) => document.getElementById(id);
let token = 0;

function parse() { const [name, ...rest] = location.hash.replace(/^#\/?/, '').split('/'); return { name: VIEWS[name] ? name : 'dashboard', arg: rest.join('/') || null }; }
async function render() {
  const { name, arg } = parse(), my = ++token;
  clear($('nav')).append(...Object.entries(VIEWS).map(([k, [label]]) => el('a', { href: `#/${k}`, class: k === name ? 'on' : '', text: label })));
  const view = clear($('view'));
  try { await VIEWS[name][1](view, arg, () => my === token); } catch (e) { view.append(el('p', { class: 'msg', text: '表示に失敗しました: ' + e.message })); }
}
function showLogin() { $('app').hidden = true; $('login').hidden = false; $('pw').value = ''; $('pw').focus(); }
async function showApp() { $('login').hidden = true; $('app').hidden = false; await render(); }

setUnauthorizedHandler(showLogin);
$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('loginMsg').textContent = '';
  const r = await api('POST', '/login', { password: $('pw').value });
  if (r.ok) showApp(); else $('loginMsg').textContent = errText(r);
});
$('logout').addEventListener('click', async () => { await api('POST', '/logout'); showLogin(); });
window.addEventListener('hashchange', () => { if (!$('app').hidden) render(); });
(async () => { const r = await api('GET', '/session'); r.ok ? showApp() : showLogin(); })();
export { toast };
