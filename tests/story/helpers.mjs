import { createBus } from '../../src/core/events.js';
import { createStoryEngine } from '../../src/story/engine.js';
import { CHAPTERS } from '../../src/story/chapters.js';
import { SIDE_QUESTS } from '../../src/story/sideQuests.js';
import { LOGS } from '../../src/story/logs.js';
import { createSaveStore } from '../../src/story/save.js';
import { locate } from '../../src/world/story-layout.js';

export function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
export function setup(storage = fakeStorage()) {
  const bus = createBus(), log = [];
  for (const n of ['story:chapter', 'story:ending', 'story:choice', 'story:radio', 'story:sideDone', 'story:perks', 'story:log', 'story:sideOffer', 'story:uv'])
    bus.on(n, (d) => log.push([n, d]));
  const store = createSaveStore(storage);
  const story = createStoryEngine({ bus, chapters: CHAPTERS, sides: SIDE_QUESTS, logs: LOGS, locate, store });
  return { bus, story, log, storage, store, st: () => story.state };
}
const at = (name) => ({ pos: locate(name), zone: -1 });
export const stand = (s, name, zone = -1) => s.story.update(0.016, { pos: locate(name), zone });
// 第5章の防衛戦を最短で終える（夜の間に各波の撃破数を満たす）
export function defend(s) {
  s.bus.emit('phase', { phase: 'night' });
  for (let i = 0; i < 80 && s.story.snapshot().objective?.text.includes('防衛'); i++) { s.story.update(2, { pos: locate('defend_pt'), zone: -1, night: true }); for (let k = 0; k < 8; k++) s.bus.emit('enemy:killed', { type: 'biter' }); }
  s.bus.emit('phase', { phase: 'day' });
}
// 第N章の開始まで最短で進める（target=7 は第6章の最終選択が開いた状態）（選択肢は opts で指定）
export function advanceTo(s, target, opts = {}) {
  const { bus, story } = s, o = { faction: 'sky', jin: 'spare', kana: 'save', ...opts };
  const steps = {
    1() { for (let i = 0; i < 3; i++) bus.emit('pickup', { index: i }); bus.emit('safe:enter', { zone: 0 }); bus.emit('phase', { phase: 'night' }); bus.emit('phase', { phase: 'day' }); },
    2() { stand(s, 'bridge_mid'); stand(s, 'sky_gate'); bus.emit('interact', { id: 'npc_mira', kind: 'talk' }); for (let i = 0; i < 3; i++) bus.emit('enemy:killed', { type: 'biter' }); },
    3() { bus.emit('interact', { id: 'npc_gen', kind: 'talk' }); bus.emit('interact', { id: 'uv_a', kind: 'uv' }); if (o.gens) for (const id of ['uv_b', 'uv_c', 'uv_d'].slice(0, o.gens - 1)) bus.emit('interact', { id, kind: 'uv' }); story.choose('faction', o.faction); },
    4() { bus.emit('log:found', { id: 'res_saka_1' }); if (o.faction === 'sky') bus.emit('interact', { id: 'npc_mira', kind: 'talk' }); else if (o.faction === 'iron') bus.emit('interact', { id: 'npc_gen', kind: 'talk' }); else for (const id of ['uv_b']) bus.emit('interact', { id, kind: 'uv' }); story.update(0.016, { pos: [0, 0, 0], zone: -1, escort: { arrived: true } }); bus.emit('interact', { id: 'npc_jin', kind: 'talk' }); story.choose('jin', o.jin); },
    5() { defend(s); bus.emit('phase', { phase: 'night' }); bus.emit('phase', { phase: 'day' }); story.choose('kana', o.kana); if (o.kana === 'save') stand(s, 'kana_spot'); else bus.emit('interact', { id: 'npc_saka', kind: 'talk' }); },
    6() { bus.emit('safe:enter', { zone: 2 }); for (let i = 0; i < 20; i++) story.update(1, { pos: [38, 20, -30], zone: 2 }); bus.emit('enemy:killed', { type: 'boss' }); },
  };
  for (let c = story.state.chapter; c < target; c++) steps[c]();
}
