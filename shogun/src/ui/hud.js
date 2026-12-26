// 上の帯（資源・次の攻め・一時停止）と、お知らせ
import { el, button, RES_NAMES } from './dom.js';
import { WAVE, HONJIN } from '../core/config.js';
import { isTotal } from '../play/enemies.js';
export function createHud(root, { onPause, onHelp }) {
  const top = el('div', 'hud', null, root);
  const res = el('div', 'res', null, top);
  const cells = Object.fromEntries(Object.entries(RES_NAMES).map(([k, name]) => {
    const c = el('div', `cell ${k}`, null, res);
    el('span', 'k', name, c);
    return [k, el('b', 'v', '0', c)];
  }));
  const info = el('div', 'info', '', top);
  const tools = el('div', 'tools', null, top);
  const pause = button(tools, '止める', onPause);
  button(tools, '遊び方', onHelp);
  const toast = el('div', 'toast', '', root);
  toast.setAttribute('role', 'status');
  let timer = 0;
  return {
    say(text, cls = '') { toast.textContent = text; toast.className = `toast on ${cls}`; clearTimeout(timer); timer = setTimeout(() => { toast.className = 'toast'; }, 3200); },
    update(s, paused) {
      for (const [k, e] of Object.entries(cells)) e.textContent = Math.floor(s.res[k]);
      const next = s.wave.n + 1, big = isTotal(next), sec = Math.max(0, Math.ceil(s.wave.timer));
      info.textContent = `${HONJIN[s.level].name} ・ 威信 ${s.renown} ・ ${big ? '総攻撃' : '攻め'}まで ${sec}秒`;
      info.classList.toggle('alarm', big && s.wave.timer <= WAVE.warn);
      pause.textContent = paused ? '再開' : '止める';
      pause.setAttribute('aria-pressed', String(paused));
    },
  };
}
