// 品質の段を、実際の描画（影・ブルーム・AO・暖色ライト）に反映する。段の決め方は gfx-tier.js。
//  - 影:       'light' で影マップ 1024・描き直しを間引く / 'frozen' は 14 m 動くか 4 秒たつまで描き直さない（見た目だけ。ゲームの判定には関係ない）
//  - ブルーム: パスの enabled を切るだけ（作り直さない）。AO は本体の描画関数がパスを切り替える所で state.ao を見る
//  - 暖色ライト: 数は変えず、強さの倍率 state.warm だけ変える（光の数を変えるとシェーダーが作り直しになるため）
// 元の値を覚えておき、段 0 に戻せば元通り。?nogfx（enabled=false）のときは何もしない。
import { createTier, settingsFor } from './gfx-tier.js'

// renderer / light は値でも、取り出す関数でもよい（本体の初期化の途中で作られるため、最初の 1 フレームまで取り出しを遅らせる）
export function createQuality({ renderer: rIn, light: lIn, bloom, isTouch, tune, getPs, scalerActive, base = () => 0, enabled = true }) {
  let renderer = null, light = null, ready = false, drawn = null
  const init = () => {
    if (ready) return true
    try { renderer = typeof rIn === 'function' ? rIn() : rIn; light = typeof lIn === 'function' ? lIn() : lIn; if (!renderer) return false; ready = true; tier.reset(); apply(tier.tier()) } catch (e) { console.warn('[gfx] 品質の初期化に失敗', e); ready = false; enabledNow = false }
    return ready
  }
  let enabledNow = enabled
  const state = { tier: 0, ao: true, grade: true, halo: true, redraw: 1, warm: 1, frozen: false, size: 0 }
  const touch = () => { try { return !!isTouch() } catch { return false } }
  const setShadowSize = (n) => {
    if (!light || state.size === n || light.shadow.mapSize.x === n) { state.size = n; return }
    light.shadow.mapSize.set(n, n); state.size = n
    if (light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null } // 次の描画で新しい大きさで作り直される
    renderer.shadowMap.needsUpdate = true
  }
  const apply = (tier) => {
    const s = settingsFor(tier, touch())
    state.tier = s.tier; state.ao = s.ao; state.grade = s.grade; state.halo = s.halo; state.redraw = s.redraw; state.warm = s.warm; state.frozen = s.shadow === 'frozen'
    setShadowSize(s.shadowSize)
    const b = bloom(); if (b) b.enabled = s.bloom
  }
  const tier = createTier({ tune, getPs, scalerActive, apply, base })
  return {
    state,
    tier: () => tier.tier(),
    canRaise: () => !enabledNow || tier.canRaise(),
    step(ms) { return enabledNow && init() ? tier.step(ms) : false },
    // 描画の前（本体が影の更新を決めたあと）に呼ぶ: 'frozen' のときは影の描き直しを減らす。ずっと止めると、歩いた先で影が無くなる
    post(now = performance.now()) {
      if (!enabledNow || !init() || !state.frozen || !light || !renderer.shadowMap.needsUpdate) return
      const p = light.target.position, far = !drawn || Math.hypot(p.x - drawn.x, p.y - drawn.y, p.z - drawn.z) > 14 || now - drawn.t > 4000
      if (far || !light.shadow.map) drawn = { x: p.x, y: p.y, z: p.z, t: now }; else renderer.shadowMap.needsUpdate = false
    },
    reset() { tier.reset() },
    stats: () => ({ enabled: enabledNow, ...state }),
  }
}
