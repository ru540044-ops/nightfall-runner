// サイド依頼（追加分 8 件）。形式は sideQuests.js と同じ。reward: { hp, bio, perk, log, radio }
const ch = (n) => (s) => s.chapter >= n;
const fac = (n, f) => (s) => s.chapter >= n && s.flags.faction === f;

export const SIDE_EXTRA = {
  biter_cull: {
    id: 'biter_cull', title: 'バイター一掃', giver: 'MIRA', desc: '屋上に徘徊するバイターを6体倒して、安全な通り道を作ってほしい。', unlock: ch(2),
    objectives: [{ id: 'k', type: 'kill', enemy: 'biter', count: 6, text: 'バイターを6体倒す' }], reward: { hp: 15, perk: { meleeDmg: 1.05 }, radio: 'side.biter_cull.done' },
  },
  battery_run: {
    id: 'battery_run', title: 'バッテリー総回収', giver: 'KANA', desc: '街じゅうのバッテリー12個を全部集める。発電機の予備電力になる。', unlock: ch(3),
    objectives: [{ id: 'c', type: 'counter', counter: 'batteries', value: 12, text: 'バッテリーを12個集める' }], reward: { hp: 25, bio: 40, radio: 'side.battery_run.done' },
  },
  hold_alley: {
    id: 'hold_alley', title: '路地のUVで耐える', giver: 'GEN', desc: '路地のUVゾーンに30秒とどまり、体を慣らす訓練だ。', unlock: ch(3),
    objectives: [{ id: 'h', type: 'holdZone', zone: 1, seconds: 30, text: '路地のUVゾーンに30秒とどまる' }], reward: { perk: { bioDrain: 0.95 }, radio: 'side.hold_alley.done' },
  },
  double_night: {
    id: 'double_night', title: '二夜連続', giver: 'KANA', desc: '夜を二度、生きて越える。眠れない夜が続く。', unlock: ch(3),
    objectives: [{ id: 'a', type: 'surviveNight', text: '一夜目を越える' }, { id: 'b', type: 'surviveNight', text: '二夜目を越える' }],
    reward: { hp: 30, perk: { staminaRegen: 1.05 }, radio: 'side.double_night.done' },
  },
  courier: {
    id: 'courier', title: '路地から屋上へ（配達）', giver: 'MIRA', desc: '路地の西で荷を受け取り、東の屋上まで届ける。', unlock: ch(3),
    objectives: [{ id: 'p', type: 'reachPoint', point: 'alley_w', r: 4, text: '路地の西で荷を受け取る' }, { id: 'q', type: 'reachPoint', point: 'roof_ne', r: 4, text: '東の屋上へ届ける' }],
    reward: { hp: 20, bio: 20, radio: 'side.courier.done' },
  },
  research_hunt: {
    id: 'research_hunt', title: '博士の足跡', giver: 'KANA', desc: '散らばったサカキ博士の研究メモを3つ探し出す。', unlock: ch(4),
    objectives: [
      { id: 'a', type: 'findLog', log: 'res_saka_9', text: '研究メモ9を探す' },
      { id: 'b', type: 'findLog', log: 'res_saka_10', text: '研究メモ10を探す' },
      { id: 'c', type: 'findLog', log: 'res_saka_11', text: '研究メモ11を探す' },
    ],
    reward: { perk: { meleeDmg: 1.05 }, log: 'res_saka_12', radio: 'side.research_hunt.done' },
  },
  sky_garden: {
    id: 'sky_garden', title: '空の庭の手入れ（スカイ専用）', giver: 'MIRA', desc: '南西の屋上の庭を見に行き、置かれた日記を読んでほしい。', unlock: fac(4, 'sky'),
    objectives: [{ id: 'p', type: 'reachPoint', point: 'roof_sw', r: 4, text: '南西の屋上の庭へ向かう' }, { id: 'l', type: 'findLog', log: 'dia_sky2', text: '庭の日記を読む' }],
    reward: { hp: 20, perk: { bioDrain: 0.95 }, radio: 'side.sky_garden.done' },
  },
  iron_depot: {
    id: 'iron_depot', title: '補給倉庫の防衛（ヴァンガード専用）', giver: 'GEN', desc: '路地の倉庫に群がる感染体を4体排除し、帳簿を確認せよ。', unlock: fac(4, 'iron'),
    objectives: [
      { id: 'p', type: 'reachPoint', point: 'depot', r: 4, text: '路地の倉庫へ向かう' },
      { id: 'k', type: 'kill', enemy: 'any', count: 4, text: '感染体を4体倒す' },
      { id: 'l', type: 'findLog', log: 'dia_iron2', text: '倉庫番の手帳を確認する' },
    ],
    reward: { hp: 20, perk: { meleeDmg: 1.1 }, radio: 'side.iron_depot.done' },
  },
};
