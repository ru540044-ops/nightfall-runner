import { resolveEnding } from './endings.js';
export { resolveEnding };

// 選択肢定義。option.set = 設定するフラグ / available(st) = true か 理由(文字列)
export const CHOICES = {
  faction: {
    title: '勢力を選ぶ', prompt: '二つの旗が、あなたの答えを待っている。',
    options: [
      { id: 'sky', label: 'スカイ・コロニーに付く', desc: 'スタミナ回復↑ / 感染の減少↓。屋上の自由な街。', set: { faction: 'sky' } },
      { id: 'iron', label: 'アイアン・ヴァンガードに付く', desc: '近接ダメージ↑ / 最大HP↑。規律と配給の街。', set: { faction: 'iron' } },
      { id: 'none', label: 'どちらにも付かない', desc: '支援は小さいが、共有の夜明けへの道が残る。', set: { faction: 'none' } },
    ],
  },
  jin: {
    title: 'ジンの処遇', prompt: '裏切ったかつての相棒が、目の前にいる。',
    options: [
      { id: 'spare', label: '見逃す', desc: '信頼を残す。何かが変わるかもしれない。', set: { jin: 'spare' } },
      { id: 'execute', label: '処断する', desc: '近接ダメージ+10%。後戻りはできない。', set: { jin: 'execute' } },
    ],
  },
  kana: {
    title: 'カナか、データか', prompt: '通信塔が落ちる。助けに行けば研究データは失われる。',
    options: [
      { id: 'save', label: 'カナを救出する', desc: '無線の声を失わない。', set: { kana: 'save' } },
      { id: 'data', label: '研究データを確保する', desc: 'コアの情報が手に入る。', set: { kana: 'data' } },
    ],
  },
  final: {
    title: 'UVコアの最終選択', prompt: '夜明けは、誰のものか。',
    options: [
      { id: 'activate', label: 'コアを起動する', desc: '選んだ勢力の領域から夜が消える。',
        available: (st) => (st.flags.faction === 'sky' || st.flags.faction === 'iron' ? true : '勢力に付いていない'), set: { final: 'activate' } },
      { id: 'destroy', label: 'コアを破壊する', desc: '誰も縛らず、誰も守らない。', set: { final: 'destroy' } },
      { id: 'release', label: '全市民に解放する', desc: '街全体を照らす。発電機が足りないと暴走する。',
        available: (st) => ((st.counters.gens || 0) >= 3 ? true : 'UV発電機が3基以上必要'), set: { final: 'release' } },
    ],
  },
};

// 選択済みフラグ + 完了サイド依頼の報酬から支援（perks）を計算
export const BASE_PERKS = { staminaRegen: 1, bioDrain: 1, meleeDmg: 1, maxHpBonus: 0 };
const FLAG_PERKS = {
  faction: { sky: { staminaRegen: 1.25, bioDrain: 0.9 }, iron: { meleeDmg: 1.5, maxHpBonus: 25 }, none: { bioDrain: 0.8, staminaRegen: 1.1, meleeDmg: 1.15 } },
  jin: { execute: { meleeDmg: 1.1 } },
};
export function mergePerks(into, add) {
  for (const k in add) into[k] = k === 'maxHpBonus' ? into[k] + add[k] : into[k] * add[k];
  return into;
}
export function computePerks(st, sideDefs = {}) {
  const p = { ...BASE_PERKS };
  for (const f in FLAG_PERKS) { const v = FLAG_PERKS[f][st.flags[f]]; if (v) mergePerks(p, v); }
  for (const id in st.side.done) { const r = sideDefs[id]?.reward?.perk; if (r) mergePerks(p, r); }
  return p;
}
export function optionAvailability(choiceId, optId, st) {
  const o = CHOICES[choiceId]?.options.find((x) => x.id === optId);
  if (!o) return 'invalid';
  return o.available ? o.available(st) : true;
}
