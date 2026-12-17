// 敵・ワープ・時間の操作
import { el } from '../ui.js';
import { btn, row, grid, numInput } from './kit.js';

export function worldPanel(ctx) {
  const say = ctx.say, send = (c) => ctx.send(c);
  const go = async (cmd) => { const r = await send(cmd); say(r.msg || (r.ok ? '完了' : '失敗'), !r.ok); return r; };
  const kind = el('select', { 'aria-label': '敵の種類' }), n = numInput('数', { min: 1, max: 10, step: 1, value: 3 });
  ctx.onHello((h) => { kind.replaceChildren(el('option', { value: 'lynel', text: 'lynel（ライネル）' }), ...h.types.filter((t) => t !== 'lynel').map((t) => el('option', { value: t, text: t }))); });
  const toggle = (label, cmd, key) => { const b = btn(`${label}: OFF`, async () => { const on = b.dataset.on !== '1'; const r = await go({ cmd, [key]: on }); if (r.ok) { b.dataset.on = on ? '1' : ''; b.textContent = `${label}: ${on ? 'ON' : 'OFF'}`; b.classList.toggle('primary', on); } }); return b; };
  const sites = el('div', { class: 'grid dv-grid' }); ctx.onHello((h) => { sites.replaceChildren(btn('地下へ降りる', () => go({ cmd: 'deep', on: true }), 'primary'), btn('地上へ戻る', () => go({ cmd: 'deep', on: false })), btn('スタート', () => go({ cmd: 'warp', to: 'start' })), btn('ライネルの近く', () => go({ cmd: 'warp', to: 'lynel' })), ...h.sites.map((s) => btn(s.name || s.id, () => go({ cmd: 'warp', to: s.id })))); });
  const x = numInput('X'), y = numInput('Y（空欄で現在+2）'), z = numInput('Z');
  const speed = el('select', { 'aria-label': 'ゲームの速度' }, ...[0.25, 0.5, 1, 1.5, 2, 3].map((v) => el('option', { value: v, text: `×${v}`, selected: v === 1 })));
  speed.addEventListener('change', () => go({ cmd: 'time', scale: +speed.value }));
  let paused = false; const pauseBtn = btn('一時停止', async () => { const r = await go({ cmd: 'time', paused: !paused }); if (r.ok) { paused = !paused; pauseBtn.textContent = paused ? '再開' : '一時停止'; pauseBtn.classList.toggle('primary', paused); } });
  ctx.actions.pause = () => pauseBtn.click(); ctx.actions.step = () => go({ cmd: 'time', step: true }); ctx.actions.clear = () => go({ cmd: 'clear' });
  ctx.actions.speed = (v) => { speed.value = String(v); speed.dispatchEvent(new Event('change')); };
  return { enemies: [row(kind, n, btn('出す', () => go({ cmd: 'spawn', kind: kind.value, n: +n.value }), 'primary')), grid(btn('敵を全部消す', ctx.actions.clear, 'danger'), toggle('敵の動き停止', 'ai', 'frozen'), toggle('当たり判定を表示', 'hitbox', 'on'))],
    warp: [sites, row(x, y, z, btn('座標へ', () => { if (x.value === '' || z.value === '') return say('X と Z を入れてください', true); go({ cmd: 'warp', x: +x.value, y: y.value === '' ? undefined : +y.value, z: +z.value }); }))],
    time: [row(speed, pauseBtn, btn('1 フレーム送り', ctx.actions.step))] };
}
