// 品質の段（0〜4）を決める純ロジック。DOM・three には触らない（切り替えは gfx-quality.js）。
// 低 FPS が続いたら 1 段ずつ落とし、軽い状態が続いたら 1 段ずつ戻す。解像度（動的スケール）が先、その下限に届いてから段を落とす。
//   0 全部あり / 1 解像度を下げる（既存の動的スケール） / 2 影を軽く・暖色ライトを弱く / 3 ブルーム・AO を切る / 4 影を止める
export const TIERS = 5
const DROP_AT = 15 // 重いフレームがこの数たまったら 1 段落とす
const RISE_AT = 120 // 軽いフレームがこの数続いたら 1 段戻す
const COOL = 30 // 落とした直後に様子を見るフレーム数
const FAST_MS = 20
const HIDDEN_MS = 1000 // これより長いフレームは、タブを切り替えた・読み込み中などの停止で、重さの判断に使わない

const clampTier = (n) => Math.max(0, Math.min(TIERS - 1, Math.round(+n) || 0))

// 段ごとの見た目の設定。shadow: 'full'（通常）/ 'light'（小さい影マップ・間引き）/ 'frozen'（描き直さない）
export function settingsFor(tier, touch) {
  const n = clampTier(tier)
  return {
    tier: n,
    shadow: n >= 4 ? 'frozen' : n >= 2 ? 'light' : 'full',
    shadowSize: touch || n >= 2 ? 1024 : 2048,
    redraw: n >= 2 ? 1.8 : 1, // 影を描き直す距離のしきい値の倍率（大きいほど間引く）
    bloom: n < 3,
    grade: n < 3, // 画面全体の色づくり（全画面パス 1 つ）。ハロ（光のにじみ）も同じ段で止める
    halo: n < 3,
    ao: n < 3,
    warm: n >= 3 ? 0 : n >= 2 ? 0.6 : 1, // 暖色ライトの強さの倍率（数は変えない＝シェーダーを作り直さない）
  }
}

export function createTier({ tune, getPs, scalerActive, apply, psMin = () => tune.psMin, base = () => 0 }) {
  let tier = 0, slow = 0, fast = 0, cool = 0, wasFixed = false
  const set = (n) => { if (n === tier) return false; tier = n; slow = fast = 0; cool = COOL; apply(tier); return true }
  return {
    tier: () => tier,
    // 段が底（ふだん 0。軽量モードでは 2）に戻るまで、解像度は上げさせない（先に重い機能を戻してから解像度を戻す）
    canRaise: () => tier <= base(),
    step(ms) {
      if (!tune.tierAuto) { wasFixed = true; return set(clampTier(tune.tierFix)) }
      if (wasFixed) { wasFixed = false; return set(clampTier(base())) }
      if (!(ms < HIDDEN_MS)) return false
      if (ms > tune.slowMs) { slow++; fast = 0 } else { slow = Math.max(0, slow - 2); fast = ms < FAST_MS ? fast + 1 : 0 }
      if (cool > 0) { cool--; slow = 0 }
      if (slow >= DROP_AT && tier < TIERS - 1 && (!scalerActive() || getPs() <= psMin() + 0.001)) return set(tier + 1)
      if (fast >= RISE_AT && tier > base()) return set(tier - 1)
      return false
    },
    reset() { slow = fast = cool = 0; wasFixed = false; const b = clampTier(base()); if (tier !== b) { tier = b; apply(b) } },
  }
}
