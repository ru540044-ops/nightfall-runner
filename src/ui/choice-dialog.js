import { bus } from '../core/events.js';
import { CHOICES, optionAvailability } from '../story/choices.js';
import { pause, resume, h } from './pause.js';

// 選択ダイアログ: story:choice で開き、選択すると story:choose を送って再開する
export function createChoiceDialog(engine) {
  const root = document.getElementById('scr-choice');
  bus.on('story:choice', ({ id }) => {
    const def = CHOICES[id]; if (!def) return;
    pause();
    root.replaceChildren();
    const box = h('div', 'dlg'); box.append(h('div', 'label', 'DECISION'), h('h2', 'dlg__t', def.title), h('p', 'dlg__p', def.prompt));
    for (const o of def.options) {
      const av = optionAvailability(id, o.id, engine.state), b = h('button', 'dlg__opt'); b.type = 'button';
      b.append(h('span', 'dlg__l', o.label), h('span', 'dlg__d', av === true ? o.desc : `🔒 ${av}`)); b.disabled = av !== true;
      b.addEventListener('click', () => { if (engine.choose(id, o.id)) { root.hidden = true; resume(); } });
      box.append(b);
    }
    root.append(box); root.hidden = false;
  });
}
