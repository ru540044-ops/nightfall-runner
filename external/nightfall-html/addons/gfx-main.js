// 見た目の強化を 1 か所にまとめて、ゲーム本体（patch.py）から呼ぶ入口。
//  - kit(k):   武器・乗り物の共有材質に、錆・傷・汚れの質感を足す（元の材質を使い回す。新しい材質は作らない）
//  - tick(dt): 夜に、近くのランプ・炎に暖色の点光源を置く（同時に最大 3 個。スマホは 2 個。影なし）
//  - post():   ブルームの強さに倍率を掛ける（夜は街灯・炎を少し強く、昼は白飛びを避ける）
// ゲームの動き・操作・UI には触れない。?nogfx を付けると全部止める（前後の比較用）。
import { createTextures } from './gfx-textures.js'
import { applyKit, PLAN, PLAN_WEAPON } from './gfx-materials.js'
import { createLightPool } from './gfx-lights.js'
import { collectWarm, nightK } from './gfx-glow.js'
import { gradeParams, createGradePass, wetValue, rimValue, dayFill } from './gfx-grade.js'
import { createHalo } from './gfx-halo.js'
import { winValue, woundValue, createPools } from './gfx-city.js'
import { createProps, scatter, collectBuildings } from './gfx-props.js'

export function createGfx({ Canvas, PointLight, doc, X, tune, isTouch, day, bloom, warmMul = () => 1, three = null, composer = null, hemi = () => null, inside = () => false, quality = () => null, propsData = null, enabled = true }) {
  let tex = null, pool = null, halo = null, pools = null, props = null, placed = null, propsTry = 0, propsScan = 0, bAll = [], bKnown = new Set(), grade = null, T = null, lastKit = {}, kitCount = {}
  const warm = [], cam = { x: 0, y: 0, z: 0 }
  let warmN = 0
  let scanT = 0, planT = 0, room = 0
  // 材質は本体の初期化の途中（isTouch の定数がまだ無い時点）で作られるので、その間は画面の判定で代用する
  const coarse = (() => { try { return !!doc.defaultView.matchMedia('(pointer: coarse)').matches } catch { return false } })()
  const q = () => quality() || { grade: true, halo: true }
  const T3 = () => (T ??= three && three())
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
      const nk = nightK(day()), k = nk * Math.max(0, tune.lampGlow) * warmMul()
      scanT -= dt; planT -= dt
      if (nk > 0.03 && scanT <= 0) { scanT = 1.5; warmN = collectWarm(scene, warm) }
      const replan = planT <= 0
      if (replan) {
        planT = 0.3
        const P = X.player().p; cam.x = P.x; cam.y = P.y + 1.6; cam.z = P.z
        pool.retarget(cam, warm, k > 0.03 ? warmN : 0)
      }
      pool.update(dt, k)
      const t3 = T3(); if (t3) { halo ??= createHalo({ ...t3, scene, max: touch() ? 10 : 16 }); if (replan) halo.retarget(cam, warm, nk > 0.03 ? warmN : 0); halo.update(q().halo ? nk * Math.max(0, tune.halo) : 0, X.renderer().getPixelRatio())
        pools ??= createPools({ Mesh: t3.PoolMesh, Plane: t3.PoolPlane, Material: t3.PoolMaterial, Texture: t3.Texture, Additive: t3.Additive, doc, scene, max: touch() ? 5 : 8 })
        if (replan) pools.retarget(cam, warm, nk > 0.03 ? warmN : 0, X.player().p.y)
        pools.update(q().halo ? nk * Math.max(0, tune.halo) : 0)
        if (propsData && !props && propsTry >= 0) {
          try { props = createProps({ Mesh: t3.PoolMesh, Geometry: t3.Geometry, Attr: t3.Attr, Material: t3.StdMaterial, Plane: t3.PoolPlane, Texture: t3.Texture, doc, scene, data: propsData, atobFn: (s) => doc.defaultView.atob(s), touch: touch() }) } catch (e) { propsTry = -1; console.warn('[gfx] 街の小物を作れませんでした', e) }
        }
        // 建物の InstancedMesh は、近い分だけ count に入ることがあるので、3 秒ごとに見直して、増えた分だけ置き直す（置き場所は同じ入力なら同じ結果）
        if (props && replan && (propsScan -= 0.3) <= 0) {
          propsScan = 3; let add = 0
          for (const b of collectBuildings(scene)) { const key = b.x + ',' + b.y + ',' + b.z; if (!bKnown.has(key)) { bKnown.add(key); bAll.push(b); add++ } }
          if (add) placed = scatter(bAll, X.solids ? X.solids() : [])
        }
        if (props && replan) props.retarget(cam, placed || [], q().halo ? Math.max(0, tune.props) : 0) }
    },
    post() {
      if (!enabled) return
      const b = bloom(); if (b) b.strength *= Math.max(0, tune.bloom)   // DEV の倍率だけ。昼夜の強さは元のゲームの値のまま
      const night = nightK(day()), t3 = T3()
      ;(doc.defaultView.__nrWetU ??= { value: 0 }).value = wetValue(night, tune.wet)
      ;(doc.defaultView.__nrRimU ??= { value: 0 }).value = rimValue(night, tune.rim)
      ;(doc.defaultView.__nrWinU ??= { value: 0 }).value = winValue(night, tune.win, q().halo)
      ;(doc.defaultView.__nrWinG ??= { value: 0 }).value = Math.min(1, Math.max(0, tune.win))
      ;(doc.defaultView.__nrWoundU ??= { value: 0 }).value = woundValue(tune.wound)
      // 昼の日陰を明るくする（元のゲームが毎コマ書き直す値への掛け算。夜は 1 倍）。部屋の中は元のまま（家の明かりは別に調整済み）
      room += ((inside() ? 1 : 0) - room) * 0.15; const fill = dayFill(night, tune.dayFill, room), hl = hemi(), sc0 = X.scene()
      if (hl && !(X.deepOn && X.deepOn())) { hl.intensity *= fill.hemi; fill.tint(hl.color); if (sc0) sc0.environmentIntensity *= fill.env; X.renderer().toneMappingExposure *= fill.exposure }
      const comp = composer && composer()
      if (t3 && comp) {
        if (!grade) { grade = createGradePass(t3); comp.addPass(grade.pass) }
        grade.pass.enabled = q().grade && tune.grade > 0
        grade.set(gradeParams({ night, touch: touch(), grade: tune.grade, lift: tune.nightLift }), performance.now() / 1000)
      }
    },
    propsInfo: () => ({ placed: placed || [], buildings: bAll }),
    kitRef: (which = 'vehicle') => lastKit[which] || null,
    stats: () => ({ enabled, kit: { ...kitCount }, tex: tex ? tex.stats() : null, lights: pool ? pool.active() : 0, warm: warmN, halo: halo ? halo.count() : 0, grade: !!(grade && grade.pass.enabled), pools: pools ? pools.count() : 0, props: props ? props.count() : 0, placed: placed ? placed.length : 0 }),
    dispose() { if (props) props.dispose(); props = null; if (halo) halo.dispose(); halo = null; if (pools) pools.dispose(); pools = null; if (pool) pool.dispose(); if (tex) tex.dispose(); pool = null; tex = null },
  }
}
