// コマンドセンター: 管理サイトの中でゲームを動かし、レベルと HP を操作する（管理サイトからのメッセージだけをゲームが受け付ける）
import { el } from '../ui.js';
import { row, btn } from '../dev/kit.js';
import { createSession } from '../dev/session.js';
import { lvhpPanel } from '../dev/panel-lvhp.js';

export async function command(view, _arg, alive) {
  const msg = el('p', { class: 'sub dv-msg', role: 'status' });
  const say = (t, err = false) => { msg.textContent = t; msg.className = `sub dv-msg${err ? ' err' : ''}`; };
  const holder = {}; const panel = lvhpPanel({ send: (c) => holder.s.send(c), say });
  const s = holder.s = createSession({ storeKey: 'nr-admin-game', alive, say, onState: panel.onState });
  s.urlIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') s.connect(); });
  view.append(
    el('h2', { text: 'コマンドセンター' }),
    el('p', { class: 'sub', text: 'この画面の中でゲームを動かし、レベルと HP を操作します。管理サイトから来たメッセージだけをゲームが受け付けます（他の人のゲームは操作できません）。' }),
    row(el('div', { class: 'grow' }, s.urlIn), btn('つなぎ直す', s.connect, 'primary'), btn('初期の URL に戻す', s.resetUrl), s.status),
    el('div', { class: 'dv-layout cc' }, el('div', {}, s.frameBox, el('p', { class: 'sub', text: 'ゲームの中をクリックして始めます。始めると、左の数字が動き出します。' })),
      el('div', { class: 'dv-side' }, msg, ...panel.body)),
  );
  s.connect();
}
