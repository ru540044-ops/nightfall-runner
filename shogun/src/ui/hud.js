// 上の帯（資源・次の攻め・敵の数）と、お知らせ
import { el, button, RES_NAMES } from './dom.js';
import { icon, ICON } from './icons.js';
import { WAVE, HONJIN } from '../core/config.js';
import { isTotal, foeMen } from '../play/enemies.js';
export function createHud(root, { onPause, onHelp }) {
  const top = el('div', 'hud', null, root), res = el('div', 'res', null, top);
  const cells = Object.fromEntries(Object.entries(RES_NAMES).map(([k, name]) => { const c = el('div', `cell ${k}`, null, res); icon(k, c); el('span', 'sr', name, c); return [k, el('b', '', '0', c)]; }));
  const plus = Object.fromEntries(Object.keys(RES_NAMES).map((k) => [k, { e: el('i', 'plus', '', cells[k].parentNode), n: 0, t: 0 }]));
  const threat = el('div', 'threat', null, top), label = el('span', 'label', '', threat), bar = el('i', 'fill', null, el('span', 'track', null, threat)), foes = el('span', 'foes', '', threat);
  const tools = el('div', 'tools', null, top), pause = button(tools, '', onPause, 'icon'), help = button(tools, '', onHelp, 'icon');
  icon('help', help); help.setAttribute('aria-label', '遊び方');
  const toast = el('div', 'toast', '', root); toast.setAttribute('role', 'status');
  let timer = 0, was = null;
  return {
    /** 倒した敵から奪った物資は、資源の数字の下に小さく「+4」と出す（続けて奪うと足していく） */
    gain(got) { for (const [k, v] of Object.entries(got)) { const p = plus[k]; p.n += v; p.e.textContent = `+${p.n}`; p.e.classList.add('on'); clearTimeout(p.t); p.t = setTimeout(() => { p.n = 0; p.e.classList.remove('on'); }, 2200); } },
    say(text, cls = '') { toast.textContent = text; toast.className = `toast on ${cls}`; clearTimeout(timer); timer = setTimeout(() => { toast.className = 'toast'; }, cls === 'big' ? 4200 : 3000); },
    update(s, paused) {
      for (const [k, e] of Object.entries(cells)) { const v = String(Math.floor(s.res[k])); if (e.textContent !== v) e.textContent = v; }
      const big = isTotal(s.wave.n + 1), sec = Math.max(0, Math.ceil(s.wave.timer)), text = s.wave.total ? '総攻撃を受けている！' : `${big ? '総攻撃' : '敵の攻め'}まで ${sec}秒`;
      if (label.textContent !== text) label.textContent = text;
      bar.style.transform = `scaleX(${s.wave.total ? 1 : Math.min(1, Math.max(0, 1 - s.wave.timer / WAVE.gap))})`;
      threat.classList.toggle('alarm', s.wave.total || (big && s.wave.timer <= WAVE.warn));
      const f = `${HONJIN[s.level].name}・威信${s.renown}・敵 ${foeMen(s)}人`; if (foes.textContent !== f) foes.textContent = f;
      if (was !== paused) { was = paused; pause.innerHTML = paused ? ICON.play : ICON.pause; pause.setAttribute('aria-label', paused ? '再開' : '止める'); pause.classList.toggle('on', paused); }
    },
  };
}
