import { bus } from '../core/events.js';
import { game } from '../core/state.js';
import { settings } from '../core/settings.js';
import { input } from '../input/input-state.js';
import { createTutorialFlow } from '../core/tutorial-flow.js';
import { TUTORIAL_STEPS, TUTORIAL_DONE_TEXT } from '../config/tutorial.js';

// 初回チュートリアルのバナー。New Game で、ヒント ON かつ未完了の時だけ表示（CONTINUE では出さない）。スキップ可。
export function createTutorial(touch) {
  const root = document.getElementById('tutorial'), txt = document.getElementById('tut-text'), cnt = document.getElementById('tut-n');
  let doneT = 0;
  const flow = createTutorialFlow({
    steps: TUTORIAL_STEPS, bus, input,
    onStep: (s, i, n) => {
      if (!s) { root.hidden = true; return; }
      root.hidden = false; root.classList.remove('is-show'); void root.offsetWidth; root.classList.add('is-show');
      cnt.textContent = `${i + 1}/${n}`; txt.textContent = touch ? s.touch : s.key;
    },
    onDone: (skipped) => {
      settings.set('tutorialDone', true);
      if (skipped) return;
      cnt.textContent = ''; txt.textContent = TUTORIAL_DONE_TEXT; root.hidden = false; clearTimeout(doneT); doneT = setTimeout(() => { root.hidden = true; }, 4500);
    },
  });
  document.getElementById('tut-skip').addEventListener('click', () => flow.skip());
  bus.on('start', ({ fresh } = {}) => { if (fresh && settings.get('hints') && !settings.get('tutorialDone')) flow.start(); });
  bus.on('settings:changed', ({ key, value }) => { if (flow.running && key === 'hints' && value === false) flow.skip(); });
  return { update(dt) { if (game.status === 'playing') flow.tick(dt); } };
}
