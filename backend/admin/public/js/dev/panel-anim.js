// 攻撃アニメ図鑑（120 種を再生して確認）と、欠損表現・縄の操作
import { el } from '../ui.js';
import { btn, row, grid, numInput } from './kit.js';

const CAT = { overhead: '振り下ろし', side: '横なぎ', thrust: '突き', spin: '回転', combo: '連続技', heavy: '重い一撃', rapid: '素早い連打', special: '特殊' };
export function animPanel(ctx) {
  const say = ctx.say, send = (c) => ctx.send(c);
  const go = async (cmd) => { const r = await send(cmd); say(r.msg || (r.ok ? '完了' : '失敗'), !r.ok); return r; };
  const book = el('div', { class: 'dv-anims' }), count = el('p', { class: 'sub', text: 'ゲームにつなぐと、120 種が並びます。押すと、手元の武器でその動きを再生します。' });
  ctx.onHello((h) => {
    const list = h.anims || []; count.textContent = list.length ? `${list.length} 種。押すと、手元の武器でその動きを再生します（戦闘中の攻撃では、武器と連続技で自動で選ばれます）。` : 'このゲームには攻撃アニメの機能がありません。';
    const groups = {}; list.forEach((a, i) => { (groups[a.cat] = groups[a.cat] || []).push({ ...a, i }); });
    book.replaceChildren(...Object.keys(CAT).filter((k) => groups[k]).map((k) => el('div', { class: 'dv-animgrp' },
      el('h4', { text: `${CAT[k]}（${groups[k].length}）` }),
      el('div', { class: 'dv-animbtns' }, ...groups[k].map((a) => btn(`${a.i + 1}. ${a.name}`, () => go({ cmd: 'anim', index: a.i }), 'dv-anim'))))));
  });
  const mode = el('select', { 'aria-label': '欠損表現' }, ...[['normal', '標準（腕・頭が取れる）'], ['soft', '控えめ（怯むだけ）'], ['off', 'オフ']].map(([v, t]) => el('option', { value: v, text: t })));
  ctx.onHello((h) => { if (h.gore) mode.value = h.gore; });
  mode.addEventListener('change', () => go({ cmd: 'gore', mode: mode.value }));
  const n = numInput('縄の数', { min: 1, max: 20, step: 1, value: 5 });
  return { book: [count, book],
    rope: [row(mode), row(n, btn('縄を足す', () => go({ cmd: 'cheat', what: 'rope', value: Math.max(1, Math.min(20, +n.value || 1)) }), 'primary')),
      grid(btn('近くの敵を縛る（縄は使わない）', () => go({ cmd: 'bind' })))] };
}
