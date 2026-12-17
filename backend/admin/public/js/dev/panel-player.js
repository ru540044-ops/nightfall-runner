// プレイヤーとチート: Lv、ネジ、回復、武器、時刻、無敵
import { el } from '../ui.js';
import { btn, row, grid, numInput } from './kit.js';

export function playerPanel(ctx) {
  const say = ctx.say, send = (c) => ctx.send(c);
  const go = async (cmd) => { const r = await send(cmd); say(r.msg || (r.ok ? '完了' : '失敗'), !r.ok); return r; };
  const lv = numInput('Lv (1〜50)', { min: 1, max: 50, step: 1, value: 10 }), scr = numInput('ネジ', { step: 100, value: 1000 }), hour = numInput('時刻 0〜24', { min: 0, max: 24, step: 0.5, value: 22 });
  const weapon = el('select', { 'aria-label': '武器' }); ctx.onHello((h) => { weapon.replaceChildren(...h.tiers.map((t) => { const g = el('optgroup', { label: `${t.t} ${t.name}` }); t.list.forEach((k) => g.append(el('option', { value: k, text: k }))); return g; })); });
  const god = btn('無敵: OFF', async () => { const on = god.dataset.on !== '1'; const r = await go({ cmd: 'cheat', what: 'god', value: on }); if (r.ok) { god.dataset.on = on ? '1' : ''; god.textContent = `無敵: ${on ? 'ON' : 'OFF'}`; god.classList.toggle('primary', on); } }, '');
  ctx.actions.god = () => god.click(); ctx.actions.heal = () => go({ cmd: 'cheat', what: 'heal' });
  return [
    row(lv, btn('Lv を設定', () => go({ cmd: 'cheat', what: 'level', value: +lv.value }))),
    row(scr, btn('ネジを加える', () => go({ cmd: 'cheat', what: 'screws', value: +scr.value }))),
    grid(btn('全回復（HP・スタミナ）', ctx.actions.heal, 'primary'), god, btn('強い武器で持ち物を埋める', () => go({ cmd: 'cheat', what: 'weaponAll' }))),
    row(weapon, btn('この武器を入れる', () => weapon.value && go({ cmd: 'cheat', what: 'weapon', value: weapon.value }))),
    row(hour, btn('時刻を設定', () => go({ cmd: 'cheat', what: 'hour', value: +hour.value })), btn('朝', () => go({ cmd: 'cheat', what: 'hour', value: 9 })), btn('夜', () => go({ cmd: 'cheat', what: 'hour', value: 23 })), btn('自動', () => go({ cmd: 'cheat', what: 'hour', value: -1 }))),
  ];
}
