// 家の家具と質感（Poly Haven・CC0）を、ゲームに埋め込める小さなデータに変換する。手動で使う道具（ビルドでは動かない）。
//   使い方: 空のフォルダで `npm i meshoptimizer sharp` を入れ、その中から
//     node <この道具> <glTF のフォルダ（<id>/<id>.gltf）> <質感 JPG のフォルダ> <出力 assets/home>
//   出力: models.json（形と小さな絵）・surfaces.json（床や壁の質感）
// 形: 位置 Int16×3（外枠で量子化）・UV Uint16×2・法線 Int8×3・添字 Uint16 を base64 に。材質が複数ある家具は、絵を 1 枚に並べ直す。
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const req = createRequire(path.join(process.cwd(), 'x.js'))
const { MeshoptSimplifier } = req('meshoptimizer')
const sharp = req('sharp')
const [GL, TX, OUT] = process.argv.slice(2)

// 名前: [Poly Haven の id, 三角形の数の目安, 絵の大きさ, 基準点（floor=底の中心 / top=上の中心 / wall=背面の中心）, 倍率, 粗さ, 金属, 葉か, 残す範囲]
export const MODELS = {
  sofa: ['sofa_02', 1500, 512, 'floor', 1.18, 0.42, 0], sofaC: ['Sofa_01', 1500, 512, 'floor', 1.15, 0.85, 0], armchair: ['modern_arm_chair_01', 1300, 512, 'floor', 1, 0.55, 0],
  lounger: ['mid_century_lounge_chair', 1400, 512, 'floor', 0.88, 0.45, 0.05], chair: ['dining_chair_02', 900, 512, 'floor', 1, 0.5, 0], ottoman: ['Ottoman_01', 420, 256, 'floor', 0.8, 0.5, 0],
  stool: ['bar_chair_round_01', 700, 256, 'floor', 1, 0.6, 0], coffee: ['modern_coffee_table_01', 420, 512, 'floor', 1.1, 0.5, 0], coffeeR: ['coffee_table_round_01', 700, 256, 'floor', 0.85, 0.3, 0.1],
  side: ['side_table_01', 260, 256, 'floor', 0.95, 0.55, 0], tableR: ['round_wooden_table_01', 700, 256, 'floor', 1, 0.4, 0], console: ['modern_wooden_cabinet', 900, 512, 'floor', 1, 0.5, 0],
  drawers: ['drawer_cabinet', 1000, 512, 'floor', 1, 0.6, 0], shelf: ['wooden_display_shelves_01', 420, 256, 'floor', 1.15, 0.7, 0],
  plant: ['potted_plant_02', 2600, 512, 'floor', 1.25, 0.7, 0, true], plantS: ['potted_plant_04', 800, 256, 'floor', 1, 0.6, 0, true], vase: ['ceramic_vase_01', 260, 64, 'floor', 1, 0.25, 0], vaseB: ['antique_ceramic_vase_01', 320, 256, 'floor', 1, 0.25, 0],
  bust: ['marble_bust_01', 1100, 256, 'floor', 1.2, 0.5, 0], frame: ['fancy_picture_frame_01', 260, 512, 'wall', 1.8, 0.6, 0.1], mirror: ['ornate_mirror_01', 700, 256, 'wall', 1.5, 0.25, 0.6],
  lamp: ['modern_ceiling_lamp_01', 500, 128, 'top', 0.95, 0.35, 0.1], chandelier: ['Chandelier_02', 2200, 128, 'top', 1.7, 0.35, 0.4], desklamp: ['desk_lamp_arm_01', 800, 256, 'floor', 0.75, 0.4, 0.2],
  pot: ['brass_pot_01', 260, 64, 'floor', 1, 0.3, 0.7], bowl: ['wooden_bowl_02', 220, 64, 'floor', 2.2, 0.5, 0], wine: ['wine_bottles_01', 700, 256, 'floor', 1, 0.2, 0],
  generator: ['portable_generator', 1700, 512, 'floor', 1.7, 0.5, 0.3], breaker: ['power_box_01', 420, 256, 'wall', 1.3, 0.5, 0.3], rack: ['steel_frame_shelves_01', 420, 256, 'floor', 0.1, 0.6, 0.1],
  carton: ['cardboard_box_01', 90, 256, 'floor', 1, 0.9, 0], crate: ['wooden_crate_02', 360, 256, 'floor', 0.9, 0.8, 0], cans: ['long_life_food', 420, 256, 'floor', 1.2, 0.4, 0.2],
  tools: ['metal_tool_chest', 800, 256, 'floor', 1.2, 0.5, 0.4], planter: ['planter_box_01', 260, 256, 'floor', 1.3, 0.85, 0],
  fern: ['fern_02', 1500, 512, 'floor', 1, 0.8, 0, true], firepit: ['stone_fire_pit', 600, 256, 'floor', 1, 0.95, 0],
  bucket: ['wooden_bucket_01', 420, 256, 'floor', 0.8, 0.8, 0], pillow: ['throw_pillows_01', 460, 256, 'floor', 0.8, 0.95, 0],
}
// スーパーの果物と野菜（SET=food のときだけ作る。出力は foods.json）。最後の欄 = 元の glTF のうち使う部品の名前
export const FOODS = {
  apple: ['food_apple_01', 110, 64, 'floor', 1.05, 0.35, 0], lemon: ['lemon', 100, 64, 'floor', 1.05, 0.45, 0], onion: ['yellow_onion', 130, 64, 'floor', 1.05, 0.4, 0], potato: ['sweet_potato', 110, 64, 'floor', 1, 0.8, 0],
  banana: ['bananas', 420, 128, 'floor', 1, 0.5, 0, false, 'bananas_bunch'], granada: ['food_pomegranate_01', 130, 64, 'floor', 1.05, 0.4, 0], bread: ['croissant', 180, 128, 'floor', 1.1, 0.7, 0],
}
// 名前: [ファイル, 大きさ, 平均の明るさに合わせるか（色を掛けて使う質感は 1 に近づける）, 彩度, WebP の質]
export const SURFACES = {
  herring: ['herringbone_parquet', 512, 0.56, 0.9, 62], oakf: ['oak_wood_planks', 512, 0.62, 0.8, 62], veneer: ['walnut_veneer', 256, 0.8, 0.12, 60], veneer2: ['oak_veneer_01', 256, 0.8, 0.15, 60], plaster: ['white_stucco', 256, 0.9, 0, 60],
  concrete: ['brushed_concrete', 384, 0.75, 0.05, 55], fabric: ['hessian_230', 256, 0.75, 0, 55], rug: ['curly_teddy_natural', 256, 0.8, 0, 55], plank: ['hinoki_planks', 384, 0.7, 0.9, 60], tile: ['long_white_tiles', 384, 0.86, 0.3, 60], grass: ['leafy_grass', 384, 0.42, 0.85, 50],
}
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
function mulM(a, b) { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
function trs(n) {
  if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0]
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1]
}
function load(id, only) {
  const dir = path.join(GL, id), g = JSON.parse(fs.readFileSync(path.join(dir, `${id}.gltf`))), bufs = g.buffers.map((b) => fs.readFileSync(path.join(dir, decodeURIComponent(b.uri))))
  const acc = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = NUM[a.type], T = COMP[a.componentType], st = v.byteStride || n * T.BYTES_PER_ELEMENT, B = bufs[v.buffer], o = new Float64Array(a.count * n), base = (v.byteOffset || 0) + (a.byteOffset || 0)
    for (let k = 0; k < a.count; k++) { const s = B.subarray(base + k * st, base + k * st + n * T.BYTES_PER_ELEMENT), t = new T(new Uint8Array(s).buffer); for (let j = 0; j < n; j++) o[k * n + j] = a.normalized ? t[j] / (T === Uint16Array ? 65535 : 255) : t[j] } return o }
  const prims = [], walk = (i, M) => { const n = g.nodes[i], W = mulM(M, trs(n)); if (n.mesh !== undefined && (!only || n.name === only)) for (const p of g.meshes[n.mesh].primitives) prims.push({ W, pos: acc(p.attributes.POSITION), nor: acc(p.attributes.NORMAL), uv: p.attributes.TEXCOORD_0 !== undefined ? acc(p.attributes.TEXCOORD_0) : null, idx: acc(p.indices), mat: p.material || 0 }); for (const c of n.children || []) walk(c, W) }
  for (const r of g.scenes[g.scene || 0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  return { g, dir, prims }
}
async function model(name, [id, target, size, anchor, scale, rough, metal, leaf, node]) {
  const { g, dir, prims } = load(id, node), mats = [...new Set(prims.map((p) => p.mat))], cols = Math.ceil(Math.sqrt(mats.length)), rows = Math.ceil(mats.length / cols)
  // 頂点を 1 本にまとめる（同じ位置・UV・法線は 1 つに）
  const P = [], N = [], U = [], I = [], seen = new Map()
  for (const p of prims) {
    const m = mats.indexOf(p.mat), cx = m % cols, cy = Math.floor(m / cols), W = p.W, map = [], pad = mats.length > 1 ? 0.01 : 0
    for (let v = 0; v < p.pos.length / 3; v++) {
      const [x, y, z] = [p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]], q = [0, 1, 2].map((r) => (W[r] * x + W[4 + r] * y + W[8 + r] * z + W[12 + r]) * scale)
      let n = [0, 1, 2].map((r) => W[r] * p.nor[v * 3] + W[4 + r] * p.nor[v * 3 + 1] + W[8 + r] * p.nor[v * 3 + 2]); const l = Math.hypot(...n) || 1; n = n.map((k) => k / l)
      let u = p.uv ? p.uv[v * 2] : 0.5, w = p.uv ? p.uv[v * 2 + 1] : 0.5; if (mats.length > 1) { u = u - Math.floor(u); w = w - Math.floor(w); u = (cx + pad + u * (1 - 2 * pad)) / cols; w = (cy + pad + w * (1 - 2 * pad)) / rows }
      const key = [...q.map((k) => k.toFixed(5)), u.toFixed(4), w.toFixed(4), ...n.map((k) => k.toFixed(1))].join(); let i = seen.get(key); if (i === undefined) { i = P.length / 3; seen.set(key, i); P.push(...q); N.push(...n); U.push(u, w) } map.push(i)
    }
    for (const i of p.idx) I.push(map[i])
  }
  let idx = new Uint32Array(I); const pos = new Float32Array(P), at = new Float32Array(P.length / 3 * 5); for (let v = 0; v < P.length / 3; v++) { at.set([N[v * 3], N[v * 3 + 1], N[v * 3 + 2], U[v * 2], U[v * 2 + 1]], v * 5) }
  if (idx.length / 3 > target) {
    // 見た目の誤差を小さい方から試し、目安の数まで減ったところで止める（誤差を大きくしすぎると、形ごと消える）
    let best = idx
    for (const [w, flags] of [[1, []], [0.6, leaf ? [] : ['Prune']], [0.5, ['Permissive']], [0.35, ['Permissive', 'Prune']]]) for (const err of [0.01, 0.03, 0.06, 0.12]) {
      const r = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, at, 5, [0.4 * w, 0.4 * w, 0.4 * w, 0.6 * w, 0.6 * w], null, target * 3, err, flags)[0]
      if (r.length / 3 >= target * 0.5 && r.length < best.length) best = r
      if (best.length / 3 <= target * 1.15) break
    }
    idx = best
  }
  const used = new Map(), out = []; for (const i of idx) { if (!used.has(i)) used.set(i, used.size); out.push(used.get(i)) } const vs = [...used.keys()]; if (vs.length > 65535) throw new Error('頂点が多すぎます ' + name)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of vs) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pos[v * 3 + k]); hi[k] = Math.max(hi[k], pos[v * 3 + k]) }
  const c = lo.map((l, k) => (l + hi[k]) / 2); if (anchor === 'floor') c[1] = lo[1]; if (anchor === 'top') c[1] = hi[1]; if (anchor === 'wall') c[2] = lo[2]
  const ext = Math.max(...lo.map((l, k) => Math.max(Math.abs(l - c[k]), Math.abs(hi[k] - c[k])))), v16 = new Int16Array(vs.length * 3), n8 = new Int8Array(vs.length * 3), u16 = new Uint16Array(vs.length * 2)
  let u0 = 1e9, w0 = 1e9; for (const v of vs) { u0 = Math.min(u0, U[v * 2]); w0 = Math.min(w0, U[v * 2 + 1]) } u0 = Math.floor(u0 + 1e-4); w0 = Math.floor(w0 + 1e-4); let us = 1; for (const v of vs) us = Math.max(us, U[v * 2] - u0, U[v * 2 + 1] - w0)
  vs.forEach((v, i) => { for (let k = 0; k < 3; k++) { v16[i * 3 + k] = Math.round((pos[v * 3 + k] - c[k]) / ext * 32767); n8[i * 3 + k] = Math.round(N[v * 3 + k] * 127) } u16[i * 2] = Math.max(0, Math.round((U[v * 2] - u0) / us * 65535)); u16[i * 2 + 1] = Math.max(0, Math.round((U[v * 2 + 1] - w0) / us * 65535)) })
  // 絵: 材質ごとの色の絵を格子に並べて 1 枚に
  const cw = Math.round(size / cols), ch = Math.round(size / rows), layers = [], nl = []; let alpha = false, hasN = false
  for (let m = 0; m < mats.length; m++) {
    const M = (g.materials || [])[mats[m]] || {}, pb = M.pbrMetallicRoughness || {}, t = pb.baseColorTexture; if (M.alphaMode && M.alphaMode !== 'OPAQUE' && leaf) alpha = true
    const f = (pb.baseColorFactor || [1, 1, 1, 1]).slice(0, 3).map((v) => Math.round(255 * Math.pow(v, 1 / 2.2)))
    const im = t ? sharp(path.join(dir, decodeURIComponent(g.images[g.textures[t.index].source].uri))).ensureAlpha().resize(cw, ch, { fit: 'fill' }) : sharp({ create: { width: cw, height: ch, channels: 4, background: { r: f[0], g: f[1], b: f[2], alpha: 1 } } })
    layers.push({ input: await im.png().toBuffer(), left: (m % cols) * cw, top: Math.floor(m / cols) * ch })
    if (M.normalTexture && !leaf) { hasN = true; nl.push({ input: await sharp(path.join(dir, decodeURIComponent(g.images[g.textures[M.normalTexture.index].source].uri))).removeAlpha().resize(cw, ch, { fit: 'fill' }).png().toBuffer(), left: (m % cols) * cw, top: Math.floor(m / cols) * ch }) }
  }
  let img = sharp({ create: { width: cw * cols, height: ch * rows, channels: 4, background: { r: 128, g: 128, b: 128, alpha: 1 } } }).composite(layers); img = sharp(await img.png().toBuffer()); if (!alpha) img = img.removeAlpha()
  const tex = await img.webp({ quality: 66, alphaQuality: 60, effort: 6 }).toBuffer()
  const nm = hasN && size >= 256 ? await sharp(await sharp({ create: { width: cw * cols, height: ch * rows, channels: 3, background: { r: 128, g: 128, b: 255 } } }).composite(nl).png().toBuffer()).resize(Math.min(256, cw * cols), Math.min(256, ch * rows), { fit: 'fill' }).webp({ quality: 60, effort: 6 }).toBuffer() : null
  return { id, n: vs.length, tris: out.length / 3, ext: +ext.toFixed(4), box: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].map((k) => +k.toFixed(3)), us: +us.toFixed(4), r: rough, m: metal, a: alpha ? 1 : 0, v: b64(v16), t: b64(u16), nr: b64(n8), i: b64(new Uint16Array(out)), tex: tex.toString('base64'), ...(nm ? { nm: nm.toString('base64') } : {}) }
}
const HUE = new Set(['herring', 'oakf', 'plank', 'grass'])   // 元の色味を残し、明るさだけそろえる（ほかは無彩色にして、材質の色で染める）
async function surface(name, [file, size, level, sat, q]) {
  let im = sharp(path.join(TX, file + '.jpg')).resize(size, size); if (sat !== 1) im = im.modulate({ saturation: Math.max(0.001, sat) })
  if (level) { const st = await sharp(await im.png().toBuffer()).stats(), m = st.channels.slice(0, 3).map((c) => c.mean), avg = (m[0] + m[1] + m[2]) / 3, k = m.map((c) => (level * 255) / (HUE.has(name) ? avg : c)); im = sharp(await im.png().toBuffer()).linear(k, [0, 0, 0]) }
  return (await im.webp({ quality: q, effort: 6 }).toBuffer()).toString('base64')
}
// 白い大理石（自作）: ゆがんだ筋を重ねる。端でつながる。0.8 m ごとの細い目地つき（1 枚 = 1.6 m）
async function marble(size = 512) {
  const per = (n, s) => { const g = new Float32Array(n * n); let a = s; for (let i = 0; i < g.length; i++) { a = (a * 16807) % 2147483647; g[i] = a / 2147483647 } return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), G = (p, r) => g[(((r % n) + n) % n) * n + (((p % n) + n) % n)]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v } }
  const o = [3, 6, 12, 24, 48].map((n, i) => per(n, 97 + i * 31)), f = (x, y) => o.reduce((a, k, i) => a + (k(x, y) - 0.5) * 0.5 ** i, 0), buf = Buffer.alloc(size * size * 3)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, w = f(u, v), w2 = f((u + 0.37) % 1, (v + 0.61) % 1), a = Math.abs(w + 0.35 * w2), b2 = Math.abs(w2 - 0.12), vein = Math.exp(-a * 26) * 0.42 * (0.5 + f((u + 0.2) % 1, v) * 1.2) + Math.exp(-b2 * 60) * 0.2, cloud = f((v + 0.13) % 1, u) * 0.07
    let c = 0.93 + cloud - Math.max(0, vein); const gx = (u * 2) % 1, gy = (v * 2) % 1, e = Math.min(gx, 1 - gx, gy, 1 - gy) * size / 2; if (e < 1) c *= 0.8
    buf[(y * size + x) * 3] = 255 * Math.min(1, c); buf[(y * size + x) * 3 + 1] = 255 * Math.min(1, c * 0.992); buf[(y * size + x) * 3 + 2] = 255 * Math.min(1, c * 0.975)
  }
  return (await sharp(buf, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 70 }).toBuffer()).toString('base64')
}
// 青いモザイクタイル（自作・プールと浴槽）。1 枚 = 0.8 m・32 個
async function mosaic(size = 256) {
  const n = 32, buf = Buffer.alloc(size * size * 3); let a = 7; const r = Array.from({ length: n * n }, () => { a = (a * 16807) % 2147483647; return a / 2147483647 })
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const s = size / n, k = r[Math.floor(y / s) * n + Math.floor(x / s)], e = Math.min(x % s, s - 1 - (x % s), y % s, s - 1 - (y % s)) < 1, c = e ? [205, 214, 214] : [70 + k * 60, 140 + k * 50, 165 + k * 45]; buf.set(c, (y * size + x) * 3) }
  return (await sharp(buf, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 60 }).toBuffer()).toString('base64')
}
// 木と生け垣（自作）: 葉のかたまりの絵を貼った板を、丸い形にちりばめる。法線は中心から外向き（やわらかく光る）
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647 } }
async function leafTex(size = 256) {
  const r = seeded(91); let sv = ''
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 100 + Math.sin(a) * d * 0.86, l = 13 + r() * 13, w = l * (0.36 + r() * 0.16), k = i / 150, g = 62 + k * 74 + r() * 22; sv += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(r() * 360).toFixed(0)})" d="M0 ${-l} C ${w} ${-l * 0.4} ${w} ${l * 0.5} 0 ${l} C ${-w} ${l * 0.5} ${-w} ${-l * 0.4} 0 ${-l}Z" fill="rgb(${(g * 0.62 + r() * 14) | 0},${g | 0},${(g * 0.34) | 0})"/><path transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" d="M0 0" />` }
  let bark = ''; for (let i = 0; i < 60; i++) { const g = 58 + r() * 44; bark += `<rect x="${(i * 256) / 60}" y="208" width="${3 + r() * 4}" height="48" fill="rgb(${g | 0},${(g * 0.82) | 0},${(g * 0.64) | 0})"/>` }
  return (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect x="0" y="206" width="256" height="50" fill="rgb(72,60,47)"/>${bark}${sv}</svg>`)).resize(size, size).webp({ quality: 70, alphaQuality: 70 }).toBuffer()).toString('base64')
}
function foliage(kind) {
  const r = seeded(kind === 'tree' ? 17 : 29), P = [], N = [], U = [], I = [], V = (p, n, u, v) => { P.push(...p); N.push(...n); U.push(u, v); return P.length / 3 - 1 }, nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const card = (c, n, s) => { const j = nz(n.map((v) => v + (r() - 0.5) * 0.9)), t = nz(cross(j, Math.abs(j[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(j, t), a = r() * 6.283, x = t.map((v, k) => (v * Math.cos(a) + b[k] * Math.sin(a)) * s), y = t.map((v, k) => (-v * Math.sin(a) + b[k] * Math.cos(a)) * s), q = [[-1, -1, 0, 0.78], [1, -1, 1, 0.78], [1, 1, 1, 0], [-1, 1, 0, 0]].map(([p, w, u, v]) => V(c.map((k, m) => k + x[m] * p + y[m] * w), n, u, v)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]) }
  const tube = (a, b, r0, r1) => { const d = nz(b.map((v, k) => v - a[k])), t = nz(cross(d, Math.abs(d[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0])), s = cross(d, t), n = 7, R = []; for (let i = 0; i <= n; i++) { const g = (i / n) * 6.283, m = t.map((v, k) => v * Math.cos(g) + s[k] * Math.sin(g)); R.push([V(a.map((v, k) => v + m[k] * r0), m, i / n, 0.99), V(b.map((v, k) => v + m[k] * r1), m, i / n, 0.83)]) } for (let i = 0; i < n; i++) I.push(R[i][0], R[i + 1][0], R[i + 1][1], R[i][0], R[i + 1][1], R[i][1]) }
  if (kind === 'tree') {
    tube([0, 0, 0], [0.05, 1.5, 0.02], 0.13, 0.09); tube([0.05, 1.45, 0.02], [0.55, 2.4, 0.2], 0.07, 0.03); tube([0.05, 1.45, 0.02], [-0.5, 2.5, -0.15], 0.07, 0.03); tube([0.05, 1.45, 0.02], [0.05, 2.9, -0.1], 0.08, 0.03)
    for (const [cx, cy, cz, R, n] of [[0, 2.75, 0, 0.95, 78], [0.75, 2.4, 0.25, 0.68, 46], [-0.7, 2.5, -0.2, 0.7, 48], [0.1, 2.35, -0.75, 0.62, 38], [-0.05, 2.3, 0.75, 0.62, 38], [0.1, 3.4, 0.05, 0.6, 36]]) for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q], c = [cx + d[0] * R * 0.9, cy + d[1] * R * 0.78, cz + d[2] * R * 0.9]; card(c, nz([c[0] * 0.8 + d[0] * 0.5, c[1] - 2.3 + d[1] * 0.4, c[2] * 0.8 + d[2] * 0.5]), 0.26 + r() * 0.1) }
  } else { // 1 m の生け垣
    for (let i = 0; i < 118; i++) { const f = i % 5, u = (r() - 0.5), v = r(), c = f === 0 || f === 4 ? [u, 0.82 + r() * 0.06, (r() - 0.5) * 0.56] : f === 1 ? [u, 0.08 + v * 0.74, 0.3] : f === 2 ? [u, 0.08 + v * 0.74, -0.3] : [u > 0 ? 0.47 : -0.47, 0.08 + v * 0.74, (r() - 0.5) * 0.56], n = f === 0 || f === 4 ? [u * 0.4, 1, c[2]] : f === 1 ? [u * 0.4, 0.35, 1] : f === 2 ? [u * 0.4, 0.35, -1] : [Math.sign(u), 0.35, 0]; card(c, nz(n), 0.15 + r() * 0.06) }
  }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]) } const ext = Math.max(...lo.map(Math.abs), ...hi.map(Math.abs))
  return { id: '自作', n: P.length / 3, tris: I.length / 3, ext: +ext.toFixed(4), box: hi.map((h, k) => +(h - lo[k]).toFixed(3)), us: 1, r: 0.85, m: 0, a: 1, v: b64(Int16Array.from(P, (v) => Math.round((v / ext) * 32767))), t: b64(Uint16Array.from(U, (v) => Math.round(v * 65535))), nr: b64(Int8Array.from(N, (v) => Math.round(v * 127))), i: b64(Uint16Array.from(I)) }
}
await MeshoptSimplifier.ready
if (process.env.SET === 'food') { const F = {}; for (const [k, v] of Object.entries(FOODS)) { F[k] = await model(k, v); console.log(k, F[k].tris, F[k].n, (JSON.stringify(F[k]).length / 1024).toFixed(0), 'KB', F[k].box.join('x')) } fs.writeFileSync(path.join(OUT, 'foods.json'), JSON.stringify(F)); process.exit(0) }
const only = process.env.ONLY && process.env.ONLY.split(','), M = {}, S = {}; let total = 0
for (const [k, v] of Object.entries(MODELS)) { if (only && !only.includes(k)) continue; try { M[k] = await model(k, v); const n = JSON.stringify(M[k]).length; total += n; console.log(k.padEnd(11), String(M[k].tris).padStart(5), 'tris', String(M[k].n).padStart(5), 'v', (n / 1024).toFixed(0).padStart(4), 'KB (絵', (M[k].tex.length / 1024).toFixed(0) + ')', M[k].box.join('x')) } catch (e) { console.log('NG', k, e.message) } }
const lt = await leafTex(); for (const k of ['tree', 'hedge']) { M[k] = { ...foliage(k), tex: k === 'tree' ? lt : '@tree' }; total += JSON.stringify(M[k]).length; console.log(k, M[k].tris, 'tris', M[k].box.join('x')) }
for (const [k, v] of Object.entries(SURFACES)) S[k] = await surface(k, v)
S.marble = await marble(); S.mosaic = await mosaic()
for (const [k, v] of Object.entries(S)) console.log(k, (v.length / 1024).toFixed(0), 'KB')
fs.writeFileSync(path.join(OUT, 'models.json'), JSON.stringify(M)); fs.writeFileSync(path.join(OUT, 'surfaces.json'), JSON.stringify(S))
console.log('models', (total / 1024).toFixed(0), 'KB / surfaces', (JSON.stringify(S).length / 1024).toFixed(0), 'KB')
