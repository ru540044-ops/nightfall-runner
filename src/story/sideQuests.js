// サイド依頼。メイン進行の合間に日記(Journal)から受注できる（同時受注は最大3）。
// { id, title, giver, desc, unlock(state), objectives[], reward:{hp,bio,perk,log,radio} }
import { SIDE_EXTRA } from './sideQuests-extra.js';
const ch = (n) => (s) => s.chapter >= n;
const uv = (id, title, desc, n) => ({ id, title, giver: 'KANA', desc, unlock: ch(n), objectives: [{ id: 'on', type: 'interact', target: id, text: title }], reward: { bio: 25, radio: 'uv.on' } });

export const SIDE_QUESTS = {
  supply_roof: {
    id: 'supply_roof', title: '屋上の補給箱を回収', giver: 'KANA', desc: '屋上に落ちた補給箱を3つ集める。中身は医薬品と食料。', unlock: ch(2),
    objectives: [{ id: 'c', type: 'collectSet', items: ['sup_1', 'sup_2', 'sup_3'], text: '補給箱を3つ回収する' }], reward: { hp: 20, bio: 30, radio: 'side.supply.done' },
  },
  uv_a: uv('uv_a', 'UV発電機A（路地西）を復旧', '路地の西側にある発電機を再起動する。', 2),
  uv_b: uv('uv_b', 'UV発電機B（屋上）を復旧', '西側の屋上にある発電機を再起動する。', 2),
  uv_c: uv('uv_c', 'UV発電機C（屋上）を復旧', '北側の屋上にある発電機を再起動する。', 3),
  uv_d: uv('uv_d', 'UV発電機D（路地東）を復旧', '路地の東側にある発電機を再起動する。', 3),
  runner_cull: {
    id: 'runner_cull', title: 'ランナー掃討', giver: 'MIRA', desc: '屋上を脅かす走る感染体を3体倒してほしい。', unlock: ch(2),
    objectives: [{ id: 'k', type: 'kill', enemy: 'runner', count: 3, text: 'ランナーを3体倒す' }], reward: { perk: { staminaRegen: 1.1 }, radio: 'side.runner.done' },
  },
  hunter_nest: {
    id: 'hunter_nest', title: 'ハンターの巣', giver: 'GEN', desc: '夜に現れるナイトハンターを1体仕留めろ。', unlock: ch(3),
    objectives: [{ id: 'k', type: 'kill', enemy: 'hunter', count: 1, text: 'ナイトハンターを1体倒す' }], reward: { perk: { meleeDmg: 1.1 }, radio: 'side.hunter.done' },
  },
  night_watch: {
    id: 'night_watch', title: '夜警', giver: 'KANA', desc: '夜を1度、生きて越える。それだけでいい。', unlock: ch(2),
    objectives: [{ id: 'n', type: 'surviveNight', text: '夜を越える' }], reward: { perk: { bioDrain: 0.95 }, radio: 'side.night.done' },
  },
  lost_child: {
    id: 'lost_child', title: '行方不明の子を探せ', giver: 'MIRA', desc: '少女ミナが路地へ降りたまま戻らない。', unlock: ch(3),
    objectives: [{ id: 'p', type: 'reachPoint', point: 'child_spot', r: 4, text: 'ミナの足取りを追う（路地東）' }, { id: 'l', type: 'findLog', log: 'dia_child', text: '残された日記を探す' }],
    reward: { hp: 15, log: 'dia_drawing', radio: 'side.child.done' },
  },
  tower_relay: {
    id: 'tower_relay', title: '通信塔の中継復旧', giver: 'KANA', desc: '東の屋上の中継器を動かし、塔の録音を聴く。', unlock: ch(4),
    objectives: [{ id: 'd', type: 'interact', target: 'relay_tower', text: '東屋上の中継器を操作する' }, { id: 'l', type: 'findLog', log: 'rad_tower', text: '塔の録音を聴く' }], reward: { bio: 20, radio: 'side.tower.done' },
  },
  sky_cargo: {
    id: 'sky_cargo', title: 'ミラの荷物（スカイ専用）', giver: 'MIRA', desc: '空の仲間へ届ける補給箱を2つ集める。', unlock: (s) => s.chapter >= 3 && s.flags.faction === 'sky',
    objectives: [{ id: 'c', type: 'collectSet', items: ['sup_4', 'sup_5'], text: '補給箱を2つ回収する' }], reward: { perk: { bioDrain: 0.95 }, radio: 'side.sky.done' },
  },
  iron_patrol: {
    id: 'iron_patrol', title: '前哨の巡回（ヴァンガード専用）', giver: 'GEN', desc: '前哨の周りの感染体を5体排除せよ。', unlock: (s) => s.chapter >= 3 && s.flags.faction === 'iron',
    objectives: [{ id: 'k', type: 'kill', enemy: 'any', count: 5, text: '感染体を5体倒す' }], reward: { hp: 20, radio: 'side.iron.done' },
  },
  ...SIDE_EXTRA,
};
