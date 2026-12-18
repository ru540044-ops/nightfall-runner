// プレイヤーのレベルに合わせて、敵（雑魚もボスも）の体力・攻撃力を強くする（純ロジック）
// 体力: Lv1 で ×1.0、1 レベルごとに +10%（上限 ×4）／攻撃: 1 レベルごとに +4%（上限 ×2.5）
export const HP_PER_LV = 0.1, DMG_PER_LV = 0.04, HP_CAP = 4, DMG_CAP = 2.5;
const lvOf = (lv) => (Number.isFinite(lv) && lv >= 1 ? Math.floor(lv) : 1);
export const hpMul = (lv) => Math.min(HP_CAP, 1 + HP_PER_LV * (lvOf(lv) - 1));
export const dmgMul = (lv) => Math.min(DMG_CAP, 1 + DMG_PER_LV * (lvOf(lv) - 1));

// 敵の表 Ne と、いま動いている敵（agents）に倍率をかける。基準値は最初の呼び出しで控える（二重にかけない）
export function createScaler() {
  const base = new Map();
  let last = null, lastX = 1, hm = 1, dm = 1;
  return {
    // extra = 管理サイトのライブ設定（敵の強さ）。レベル倍率に上乗せする
    sync(table, agents, lv, extra = 1) {
      const L = lvOf(lv), X = Number.isFinite(extra) && extra > 0 ? extra : 1;
      for (const k of Object.keys(table)) if (!base.has(k)) base.set(k, { hp: table[k].hp, dmg: table[k].dmg });
      if (L === last && X === lastX) return false;
      last = L; lastX = X; const prev = hm; hm = hpMul(L) * X; dm = dmgMul(L) * X;
      for (const [k, b] of base) { if (!table[k]) continue; table[k].hp = b.hp * hm; table[k].dmg = Math.round(b.dmg * dm); }
      for (const a of agents || []) {
        const was = a.__nrMul == null ? prev : a.__nrMul, r = hm / was;
        if (a.full != null) a.full *= r;
        if (!a.dead && a.hp != null) a.hp *= r;
        a.__nrMul = hm;
      }
      return true;
    },
    hpMul: () => hm, dmgMul: () => dm, level: () => last,
  };
}
