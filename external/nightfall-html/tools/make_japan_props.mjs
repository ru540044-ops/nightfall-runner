// 日本の街の小物と岩（Poly Haven・CC0 の写し取ったモデル）を、小さなデータにする。手動で使う道具（ビルドでは動かない）。
//   使い方: `npm i meshoptimizer sharp` を入れたフォルダの中から  node <この道具> <glTF のフォルダ（<id>/<id>.gltf）> <出力 assets/japan/props.json>
// 絵は貼らず、色を頂点に焼き込む。こうすると、建物と同じ 1 回の描画にまとめられる（描画の回数が増えない）。
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const req = createRequire(path.join(process.cwd(), 'x.js')), { MeshoptSimplifier } = req('meshoptimizer'), sharp = req('sharp'), [GL, OUT] = process.argv.slice(2)
// 名前: [id, 三角形の目安, 高さ m（0 = 元のまま）, 使う部品の名前（正規表現）, 明るさ]
const PROPS = {
  aircon: ['exterior_aircon_unit', 170, 0.62, /unit$/], lampA: ['street_lamp_01', 640, 3.9], camera: ['security_camera_01', 240, 0], utility: ['utility_box_01', 260, 0], utilityB: ['utility_box_02', 300, 0],
  trash: ['metal_trash_can', 420, 0, /can(_lid|_handle.*)?$/], bag: ['trashbag', 260, 0], bench: ['painted_wooden_bench', 420, 0], planter: ['planter_box_01', 320, 0], table: ['wooden_picnic_table', 420, 0],
  rockA: ['boulder_01', 420, 1], rockB: ['rock_07', 320, 1], rockC: ['rock_09', 300, 1], rockD: ['rock_moss_set_01', 360, 1, /rock04$/], rockE: ['rock_moss_set_01', 360, 1, /rock02$/],
}
const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
const trs = (n) => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], [p, q, r] = n.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1] }
async function prop(name, [id, target, height, only]) {
  const dir = path.join(GL, id), g = JSON.parse(fs.readFileSync(path.join(dir, id + '.gltf'))), bufs = g.buffers.map((b) => fs.readFileSync(path.join(dir, decodeURIComponent(b.uri))))
  const acc = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = NUM[a.type], T = COMP[a.componentType], st = v.byteStride || n * T.BYTES_PER_ELEMENT, B = bufs[v.buffer], o = new Float64Array(a.count * n), base = (v.byteOffset || 0) + (a.byteOffset || 0); for (let k = 0; k < a.count; k++) { const t = new T(new Uint8Array(B.subarray(base + k * st, base + k * st + n * T.BYTES_PER_ELEMENT)).buffer); for (let j = 0; j < n; j++) o[k * n + j] = a.normalized ? t[j] / (T === Uint16Array ? 65535 : 255) : t[j] } return o }
  const prims = [], names = [], walk = (i, M) => { const n = g.nodes[i], W = mul(M, trs(n)); if (n.mesh !== undefined) { names.push(n.name); if (!only || only.test(n.name)) for (const p of g.meshes[n.mesh].primitives) prims.push({ W, p }) } for (const c of n.children || []) walk(c, W) }; for (const r of g.scenes[g.scene || 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  // 材質ごとに、ならした色の絵（64 × 64）を用意して、頂点の色にする
  const tex = {}; for (const { p } of prims) if (!(p.material in tex)) { const pb = ((g.materials || [])[p.material] || {}).pbrMetallicRoughness || {}, t = pb.baseColorTexture, f = (pb.baseColorFactor || [1, 1, 1]).slice(0, 3); const file = t && path.join(dir, decodeURIComponent(g.images[g.textures[t.index].source].uri)), ok = file && fs.existsSync(file); tex[p.material] = { f: t && !ok ? [0.12, 0.12, 0.12] : f, im: ok ? await sharp(file).removeAlpha().resize(96, 96, { kernel: 'cubic' }).raw().toBuffer() : null } }
  const P = [], N = [], C = [], I = [], seen = new Map()
  for (const { W, p } of prims) {
    const pos = acc(p.attributes.POSITION), nor = acc(p.attributes.NORMAL), uv = p.attributes.TEXCOORD_0 !== undefined ? acc(p.attributes.TEXCOORD_0) : null, idx = acc(p.indices), t = tex[p.material], map = []
    for (let v = 0; v < pos.length / 3; v++) {
      const q = [0, 1, 2].map((r) => W[r] * pos[v * 3] + W[4 + r] * pos[v * 3 + 1] + W[8 + r] * pos[v * 3 + 2] + W[12 + r]); let n = [0, 1, 2].map((r) => W[r] * nor[v * 3] + W[4 + r] * nor[v * 3 + 1] + W[8 + r] * nor[v * 3 + 2]); const l = Math.hypot(...n) || 1; n = n.map((k) => k / l)
      let c = t.f.map((k) => 255 * k ** (1 / 2.2)); if (t.im && uv) { const a = uv[v * 2] - Math.floor(uv[v * 2]), b = uv[v * 2 + 1] - Math.floor(uv[v * 2 + 1]), o = (Math.min(95, Math.floor(b * 96)) * 96 + Math.min(95, Math.floor(a * 96))) * 3; c = [t.im[o], t.im[o + 1], t.im[o + 2]] }
      const key = [...q.map((k) => k.toFixed(4)), ...n.map((k) => k.toFixed(0))].join(); let i = seen.get(key); if (i === undefined) { i = P.length / 3; seen.set(key, i); P.push(...q); N.push(...n); C.push(...c) } map.push(i)
    } for (const i of idx) I.push(map[i])
  }
  let idx = new Uint32Array(I); const pos = new Float32Array(P), at = new Float32Array(P.length / 3 * 6); for (let v = 0; v < P.length / 3; v++) at.set([N[v * 3], N[v * 3 + 1], N[v * 3 + 2], C[v * 3] / 255, C[v * 3 + 1] / 255, C[v * 3 + 2] / 255], v * 6)
  let best = idx; for (const [w, fl] of [[0.5, []], [0.3, ['Prune']], [0.2, ['Permissive']], [0.1, ['Permissive', 'Prune']]]) { for (const err of [0.01, 0.03, 0.08, 0.2]) { const r = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, at, 6, [w, w, w, w, w, w], null, target * 3, err, fl)[0]; if (r.length / 3 >= target * 0.4 && r.length < best.length) best = r; if (best.length / 3 <= target * 1.15) break } if (best.length / 3 <= target * 1.15) break }
  const used = new Map(), out = []; for (const i of best) { if (!used.has(i)) used.set(i, used.size); out.push(used.get(i)) } const vs = [...used.keys()], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of vs) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pos[v * 3 + k]); hi[k] = Math.max(hi[k], pos[v * 3 + k]) }
  const sc = height ? height / (hi[1] - lo[1]) : 1, c = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], ext = Math.max(...lo.map((l, k) => Math.max(Math.abs(l - c[k]), Math.abs(hi[k] - c[k])))) * sc, v16 = new Int16Array(vs.length * 3), n8 = new Int8Array(vs.length * 3), c8 = new Uint8Array(vs.length * 3)
  vs.forEach((v, i) => { for (let k = 0; k < 3; k++) { v16[i * 3 + k] = Math.round((pos[v * 3 + k] - c[k]) * sc / ext * 32767); n8[i * 3 + k] = Math.round(N[v * 3 + k] * 127); c8[i * 3 + k] = C[v * 3 + k] } })
  console.log(name, id, vs.length, '頂点', out.length / 3, '三角', hi.map((h, k) => +((h - lo[k]) * sc).toFixed(2)).join('×'), [...new Set(names)].slice(0, 9).join(' '))
  return { id, n: vs.length, ext: +ext.toFixed(4), box: hi.map((h, k) => +((h - lo[k]) * sc).toFixed(3)), v: b64(v16), nr: b64(n8), c: b64(c8), i: b64(new Uint16Array(out)) }
}
await MeshoptSimplifier.ready; const all = {}; for (const [k, v] of Object.entries(PROPS)) all[k] = await prop(k, v); fs.writeFileSync(OUT, JSON.stringify(all)); console.log(Math.round(fs.statSync(OUT).size / 1024), 'KB')
