// 街の見た目の追加（窓の光・光だまり・ゾンビの傷）の値と、光だまりの置き場所。純ロジック＋小さな描画部品。
const cityClamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** 窓の灯りの強さ。夜ほど強い。tier が切るときは active=false で 0（昼のガラスの暗さは残る） */
export function winValue(night, win, active = true) { return active ? cityClamp(win, 0, 3) * cityClamp(night, 0, 1) : 0 }
/** ゾンビの傷・血の強さ（0〜2） */
export function woundValue(wound) { return cityClamp(wound, 0, 2) }

/** プレイヤーの足元の高さ ground の付近（下 1.5m〜上 5m）にある光源を、近い順に最大 max 個（range 以内）。out.pos は x,y,z（y は地面 + 0.04）。割り当てなし */
const PD = new Float64Array(32), PI = new Int32Array(32)
export function pickLow(src, n, cam, ground, max, range, out) {
  const r2 = range * range, cap = Math.min(max, 32); let m = 0
  for (let i = 0; i < n; i++) {
    const s = src[i]; if (s.y < ground - 1.5 || s.y > ground + 5) continue
    const dx = s.x - cam.x, dz = s.z - cam.z, d = dx * dx + dz * dz
    if (d > r2 || (m === cap && d >= PD[m - 1])) continue
    let j = m < cap ? m++ : m - 1
    while (j > 0 && PD[j - 1] > d) { PD[j] = PD[j - 1]; PI[j] = PI[j - 1]; j-- }
    PD[j] = d; PI[j] = i
  }
  for (let j = 0; j < m; j++) { const s = src[PI[j]]; out.pos[j * 3] = s.x; out.pos[j * 3 + 1] = ground + 0.04; out.pos[j * 3 + 2] = s.z }
  out.n = m; return m
}

/** 光だまり: 地面に寝かせた丸い光（加算合成）を InstancedMesh 1 つで max 個。three のクラスは本体のものを受け取る */
export function createPools({ Mesh, Plane, Material, Texture, Additive, doc, scene, max = 8 }) {
  const c = doc.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  const geo = new Plane(1, 1); geo.rotateX(-Math.PI / 2)
  const mat = new Material({ map: new Texture(c), transparent: true, depthWrite: false, blending: Additive, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3 })
  mat.color.setRGB(2.4, 1.1, 0.32)
  const mesh = new Mesh(geo, mat, max); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.renderOrder = 4; scene.add(mesh)
  const out = { pos: new Float32Array(max * 3), n: 0 }
  return {
    retarget(cam, sources, n, ground, range = 40) {
      const m = pickLow(sources, n, cam, ground, max, range, out), a = mesh.instanceMatrix.array
      for (let i = 0; i < m; i++) { const s = 6.5, o = i * 16; a.fill(0, o, o + 16); a[o] = s; a[o + 5] = 1; a[o + 10] = s; a[o + 12] = out.pos[i * 3]; a[o + 13] = out.pos[i * 3 + 1]; a[o + 14] = out.pos[i * 3 + 2]; a[o + 15] = 1 }
      mesh.count = m; mesh.instanceMatrix.needsUpdate = true; return m
    },
    update(k) { mat.opacity = cityClamp(k, 0, 1) * 0.5; mesh.visible = k > 0.01 && mesh.count > 0 },
    count: () => mesh.count,
    dispose() { scene.remove(mesh); geo.dispose(); mat.map.dispose(); mat.dispose() },
  }
}
