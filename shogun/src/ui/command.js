// 下の帯: 建てる・兵・号令。部隊を選ぶと命令のボタンが出る
import { el, button, costText } from './dom.js';
import { BUILD, HONJIN, UNIT } from '../core/config.js';
import { canPay } from '../world/build.js';
import { squadCap } from '../play/army.js';

export function createCommand(root, act) {
  const dock = el('div', 'dock', null, root);
  const hint = el('div', 'hint', '', dock);
  const sub = el('div', 'row sub', null, dock);
  const main = el('div', 'row', null, dock);
  const tabs = {};
  let tab = null, key = '';
  const open = (name) => { tab = tab === name ? null : name; act.tool(null); key = ''; };
  tabs.build = button(main, '建てる', () => open('build'));
  tabs.army = button(main, '兵', () => open('army'));
  button(main, '総突撃', () => act.all('charge'), 'red');
  button(main, '全員もどれ', () => act.all('back'));

  function fill(s, tool, sel) {
    sub.textContent = '';
    if (tab === 'build') {
      const next = HONJIN[s.level + 1];
      if (next) button(sub, `${next.name}にする\n${costText(next.cost)}`, act.upgrade, 'gold').disabled = !canPay(s, next.cost);
      for (const [type, d] of Object.entries(BUILD)) {
        const b = button(sub, `${d.name}\n${costText(d.cost)}`, () => { act.tool(tool === type ? null : type); key = ''; }, tool === type ? 'on' : '');
        b.setAttribute('aria-pressed', String(tool === type));
        if (!canPay(s, d.cost)) b.classList.add('poor');
      }
    } else if (tab === 'army') {
      for (const [kind, d] of Object.entries(UNIT)) button(sub, `${d.name}を雇う\n${costText(d.cost)}`, () => { act.recruit(kind); key = ''; }, canPay(s, d.cost) ? '' : 'poor');
      s.units.forEach((u, i) => button(sub, `${i + 1}番 ${UNIT[u.kind].name}\n${u.officer || (u.cmd === 'charge' ? '突撃中' : '守り')}`, () => { act.select(u.id); key = ''; }, sel === u.id ? 'on' : ''));
    } else if (sel) {
      button(sub, '突撃', () => act.command('charge'), 'red');
      button(sub, 'ここを守れ', () => act.command('hold'));
      button(sub, '選びをやめる', () => act.select(null));
    }
  }
  return {
    update(s, tool, sel) {
      const picked = s.units.find((u) => u.id === sel);
      const k = [tab, tool, sel, s.level, s.units.map((u) => u.id + u.cmd + u.officer).join(), JSON.stringify(Object.values(s.res).map((v) => Math.floor(v / 2)))].join('|');
      if (k !== key) { key = k; fill(s, tool, picked ? sel : null); }
      for (const [name, b] of Object.entries(tabs)) { b.classList.toggle('on', tab === name); b.setAttribute('aria-pressed', String(tab === name)); }
      hint.textContent = tool ? `${BUILD[tool].name}: 地面をタップして建てる（もう一度ボタンでやめる）`
        : picked ? `${UNIT[picked.kind].name}: 行きたい場所か、敵をタップ`
          : tab === 'army' ? `部隊 ${s.units.length}/${squadCap(s)}（兵舎 1 つで 2 部隊）`
            : `森や岩山をタップ → 村人が取りに行く（手が空き ${s.workers.filter((w) => w.mode === 'idle').length}人）`;
    },
    reset() { tab = null; key = ''; },
  };
}
