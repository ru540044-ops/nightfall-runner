// 街の住人の形と絵を、MakeHuman（CC0）の体・肌・服・髪から作る。手動で使う道具（ビルドでは動かない）。
//   使い方: 空のフォルダで `npm i meshoptimizer sharp` を入れ、その中から
//     node <この道具> <makehuman-data の public/data> <targets を置くフォルダ> <出力 assets/people>
//   targets は無ければ GitHub の makehuman（CC0）から取ってくる。出力: people.json
// 手順: 体に年齢・性別の変形を足す → 服と髪を体に合わせる → 腕を下ろす → 三角形を減らす → 使う所だけ絵を切り出して 1 枚に並べる
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { VARIANTS, CELLS, ATLAS } from './people_variants.mjs'
const req = createRequire(path.join(process.cwd(), 'x.js')), { MeshoptSimplifier } = req('meshoptimizer'), sharp = req('sharp')
const [DATA, TG, OUT] = process.argv.slice(2)
const J = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p))), b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }

// three.js の古い JSON（v3）の面 → 三角形 [頂点, UV, 材質]
function facesOf(d) {
  const f = d.faces, out = []; let i = 0
  while (i < f.length) { const t = f[i++], n = t & 1 ? 4 : 3, v = f.slice(i, i + n); i += n; let m = 0; if (t & 2) m = f[i++]; let u = v; if (t & 8) { u = f.slice(i, i + n); i += n } if (t & 16) i++; if (t & 32) i += n; out.push({ v, u, m }) }
  return out
}
async function target(name) {
  const f = path.join(TG, name + '.target')
  if (!fs.existsSync(f)) { const r = await fetch(`https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/targets/macrodetails/${name}.target`); if (!r.ok) throw new Error('取得できない: ' + name); fs.writeFileSync(f, await r.text()) }
  return fs.readFileSync(f, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/).map(Number))
}
const base = J('models/human_full_size.json'), BF = facesOf(base), NV = base.vertices.length / 3, matName = base.materials.map((m) => m.DbgName)
// 骨 → まとまり（脚・すね・腕・前腕・頭）。子孫の骨の重みを全部足す
const ROOTS = { legL: 'upperleg01.L', legR: 'upperleg01.R', shinL: 'lowerleg01.L', shinR: 'lowerleg01.R', armL: 'upperarm01.L', armR: 'upperarm01.R', foreL: 'lowerarm01.L', foreR: 'lowerarm01.R', head: 'neck02' }
const inGroup = Object.fromEntries(Object.entries(ROOTS).map(([g, r]) => { const s = new Set(); base.bones.forEach((b, i) => { let k = i; while (k >= 0) { if (base.bones[k].name === r) { s.add(i); break } k = base.bones[k].parent } }); return [g, s] }))
const GN = Object.keys(ROOTS), baseW = Array.from({ length: NV }, (_, v) => GN.map((g) => { let w = 0; for (let k = 0; k < 4; k++) if (inGroup[g].has(base.skinIndices[v * 4 + k])) w += base.skinWeights[v * 4 + k]; return Math.min(1, w) }))
const jointIdx = (n) => { const m = matName.indexOf('joint-' + n), s = new Set(); for (const f of BF) if (f.m === m) f.v.forEach((v) => s.add(v)); return [...s] }
const JO = { hipL: 'l-upper-leg', hipR: 'r-upper-leg', kneeL: 'l-knee', kneeR: 'r-knee', shL: 'l-shoulder', shR: 'r-shoulder', elL: 'l-elbow', elR: 'r-elbow', haL: 'l-hand', haR: 'r-hand', neck: 'neck', ankL: 'l-ankle' }
const jo = Object.fromEntries(Object.entries(JO).map(([k, n]) => [k, jointIdx(n)]))

async function build(name, o) {
  const P = Array.from({ length: NV }, (_, v) => base.vertices.slice(v * 3, v * 3 + 3))
  for (const [t, k] of o.targets) for (const [i, x, y, z] of await target(t)) { P[i][0] += x * k; P[i][1] += y * k; P[i][2] += z * k }
  const body = new Set(); for (const f of BF) if (matName[f.m] === 'body') f.v.forEach((v) => body.add(v))
  let y0 = 1e9, y1 = -1e9; for (const v of body) { y0 = Math.min(y0, P[v][1]); y1 = Math.max(y1, P[v][1]) }
  const S = o.h / (y1 - y0), ratio = (y1 - y0) / 16.6
  const pieces = [], hide = new Set()
  const fit = (dir, opt) => {
    const d = J(`proxies/${dir}/${path.basename(dir)}.json`), m = d.metadata, dv = m.deleteVerts || []; dv.forEach((v, i) => { if (v) hide.add(i) })
    const pos = m.ref_vIdxs.map((r, i) => [0, 1, 2].map((k) => r.reduce((a, v, j) => a + P[v][k] * m.weights[i][j], 0) + m.offsets[i][k] * ratio * (opt.fat || 1)))
    const w = m.ref_vIdxs.map((r, i) => GN.map((_, g) => r.reduce((a, v, j) => a + baseW[v][g] * m.weights[i][j], 0)))
    pieces.push({ pos, w, faces: facesOf(d), uv: d.uvs[0], ...opt })
  }
  for (const [dir, opt] of o.wear) fit(dir, opt)
  const bf = BF.filter((f) => matName[f.m] === 'body' && !f.v.every((v) => hide.has(v))), isHead = (f) => f.v.every((v) => baseW[v][8] > 0.5)
  pieces.unshift({ pos: P, w: baseW, faces: bf.filter(isHead), uv: base.uvs[0], cell: 'head', tris: o.headTris || 900, tex: o.skin, kind: 'skin' }, { pos: P, w: baseW, faces: bf.filter((f) => !isHead(f)), uv: base.uvs[0], cell: 'arms', tris: o.armTris || 520, tex: o.skin, kind: 'skin' })
  // 関節の位置と、腕を下ろす姿勢
  const at = (k) => [0, 1, 2].map((c) => jo[k].reduce((a, v) => a + P[v][c], 0) / jo[k].length), piv = Object.fromEntries(Object.keys(jo).map((k) => [k, at(k)]))
  const rotZ = (p, c, a) => { const s = Math.sin(a), q = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * q - y * s, c[1] + x * s + y * q, p[2]] }, rotX = (p, c, a) => { const s = Math.sin(a), q = Math.cos(a), y = p[1] - c[1], z = p[2] - c[2]; return [p[0], c[1] + y * q - z * s, c[2] + y * s + z * q] }
  const down = (L) => { const a = piv['sh' + L], b = piv['el' + L], g = Math.atan2(b[1] - a[1], b[0] - a[0]), want = L === 'L' ? -Math.PI / 2 + (o.armOut ?? 0.15) : -Math.PI / 2 - (o.armOut ?? 0.15); let d = want - g; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d }
  const dl = down('L'), dr = down('R'), fore = {}
  const pose = (p, w) => { p = rotZ(p, piv.shL, dl * w[4]); p = rotZ(p, piv.shR, dr * w[5]); return p }
  const elL = pose(piv.elL, [0, 0, 0, 0, 1, 0]), elR = pose(piv.elR, [0, 0, 0, 0, 0, 1]), haL = pose(piv.haL, [0, 0, 0, 0, 1, 0]), haR = pose(piv.haR, [0, 0, 0, 0, 0, 1])
  fore.L = -Math.PI / 2 + 0.02 - Math.atan2(haL[1] - elL[1], haL[0] - elL[0]); fore.R = -Math.PI / 2 - 0.02 - Math.atan2(haR[1] - elR[1], haR[0] - elR[0]); for (const k of ['L', 'R']) { while (fore[k] > Math.PI) fore[k] -= 2 * Math.PI; while (fore[k] < -Math.PI) fore[k] += 2 * Math.PI }
  const legIn = (piv.ankL[0] - piv.hipL[0] * (o.stance ?? 0.92)) / (piv.hipL[1] - piv.ankL[1])   // 開いた足を閉じる角度
  const full = (p, w) => { p = rotZ(rotZ(p, piv.hipL, -legIn * w[0]), piv.hipR, legIn * w[1]); p = pose(p, w); p = rotZ(p, elL, fore.L * w[6]); p = rotZ(p, elR, fore.R * w[7]); return rotX(rotX(p, elL, -0.22 * w[6]), elR, -0.22 * w[7]) }
  const world = (p) => [p[0] * S, (p[1] - y0) * S, p[2] * S]
  // 部品ごとに三角形を減らして 1 つにまとめる
  const V = [], I = [], mean = {}
  const layers = []
  for (const pc of pieces) {
    const cell = CELLS[pc.cell], pos = [], nor = [], uv = [], ws = [], idx = [], seen = new Map(), N = new Map(), tri = []
    for (const f of pc.faces) { const q = f.v.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]; for (const t of q) tri.push(t.map((k) => [f.v[k], f.u[k]])) }
    if (!tri.length) continue
    const wp = new Map(), W = (v) => { let r = wp.get(v); if (!r) wp.set(v, (r = world(full(pc.pos[v], pc.w[v])))); return r }
    for (const t of tri) { const [a, b, c] = t.map(([v]) => W(v)), n = cross(b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])); for (const [v] of t) { const m = N.get(v) || [0, 0, 0]; N.set(v, m.map((x, k) => x + n[k])) } }
    let ua = 1e9, va = 1e9, ub = -1e9, vb = -1e9; for (const t of tri) for (const [, u] of t) { const x = pc.uv[u * 2], y = pc.uv[u * 2 + 1]; ua = Math.min(ua, x); ub = Math.max(ub, x); va = Math.min(va, y); vb = Math.max(vb, y) }
    const pad = 0.004; ua = Math.max(0, ua - pad); va = Math.max(0, va - pad); ub = Math.min(1, ub + pad); vb = Math.min(1, vb + pad)
    for (const t of tri) for (const [v, u] of t) { const key = v + ':' + u; let i = seen.get(key); if (i === undefined) { i = pos.length / 3; seen.set(key, i); pos.push(...W(v)); nor.push(...nz(N.get(v))); uv.push((pc.uv[u * 2] - ua) / (ub - ua), 1 - (pc.uv[u * 2 + 1] - va) / (vb - va)); ws.push(pc.w[v]) } idx.push(i) }
    let ix = new Uint32Array(idx)
    if (ix.length / 3 > pc.tris) {
      const at5 = new Float32Array(pos.length / 3 * 5); for (let i = 0; i < pos.length / 3; i++) at5.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5)
      let best = ix; for (const [k, fl] of [[0.25, []], [0.12, ['Permissive']], [0.05, ['Permissive', 'Prune']]]) for (const e of [0.01, 0.03, 0.08, 0.2]) { const r = MeshoptSimplifier.simplifyWithAttributes(ix, new Float32Array(pos), 3, at5, 5, [k, k, k, k * 2, k * 2], null, pc.tris * 3, e, fl)[0]; if (r.length < best.length && r.length / 3 > pc.tris * 0.6) best = r; if (best.length / 3 < pc.tris * 1.1) break }
      ix = best
    }
    // 絵を切り出して升目に置く。色を染めるための平均の明るさも測る
    const file = path.join(DATA, pc.tex), md = await sharp(file).metadata(), rect = { left: Math.floor(ua * md.width), top: Math.floor((1 - vb) * md.height), width: Math.max(2, Math.ceil((ub - ua) * md.width)), height: Math.max(2, Math.ceil((vb - va) * md.height)) }; rect.width = Math.min(rect.width, md.width - rect.left); rect.height = Math.min(rect.height, md.height - rect.top)
    let im = sharp(file).ensureAlpha(); if (pc.patch) im = sharp(await im.composite(await Promise.all(pc.patch.map(async ([sx, sy, w, h, dx, dy]) => ({ input: await sharp(file).extract({ left: Math.round(sx * md.width), top: Math.round(sy * md.height), width: Math.round(w * md.width), height: Math.round(h * md.height) }).png().toBuffer(), left: Math.round(dx * md.width), top: Math.round(dy * md.height) })))).png().toBuffer())
    im = sharp(await im.extract(rect).resize(cell[2], cell[3], { fit: 'fill' }).png().toBuffer()); if (pc.lift) im = sharp(await im.gamma(pc.lift).png().toBuffer())
    layers.push({ input: await im.png().toBuffer(), left: cell[0], top: cell[1] })
    const raw = await im.raw().toBuffer(), lum = (u, v) => { const x = Math.min(cell[2] - 1, Math.max(0, Math.round(u * cell[2]))), y = Math.min(cell[3] - 1, Math.max(0, Math.round(v * cell[3]))), i = (y * cell[2] + x) * 4; return [0.3, 0.59, 0.11].reduce((a, k, c) => a + k * (raw[i + c] / 255) ** 2.2, 0) }
    const map = new Map()
    for (const i of ix) {
      if (!map.has(i)) {
        const w = ws[i], bottom = Math.max(w[0], w[1], w[2], w[3]) > 0.35 || pos[i * 3 + 1] < o.h * 0.545, kind = pc.kind === 'cloth' ? (pc.one ? 'top' : bottom ? 'bot' : 'top') : pc.kind, p = [cell[0] + 0.5 + uv[i * 2] * (cell[2] - 1), cell[1] + 0.5 + uv[i * 2 + 1] * (cell[3] - 1)]
        ;(mean[kind] ||= []).push(lum(uv[i * 2], uv[i * 2 + 1])); map.set(i, V.length)
        V.push({ p: pos.slice(i * 3, i * 3 + 3), n: nor.slice(i * 3, i * 3 + 3), u: [p[0] / ATLAS[0], p[1] / ATLAS[1]], w, kind })
      } I.push(map.get(i))
    }
  }
  // 遠くの形: 同じ頂点を使い、三角形だけ減らす
  const Vp = new Float32Array(V.flatMap((v) => v.p)), Va = new Float32Array(V.flatMap((v) => [...v.n, ...v.u])); let low = new Uint32Array(I)
  for (const e of [0.03, 0.08, 0.2, 0.5]) { const r = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I), Vp, 3, Va, 5, [0.05, 0.05, 0.05, 0.15, 0.15], null, o.low * 3, e, ['Permissive', 'Prune'])[0]; if (r.length / 3 >= o.low * 0.7 && r.length < low.length) low = r }
  const ext = Math.max(...Vp.map(Math.abs)), CODE = { skin: 0, hair: 60, top: 120, bot: 180, shoe: 240 }
  const med = (a) => +Math.max(0.01, (a || [0.2]).reduce((p, x) => p + x, 0) / (a || [0]).length).toFixed(3)
  const base1 = await sharp({ create: { width: ATLAS[0], height: ATLAS[1], channels: 4, background: { r: 60, g: 50, b: 45, alpha: 1 } } }).composite(await Promise.all(layers.map(async (l) => l))).png().toBuffer()
  // 升目の外の透明は髪とまつ毛だけ残す（ほかは不透明にする）
  const { data, info } = await sharp(base1).raw().toBuffer({ resolveWithObject: true }); const src = await Promise.all(layers.map(async (l) => ({ ...l, ...(await sharp(l.input).raw().toBuffer({ resolveWithObject: true })) })))
  for (const l of src) for (let y = 0; y < l.info.height; y++) for (let x = 0; x < l.info.width; x++) { const i = ((l.top + y) * info.width + l.left + x) * 4, k = (y * l.info.width + x) * 4; for (let c = 0; c < 4; c++) data[i + c] = l.data[k + c] }
  const alphaCells = pieces.filter((p) => p.alpha).map((p) => CELLS[p.cell]); for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (!alphaCells.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h)) data[(y * info.width + x) * 4 + 3] = 255
  const tex = await sharp(data, { raw: info }).webp({ quality: 68, alphaQuality: 60, effort: 6 }).toBuffer()
  const i8 = (a) => Int8Array.from(a, (v) => Math.max(-127, Math.min(127, Math.round(v * 127)))), W2 = (k) => world(k).map((v) => +v.toFixed(4))
  const out = { h: o.h, sex: o.sex, n: V.length, tris: I.length / 3, low: low.length / 3, ext: +ext.toFixed(4), piv: { hip: W2(piv.hipL), knee: W2(rotZ(piv.kneeL, piv.hipL, -legIn)), sh: W2(piv.shL), el: W2(elL), neck: W2(piv.neck) }, mean: { top: med(mean.top), bot: med(mean.bot || mean.top), hair: med(mean.hair) },
    v: b64(Int16Array.from(Vp, (v) => Math.round((v / ext) * 32767))), t: b64(Uint16Array.from(V.flatMap((v) => v.u), (v) => Math.round(v * 65535))), nr: b64(i8(V.flatMap((v) => v.n))), w: b64(i8(V.flatMap(({ w }) => [w[0] - w[1], Math.max(w[2], w[3]), w[4] - w[5], Math.max(w[6], w[7])]))), k: b64(Uint8Array.from(V.flatMap((v) => [Math.round(v.w[8] * 255), CODE[v.kind]]))),
    i: b64(Uint16Array.from(I)), j: b64(Uint16Array.from(low)), tex: tex.toString('base64') }
  console.log(name.padEnd(8), out.n, 'v', out.tris, 'tris /', out.low, 'low', (JSON.stringify(out).length / 1024).toFixed(0), 'KB（絵', (out.tex.length / 1024).toFixed(0), 'KB）', JSON.stringify(out.mean), JSON.stringify(out.piv)); fs.writeFileSync(path.join(TG, name + '.png'), await sharp(data, { raw: info }).png().toBuffer())
  return out
}
await MeshoptSimplifier.ready; const R = {}, only = process.env.ONLY && process.env.ONLY.split(',')
for (const [k, v] of Object.entries(VARIANTS)) if (!only || only.includes(k)) R[k] = await build(k, v)
if (!only) { fs.writeFileSync(path.join(OUT, 'people.json'), JSON.stringify(R)); console.log('合計', (JSON.stringify(R).length / 1024).toFixed(0), 'KB') } else fs.writeFileSync(path.join(TG, 'only.json'), JSON.stringify(R))
