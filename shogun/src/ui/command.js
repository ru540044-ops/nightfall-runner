// 下の帯: 建てる・兵・号令。部隊を選ぶと命令のボタンが出る
import { el, button, costText } from './dom.js';
import { icon } from './icons.js';
import { BUILD, HONJIN, UNIT } from '../core/config.js';
import { canPay } from '../world/build.js';
import { squadCap } from '../play/army.js';
const HELP = { wall: '敵を足止め', fence: '安い壁', gate: '味方だけ通る', moat: '敵が遅くなる', tower: '矢を射る', farm: '米がふえる', barracks: '部隊 +2' };
export function createCommand(root, act, thumbs) {
  const dock = el('div', 'dock', null, root), hint = el('div', 'hint', '', dock), sub = el('div', 'row sub', null, dock), main = el('div', 'row main', null, dock), tabs = {};
  let tab = null, key = '';
  const open = (name) => { tab = tab === name ? null : name; act.tool(null); act.select(null); key = ''; };
  const big = (label, ico, fn, cls = '') => { const b = button(main, '', fn, `tab ${cls}`); icon(ico, b); el('span', '', label, b); return b; };
  tabs.build = big('建てる', 'build', () => open('build')); tabs.army = big('兵', 'army', () => open('army'));
  big('総突撃', 'charge', () => act.all('charge'), 'red'); big('城を守れ', 'home', () => act.all('back'));
  /** 絵つきの札。poor = 物資が足りない */
  function card(title, cost, note, img, fn, { on = false, poor = false, gold = false, type = '' } = {}) {
    const b = button(sub, '', fn, `cardbtn${on ? ' on' : ''}${poor ? ' poor' : ''}${gold ? ' gold' : ''}`);
    if (img) { const i = el('img', '', null, b); i.src = img; i.alt = ''; i.draggable = false; } else if (type === 'moat') icon('moat', b, 'ico pic');
    const t = el('span', 'txt', null, b); el('b', '', title, t); if (cost) el('span', 'cost', cost, t); if (note) el('span', 'note', note, t);
    b.setAttribute('aria-pressed', String(on));
    return b;
  }
  function fill(s, tool, unit) {
    const at = sub.scrollLeft; sub.textContent = '';
    if (unit) {
      const go = (label, ico, fn, cls) => { const b = button(sub, '', fn, `tab ${cls || ''}`); icon(ico, b); el('span', '', label, b); };
      go('突撃', 'charge', () => act.command({ cmd: 'charge' }), 'red'); if (s.camp) go('敵の陣へ', 'camp', () => act.command({ cmd: 'charge', goal: 'camp' }), 'red');
      go('ここを守れ', 'shield', () => act.command({ cmd: 'hold' })); go('やめる', 'close', () => act.select(null));
    } else if (tab === 'build') {
      const next = HONJIN[s.level + 1];
      if (next) card(`${next.name}にする`, costText(next.cost), '本陣を大きく', thumbs[`level${s.level + 1}`], act.upgrade, { gold: true, poor: !canPay(s, next.cost) });
      for (const [type, d] of Object.entries(BUILD)) card(d.name, costText(d.cost), HELP[type], thumbs[type], () => { act.tool(tool === type ? null : type); key = ''; }, { type, on: tool === type, poor: !canPay(s, d.cost) });
    } else if (tab === 'army') {
      for (const [kind, d] of Object.entries(UNIT)) card(`${d.name}を雇う`, costText(d.cost), `${d.men}人`, null, () => { act.recruit(kind); key = ''; }, { poor: !canPay(s, d.cost) || s.units.length >= squadCap(s), gold: true });
      s.units.forEach((u, i) => card(`${i + 1}番 ${UNIT[u.kind].name}`, u.officer || '', `${Math.ceil((u.hp / u.maxHp) * UNIT[u.kind].men)}人・${u.cmd === 'charge' ? '突撃中' : u.cmd === 'move' ? '移動中' : '守り'}`, null, () => { act.select(u.id, true); key = ''; }));
    }
    sub.scrollLeft = at;
  }
  return {
    update(s, tool, sel) {
      const unit = s.units.find((u) => u.id === sel);
      const k = [tab, tool, sel, s.level, !!s.camp, tab === 'army' ? s.units.map((u) => u.id + u.cmd + u.officer + Math.ceil((u.hp / u.maxHp) * 8)).join() : '', [...Object.values(BUILD), ...Object.values(UNIT), HONJIN[s.level + 1]].map((d) => (d ? +canPay(s, d.cost) : 2)).join('')].join('|');
      if (k !== key) { key = k; fill(s, tool, unit); }
      for (const [name, b] of Object.entries(tabs)) { b.classList.toggle('on', tab === name); b.setAttribute('aria-pressed', String(tab === name)); }
      const text = tool ? `${BUILD[tool].name}: 地面をタップして建てる` : unit ? `${UNIT[unit.kind].name}: 行き先か、敵をタップ` : tab === 'army' ? `部隊 ${s.units.length}/${squadCap(s)}（兵舎で増える）` : `森・岩山をタップ → 村人が集める（手が空き ${s.workers.filter((w) => w.mode === 'idle').length}人）`;
      if (hint.textContent !== text) hint.textContent = text;
    },
    reset() { tab = null; key = ''; },
  };
}
