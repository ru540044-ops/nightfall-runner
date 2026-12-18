// 見た目の強化を 1 か所にまとめて、ゲーム本体（patch.py）から呼ぶ入口。
//  - kit(k):   武器・乗り物の共有材質に、錆・傷・汚れの質感を足す（元の材質を使い回す。新しい材質は作らない）
//  - tick(dt): 夜に、近くのランプ・炎に暖色の点光源を置く（同時に最大 3 個。スマホは 2 個。影なし）
//  - post():   ブルームの強さに倍率を掛ける（夜は街灯・炎を少し強く、昼は白飛びを避ける）
// ゲームの動き・操作・UI には触れない。?nogfx を付けると全部止める（前後の比較用）。
import { createTextures } from './gfx-textures.js'
import { applyKit, PLAN, PLAN_WEAPON } from './gfx-materials.js'
import { createLightPool } from './gfx-lights.js'
import { collectWarm, bloomMul, nightK } from './gfx-glow.js'

export function createGfx({ Canvas, PointLight, doc, X, tune, isTouch, day, bloom, warmMul = () => 1, enabled = true }) {
  let tex = null, pool = null, lastKit = {}, kitCount = {}
  const warm = [], cam = { x: 0, y: 0, z: 0 }
  let warmN = 0
  let scanT = 0, planT = 0
  // 材質は本体の初期化の途中（isTouch の定数がまだ無い時点）で作られるので、その間は画面の判定で代用する
  const coarse = (() => { try { return !!doc.defaultView.matchMedia('(pointer: coarse)').matches } catch { return false } })()
  const touch = () => { try { return !!isTouch() } catch { return coarse } }
  const ensureTex = () => (tex ??= createTextures({ makeTexture: (c) => new Canvas(c), doc, size: touch() ? 128 : 256 }))
  return {
    // which: 'vehicle'（乗り物の共有材質 ay()）または 'weapon'（手に持つ武器の材質）
    kit(k, which = 'vehicle') {
      lastKit[which] = k
      if (!enabled) return k
      try { kitCount[which] = applyKit(k, ensureTex(), which === 'weapon' ? PLAN_WEAPON : PLAN).length } catch (e) { console.warn('[gfx] 質感を足せませんでした', e) }
      return k
    },
    tick(dt) {
      if (!enabled) return
      const scene = X.scene(); if (!scene) return
      pool ??= createLightPool({ PointLight, scene, max: touch() ? 2 : 3 })
      const k = nightK(day()) * Math.max(0, tune.lampGlow) * warmMul()
      scanT -= dt; planT -= dt
      if (k > 0.03 && scanT <= 0) { scanT = 1.5; warmN = collectWarm(scene, warm) }
      if (planT <= 0) {
        planT = 0.3
        const P = X.player().p; cam.x = P.x; cam.y = P.y + 1.6; cam.z = P.z
        pool.retarget(cam, warm, k > 0.03 ? warmN : 0)
      }
      pool.update(dt, k)
    },
    post() {
      if (!enabled) return
      const b = bloom(); if (b) b.strength *= bloomMul(nightK(day()), tune.bloom, touch())
    },
    kitRef: (which = 'vehicle') => lastKit[which] || null,
    stats: () => ({ enabled, kit: { ...kitCount }, tex: tex ? tex.stats() : null, lights: pool ? pool.active() : 0, warm: warmN }),
    dispose() { if (pool) pool.dispose(); if (tex) tex.dispose(); pool = null; tex = null },
  }
}
