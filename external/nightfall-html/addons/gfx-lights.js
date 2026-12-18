// 暖色の点光源プール。街灯・焚き火・ランプの近くに、最大 N 個の光だまりを置く（影なし・数は固定）。
// 計画（どこに置くか）は Canvas・three に依存しない純関数。プールだけが PointLight を使う。

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 0.5

/** 光源の候補を近い順にまとめる（merge m 以内は 1 つに）。range 外は捨てる。max 個まで。n は sources の有効な数 */
export function plan(sources, cam, { range = 16, merge = 1.6, max = 3 } = {}, n = sources.length) {
  const near = []
  for (let i = 0; i < n; i++) { const s = sources[i], d = dist(s, cam); if (d <= range) near.push({ x: s.x, y: s.y, z: s.z, d }) }
  near.sort((a, b) => a.d - b.d)
  const groups = []
  for (const s of near) {
    const g = groups.find((q) => Math.hypot(q.x - s.x, q.z - s.z) + Math.abs(q.y - s.y) * 0.5 <= merge)
    if (g) { g.x = (g.x * g.w + s.x) / (g.w + 1); g.y = (g.y * g.w + s.y) / (g.w + 1); g.z = (g.z * g.w + s.z) / (g.w + 1); g.w++ }
    else groups.push({ x: s.x, y: s.y, z: s.z, w: 1, d: s.d })
  }
  for (const g of groups) g.d = dist(g, cam)
  groups.sort((a, b) => a.d / Math.sqrt(a.w) - b.d / Math.sqrt(b.w))
  return groups.slice(0, max)
}

/** 前回の割り当て prev（長さ max・空きは null）を、なるべく同じ番号のまま新しい計画 next に合わせる（ちらつき防止） */
export function assign(prev, next, reuse = 2.5) {
  const out = prev.map(() => null), used = new Set()
  prev.forEach((p, i) => {
    if (!p) return
    let best = -1, bd = reuse
    next.forEach((g, j) => { if (used.has(j)) return; const d = dist(p, g); if (d <= bd) { bd = d; best = j } })
    if (best >= 0) { out[i] = next[best]; used.add(best) }
  })
  next.forEach((g, j) => { if (used.has(j)) return; const i = out.indexOf(null); if (i >= 0) { out[i] = g; used.add(j) } })
  return out
}

/** 夜の強さ k（0 昼〜1 夜）から光の強さの目標 */
export function target(k, weight, peak) { return peak * Math.min(1, k) * Math.min(1.4, 0.8 + 0.2 * weight) }

export function createLightPool({ PointLight, scene, max = 3, color = 0xffa24a, distance = 14, decay = 1.7, peak = 14 }) {
  const lights = Array.from({ length: max }, () => { const l = new PointLight(color, 0, distance, decay); l.castShadow = false; scene.add(l); return l })   // visible は常に true（切り替えると、光の数が変わって全材質のシェーダーが作り直しになる。元のゲームの点光源プールも同じ作り）
  let slots = Array(max).fill(null), time = 0
  return {
    lights,
    /** 計画し直す（数 Hz で呼ぶ）。いま使っている光の数を返す */
    retarget(cam, sources, n, opts) { slots = assign(slots, plan(sources, cam, { ...opts, max }, n)); return slots.filter(Boolean).length },
    /** 毎フレーム: 強さをなめらかに寄せ、炎のようにわずかに揺らす。k は夜の強さ */
    update(dt, k) {
      time += dt
      const e = Math.min(1, dt * 6)
      for (let i = 0; i < max; i++) {
        const l = lights[i], s = slots[i]
        const want = s ? target(k, s.w, peak) * (1 + 0.07 * Math.sin(time * 8.3 + i * 2.1) + 0.04 * Math.sin(time * 17.3 + i)) : 0
        if (s) l.position.set(s.x, s.y, s.z)
        l.intensity += (want - l.intensity) * e
        if (l.intensity < 0.02 && !s) l.intensity = 0
      }
    },
    active: () => lights.filter((l) => l.intensity > 0.05).length,
    dispose() { for (const l of lights) { scene.remove(l); l.dispose && l.dispose() } },
  }
}
