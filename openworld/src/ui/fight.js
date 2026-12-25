// けんかの画面: 体力・ねらいの印・弾の数・痛い時のふち（DOM）と、スマホの「殴る・蹴る・武器」
import { icon } from './touch.js';

export function createFightUi(root, btns) {
  const el = (cls, p = root, tag = 'div') => { const e = document.createElement(tag); e.className = cls; p.append(e); return e; }, aim = el('aimdot'), edge = el('gore'), over = el('dead'), hurt = el('ouch'), bar = el('hp'), fill = el('', bar, 'i'), gun = el('gun'), name = el('', gun, 'b'), ammo = el('', gun, 'span'); el('', over, 'b').textContent = 'やられた…'; edge.setAttribute('aria-hidden', 'true'); bar.setAttribute('role', 'meter'); bar.setAttribute('aria-label', '体力'); aim.setAttribute('aria-hidden', 'true'); let was = {}; const put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  const label = (id, t, ic) => { const b = btns[id]; b.querySelector('em').textContent = t; b.setAttribute('aria-label', t); b.querySelector('svg').outerHTML = icon(ic); };
  return {
    /** s = { on 使える, gun 銃, name, ammo '12 / 24', hp 0..100, aim 0 なし・1 ねらい中・2 人に合っている } */
    show(s) {
      put('on', !!s.on, (v) => { root.dataset.fight = v ? 'on' : 'off'; }); put('name', s.name, (v) => { name.textContent = v; gun.hidden = !v; }); put('ammo', s.ammo, (v) => { ammo.textContent = v; }); put('aim', s.aim, (v) => { aim.className = 'aimdot' + (v ? ' on' : '') + (v > 1 ? ' hit' : ''); }); put('blood', Math.round((s.blood || 0) * 20), (v) => { edge.style.opacity = v / 20; }); const h = Math.round(s.hp);
      put('hp', h, (v) => { bar.classList.toggle('on', v < 100); fill.style.transform = `scaleX(${v / 100})`; bar.setAttribute('aria-valuenow', v); fill.classList.toggle('low', v < 35); }); put('kind', s.cash ? 'cash' : s.gun ? 'gun' : s.name ? 'club' : 'fist', (v) => { label('hit', { cash: 'まく', gun: '撃つ', club: '振る', fist: '殴る' }[v], v === 'cash' ? 'cash' : v === 'gun' ? 'aimAt' : 'fist'); label('kick', v === 'cash' ? '金額' : '蹴る', v === 'cash' ? 'sum' : 'kick'); }); put('talk', !!s.talk, (v) => { gun.style.visibility = v ? 'hidden' : ''; }); put('short', !!s.short, (v) => gun.classList.toggle('short', v));
    },
    /** 自分が倒れた時の、赤暗い画面 */ dead(v) { over.classList.toggle('on', !!v); },
    /** 痛い時、画面のふちが光る */ flash() { hurt.classList.remove('on'); void hurt.offsetWidth; hurt.classList.add('on'); },
  };
}
