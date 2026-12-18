// 街の小物（バリア・消火栓・フェンス）。見た目だけで、当たり判定は持たない。
//  - decodeProp:  assets/props/props.json の 1 件（base64）を、位置・頂点色・添字の配列に戻す（純関数）
//  - scatter:     ビルの屋上と足元に、小物の置き場所を決める（同じ入力なら同じ結果。既存の障害物と重ならない）
//  - createProps: 種類ごとに InstancedMesh を 1 つ（フェンスの金網を含め 4 つ）。プレイヤーに近い分だけを並べる
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }

export function decode64(b64, atobFn = globalThis.atob) { const s = atobFn(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u }

/** 量子化した小物を、three に渡せる配列にする。頂点色は sRGB → 線形（約 2.2 乗）にして少し暗くする。sat は彩度を落とす割合（0〜1。コンクリートは灰色に寄せる）、dark は明るさの倍率 */
export function decodeProp(e, atobFn, sat = 0, dark = 0.9) {
  const v = decode64(e.v, atobFn), c = decode64(e.c, atobFn), i = decode64(e.i, atobFn)
  const q = new Int16Array(v.buffer, 0, v.length >> 1), ix = new Uint16Array(i.buffer, 0, i.length >> 1)
  const pos = new Float32Array(q.length), col = new Float32Array(c.length)
  for (let k = 0; k < q.length; k++) pos[k] = (q[k] / 32767) * e.ext[k % 3]
  for (let k = 0; k < c.length; k++) col[k] = Math.pow(c[k] / 255, 2.2) * dark
  if (sat > 0) for (let k = 0; k + 2 < col.length; k += 3) { const l = 0.3 * col[k] + 0.59 * col[k + 1] + 0.11 * col[k + 2]; for (let j = 0; j < 3; j++) col[k + j] += (l - col[k + j]) * sat }
  return { pos, col, idx: ix, n: e.n, tris: e.tris }
}

/** 屋上の面の高さ: ビル本体の上面 top の少し下〜上 2.6m にある、歩ける障害物（soft でない）のうち、足元の面積が一番広いものの上面（屋根の板。箱や手すりは狭いので選ばれない）。無ければ null（置かない） */
export function surfaceAt(solids, x, z, top) {
  let best = null, area = 0
  for (const s of solids) {
    if (s.soft || !(x > s.x && x < s.X && z > s.z && z < s.Z) || s.Y < top - 0.5 || s.Y > top + 2.6) continue
    const a = (s.X - s.x) * (s.Z - s.z); if (a > area) { area = a; best = s.Y }
  }
  return best
}

const clearOf = (solids, x, y, z, r) => { for (const s of solids) { if (s.soft) continue; if (x > s.x - r && x < s.X + r && z > s.z - r && z < s.Z + r && s.Y > y + 0.15 && s.y < y + 2.2) return false } return true }

/** buildings: [{x,y,z,sx,sy,sz}]（中心と大きさ）。屋上の縁の内側 1.3m と、足元の外側 1.8m に置く。spawn の近く（半径 9m）は空ける */
export function scatter(buildings, solids = [], spawn = { x: 0, z: 6 }) {
  const out = []
  for (let b = 0; b < buildings.length; b++) {
    const B = buildings[b], top = B.y + B.sy / 2, base = B.y - B.sy / 2
    for (let side = 0; side < 4; side++) {
      const alongX = side < 2, sgn = side % 2 ? -1 : 1, len = alongX ? B.sx : B.sz
      for (let t = 2; t < len - 2; t += 3) {
        const r = rnd(b * 7 + side, t)
        const off = alongX ? B.sz / 2 : B.sx / 2
        const put = (type, inset, y, yaw, pr) => {  // y が 'roof' のときは、その場所の屋上の面を solids から探す
          const a = alongX ? B.x - B.sx / 2 + t : B.x + sgn * (off + inset), c = alongX ? B.z + sgn * (off + inset) : B.z - B.sz / 2 + t
          if ((a - spawn.x) ** 2 + (c - spawn.z) ** 2 < 81) return
          if (y === 'roof') { y = surfaceAt(solids, a, c, top); if (y === null) return }
          if (!clearOf(solids, a, y, c, pr)) return
          out.push({ type, x: a, y, z: c, yaw: yaw + (rnd(a, c) - 0.5) * 0.12 })
        }
        const yaw = alongX ? 0 : Math.PI / 2
        if (r < 0.17) put('barrier', -1.3, 'roof', yaw, 1.0)
        else if (r < 0.27) put('fence', -1.3, 'roof', yaw, 1.2)
        else if (r < 0.34) put('hydrant', 1.8, base, yaw, 0.5)
        else if (r < 0.40) put('barrier', 1.8, base, yaw, 1.0)
      }
    }
  }
  return out
}

/** シーンの concrete 材質の InstancedMesh から、大きな箱（ビル）を拾う。メッシュが原点にある前提 */
export function collectBuildings(scene, minSize = 6) {
  const out = []
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !o.material || typeof o.material.customProgramCacheKey !== 'function' || o.material.customProgramCacheKey() !== 'concrete') return
    const a = o.instanceMatrix.array
    for (let k = 0; k < o.count; k++) {
      const e = k * 16, sx = Math.hypot(a[e], a[e + 1], a[e + 2]), sy = Math.hypot(a[e + 4], a[e + 5], a[e + 6]), sz = Math.hypot(a[e + 8], a[e + 9], a[e + 10])
      if (sy > minSize && sx > minSize && sz > minSize && Math.abs(a[e + 1]) < 1e-3 && Math.abs(a[e + 2]) < 1e-3 && Math.abs(a[e + 4]) < 1e-3) out.push({ x: a[e + 12], y: a[e + 13], z: a[e + 14], sx, sy, sz })
    }
  })
  return out
}

// 種類ごとの（彩度を落とす割合, 明るさの倍率）。コンクリートとフェンスは灰色に寄せて暗くし、消火栓は赤を残す
const SAT = { barrier: [0.8, 0.34], hydrant: [0, 0.8], fence: [0.7, 0.5] }
const LIMIT = { barrier: 10, hydrant: 6, fence: 10 }
/** three の部品は本体のものを受け取る。data は props.json の中身 */
export function createProps({ Mesh, Geometry, Attr, Material, Plane, Texture, doc, scene, data, atobFn, touch = false }) {
  const parts = {}, lim = (t) => Math.ceil(LIMIT[t] * (touch ? 0.6 : 1))
  const mk = (type, geo, mat, max) => { const m = new Mesh(geo, mat, max); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); return m }
  for (const type of ['barrier', 'hydrant', 'fence']) {
    const d = decodeProp(data[type], atobFn, SAT[type][0], SAT[type][1]), g = new Geometry()
    // 添字は配列で渡すと three が Uint16 にしてくれる（本体の Attr は Float32 の属性なので、添字には使えない）
    g.setAttribute('position', new Attr(d.pos, 3)); g.setAttribute('color', new Attr(d.col, 3)); g.setIndex(Array.from(d.idx)); g.computeVertexNormals()
    const mat = new Material({ vertexColors: true, roughness: type === 'hydrant' ? 0.5 : 0.88, metalness: type === 'hydrant' ? 0.3 : 0.04 })
    parts[type] = { mesh: mk(type, g, mat, lim(type)), ext: data[type].ext, tris: d.tris }
  }
  // フェンスの金網: 菱形の網目を描いた半透明の板（alphaTest で穴を開ける）
  const c = doc.createElement('canvas'); c.width = c.height = 64
  const g2 = c.getContext('2d'); g2.strokeStyle = '#9aa0a6'; g2.lineWidth = 2.2
  for (let k = -64; k <= 128; k += 16) { g2.beginPath(); g2.moveTo(k, 0); g2.lineTo(k + 64, 64); g2.moveTo(k + 64, 0); g2.lineTo(k, 64); g2.stroke() }
  const tx = new Texture(c); tx.wrapS = tx.wrapT = 1000; tx.repeat.set(5, 6)
  const wg = new Plane(parts.fence.ext[0] * 1.84, 2.2); wg.translate(0, 1.22, 0)
  const wire = mk('wire', wg, new Material({ map: tx, transparent: false, alphaTest: 0.5, side: 2, roughness: 0.55, metalness: 0.6 }), lim('fence'))
  const put = (mesh, i, p) => { const a = mesh.instanceMatrix.array, o = i * 16, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw); a.fill(0, o, o + 16); a[o] = cs; a[o + 2] = -sn; a[o + 5] = 1; a[o + 8] = sn; a[o + 10] = cs; a[o + 12] = p.x; a[o + 13] = p.y; a[o + 14] = p.z; a[o + 15] = 1 }
  return {
    /** list: scatter の結果。cam に近い順に、種類ごとの上限まで（range の外は出さない）。amount 0 で全部隠す */
    retarget(cam, list, amount = 1, range = 70) {
      const r2 = range * range, pick = { barrier: [], hydrant: [], fence: [] }
      if (amount > 0) for (const p of list) { const d = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2; if (d < r2 && Math.abs(p.y - cam.y) < 14) pick[p.type].push([d, p]) }
      let tris = 0
      for (const type of Object.keys(pick)) {
        const arr = pick[type].sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, Math.round(lim(type) * Math.min(1, amount)))), m = parts[type].mesh
        arr.forEach(([, p], i) => { put(m, i, p); if (type === 'fence') put(wire, i, p) })
        m.count = arr.length; m.visible = arr.length > 0; m.instanceMatrix.needsUpdate = true; tris += arr.length * parts[type].tris
        if (type === 'fence') { wire.count = arr.length; wire.visible = arr.length > 0; wire.instanceMatrix.needsUpdate = true }
      }
      return tris
    },
    count: () => parts.barrier.mesh.count + parts.hydrant.mesh.count + parts.fence.mesh.count,
    dispose() { for (const k of Object.keys(parts)) { scene.remove(parts[k].mesh); parts[k].mesh.geometry.dispose(); parts[k].mesh.material.dispose() } scene.remove(wire); wire.geometry.dispose(); wire.material.map.dispose(); wire.material.dispose() },
  }
}
