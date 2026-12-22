// 敵の「もとの体」。MakeHuman（CC0）の体に変形と姿勢を付け、服も体に合わせて、三角形の網で返す。長さは m、足もとが y=0、正面が +z。
import fs from 'node:fs'
import path from 'node:path'
import { sub, dot, cross, nz, len, cl } from './sdf.mjs'
export const GN = ['legL', 'legR', 'shinL', 'shinR', 'armL', 'armR', 'foreL', 'foreR', 'head', 'jaw', 'finL', 'finR']
const ROOTS = { legL: 'upperleg01.L', legR: 'upperleg01.R', shinL: 'lowerleg01.L', shinR: 'lowerleg01.R', armL: 'upperarm01.L', armR: 'upperarm01.R', foreL: 'lowerarm01.L', foreR: 'lowerarm01.R', head: 'neck02', jaw: 'jaw' }
const JOINTS = { hipL: 'l-upper-leg', hipR: 'r-upper-leg', kneeL: 'l-knee', kneeR: 'r-knee', ankL: 'l-ankle', ankR: 'r-ankle', shL: 'l-shoulder', shR: 'r-shoulder', elL: 'l-elbow', elR: 'r-elbow', haL: 'l-hand', haR: 'r-hand', neck: 'neck', head: 'head', top: 'head-2', jaw: 'jaw', mouth: 'mouth', eyeL: 'l-eye', eyeR: 'r-eye', pelvis: 'pelvis', sp1: 'spine-1', sp2: 'spine-2', sp3: 'spine-3', sp4: 'spine-4', tup: 'helper-upper-teeth', tlo: 'helper-lower-teeth' }   // あごの回る中心は耳の下（head の少し下）
for (const s of ['l', 'r']) for (let f = 1; f < 6; f++) for (let k = 1; k < 5; k++) JOINTS[`f${f}${k}${s.toUpperCase()}`] = `${s}-finger-${f}-${k}`

export function facesOf(d) { const f = d.faces, out = []; let i = 0; while (i < f.length) { const t = f[i++], n = t & 1 ? 4 : 3, v = f.slice(i, i + n); i += n; let m = 0; if (t & 2) m = f[i++]; let u = v; if (t & 8) { u = f.slice(i, i + n); i += n } if (t & 16) i++; if (t & 32) i += n; out.push({ v, u, m }) } return out }
export const rot = (p, c, ax, a) => { const s = Math.sin(a), q = Math.cos(a), d = sub(p, c), x = cross(ax, d), k = dot(ax, d) * (1 - q); return [0, 1, 2].map((i) => c[i] + d[i] * q + x[i] * s + ax[i] * k) }

let M = null
function load(DATA) {
  if (M) return M; const base = JSON.parse(fs.readFileSync(path.join(DATA, 'models/human_full_size.json'))), F = facesOf(base), NV = base.vertices.length / 3, mat = base.materials.map((m) => m.DbgName), B = base.bones
  const under = (root) => { const s = new Set(); B.forEach((b, i) => { let k = i; while (k >= 0) { if (B[k].name === root) { s.add(i); break } k = B[k].parent } }); return s }
  const sets = GN.map((g) => (ROOTS[g] ? under(ROOTS[g]) : new Set(B.map((b, i) => i).filter((i) => /^(finger|metacarpal)/.test(B[i].name) && B[i].name.endsWith('.' + g[3])))))
  const seg = {}; for (const s of ['L', 'R']) for (let f = 1; f < 6; f++) for (let k = 1; k < 4; k++) seg[`f${f}${k}${s}`] = under(`finger${f}-${k}.${s}`)
  const wOf = (v, set) => { let w = 0; for (let k = 0; k < 4; k++) if (set.has(base.skinIndices[v * 4 + k])) w += base.skinWeights[v * 4 + k]; return Math.min(1, w) }
  const W = Array.from({ length: NV }, (_, v) => sets.map((s) => wOf(v, s))), FW = Object.fromEntries(Object.entries(seg).map(([k, s]) => [k, Array.from({ length: NV }, (_, v) => wOf(v, s))]))
  const ji = {}; for (const [k, n] of Object.entries(JOINTS)) { const m = mat.indexOf(n.startsWith('helper') ? n : 'joint-' + n), s = new Set(); for (const f of F) if (f.m === m) f.v.forEach((v) => s.add(v)); ji[k] = [...s] }
  return (M = { base, F, NV, mat, W, FW, ji, DATA })
}
const target = async (TG, name) => {
  const f = path.join(TG, name + '.target'); if (!fs.existsSync(f)) { const r = await fetch(`https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/targets/macrodetails/${name}.target`); if (!r.ok) throw new Error('取得できない: ' + name); fs.writeFileSync(f, await r.text()) }
  return fs.readFileSync(f, 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/).map(Number))
}
const U = (sex, age, mus, wt) => `universal-${sex}-${age}-${mus}muscle-${wt}weight`

/** o: { h, targets:[[名前,量]], arm:開き, elbow, curl, jaw:あごの開き, stance, morph(p, w, J), wear:[服] } */
export async function buildBody(o, DATA, TG) {
  const m = load(DATA), { base, F, NV, mat } = m, P = Array.from({ length: NV }, (_, v) => base.vertices.slice(v * 3, v * 3 + 3)), J = {}
  for (const [t, k] of o.targets) for (const [i, x, y, z] of await target(TG, Array.isArray(t) ? U(...t) : t)) { P[i][0] += x * k; P[i][1] += y * k; P[i][2] += z * k }
  const body = F.filter((f) => mat[f.m] === 'body'), used = new Set(body.flatMap((f) => f.v)); let y0 = 1e9, y1 = -1e9; for (const v of used) { y0 = Math.min(y0, P[v][1]); y1 = Math.max(y1, P[v][1]) }
  const S = o.h / (y1 - y0), ratio = (y1 - y0) / 16.6, joint = (k) => { const l = m.ji[k]; return [0, 1, 2].map((c) => l.reduce((a, v) => a + P[v][c], 0) / l.length) }
  const R = Object.fromEntries(Object.keys(JOINTS).map((k) => [k, joint(k)])), Z = [0, 0, 1], X = [1, 0, 0], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  // 姿勢: 指を曲げる → 腕を下ろす → 肘・脚・あご。w = GN の重み、fw = 指の節の重み
  const out = o.arm ?? 0.3, down = { L: wrap(-Math.PI / 2 + out - Math.atan2(R.elL[1] - R.shL[1], R.elL[0] - R.shL[0])), R: wrap(-Math.PI / 2 - out - Math.atan2(R.elR[1] - R.shR[1], R.elR[0] - R.shR[0])) }
  const fore = { L: wrap(-Math.PI / 2 + out * 0.6 - Math.atan2(R.haL[1] - R.elL[1], R.haL[0] - R.elL[0]) - down.L), R: wrap(-Math.PI / 2 - out * 0.6 - Math.atan2(R.haR[1] - R.elR[1], R.haR[0] - R.elR[0]) - down.R) }
  const legA = Object.fromEntries(['L', 'R'].map((s) => [s, wrap(-Math.PI / 2 + (s === 'L' ? 1 : -1) * (o.stance ?? 0.045) - Math.atan2(R['ank' + s][1] - R['hip' + s][1], R['ank' + s][0] - R['hip' + s][0]))]))
  const curlAx = {}; for (const s of ['L', 'R']) for (let f = 1; f < 6; f++) { const d = nz(sub(R[`f${f}4${s}`], R[`f${f}1${s}`])), side = nz(sub(R[`f2${1}${s}`], R[`f5${1}${s}`])), pn = nz(cross(d, side)); curlAx[`${f}${s}`] = f === 1 ? nz(cross(d, nz(cross(d, side)))) : nz(cross(pn, d)) }
  const nat = {}, natural = (s, e) => (nat[s] ??= ((q) => Math.atan2(q[2] - e[2], e[1] - q[1]))(rot(rot(R['ha' + s], R['sh' + s], Z, down[s]), e, Z, fore[s])))   // もとの肘の曲がり
  const curl = o.curl ?? 0.35, pose = (p0, w, fw) => {
    let p = p0; if (fw) for (const s of ['L', 'R']) for (let f = 1; f < 6; f++) for (let k = 3; k > 0; k--) { const q = fw(`f${f}${k}${s}`); if (q > 0.01) p = rot(p, R[`f${f}${k}${s}`], curlAx[`${f}${s}`], q * curl * (f === 1 ? 0.5 : 1) * (s === 'L' ? 1 : 1)) }
    if (w[9] > 0.01) p = rot(p, [0, R.head[1] - 0.012 / S, R.head[2]], X, w[9] * (o.jaw ?? 0.2))
    if (w[8] > 0.01 && o.neck) p = rot(p, R.neck, X, w[8] * o.neck)
    for (const [s, a, f, l, k] of [['L', 4, 6, 0, 2], ['R', 5, 7, 1, 3]]) {
      const e = rot(R['el' + s], R['sh' + s], Z, down[s]); p = rot(p, R['sh' + s], Z, w[a] * down[s]); p = rot(p, e, Z, w[f] * fore[s]); p = rot(p, e, X, w[f] * (natural(s, e) - (o.elbow ?? 0.25)))
      if (w[l] > 0.01) p = rot(p, R['hip' + s], Z, w[l] * legA[s])
    } return p
  }
  const world = (p) => [p[0] * S, (p[1] - y0) * S, p[2] * S], jw = (k) => { const s = k.slice(-1), w = GN.map(() => 0); if (/^(el|ha|f\d)/.test(k)) w[s === 'L' ? 4 : 5] = 1; if (/^(ha|f\d)/.test(k)) w[s === 'L' ? 6 : 7] = 1; if (/^(knee|ank)/.test(k)) w[s === 'L' ? 0 : 1] = 1; if (/^(eye|mouth|head|top|jaw|tup|tlo)/.test(k)) w[8] = 1; if (k === 'tlo') w[9] = 1; return w }
  const fj = (k) => (k[0] === 'f' ? (q) => (q.slice(-1) === k.slice(-1) && q[1] === k[1] && +q[2] < +k[2] ? 1 : 0) : null), morph = o.morph || ((p) => p)
  const raw = {}; for (const k of Object.keys(JOINTS)) raw[k] = world(pose(R[k], jw(k), fj(k))); for (const k of Object.keys(JOINTS)) J[k] = morph([...raw[k]], jw(k), raw)
  const mesh = (pos, wt, fw, faces, uv) => { const tri = [], tu = []; for (const f of faces) for (const t of f.v.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) { tri.push(t.map((k) => f.v[k])); tu.push(t.map((k) => [uv[f.u[k] * 2], 1 - uv[f.u[k] * 2 + 1]])) } const Q = pos.map((p, i) => (p ? morph(world(pose(p, wt[i], fw && ((k) => fw(k, i)))), wt[i], raw) : [0, -9, 0])); return { P: Q, W: wt, tri, tu } }
  const skin = mesh(P.map((p, v) => (used.has(v) ? p : null)), m.W, (k, i) => m.FW[k][i], body, base.uvs[0])
  const cloth = (o.wear || []).map((c) => {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, `proxies/${c.id}/${path.basename(c.id)}.json`))), e = d.metadata
    const pos = e.ref_vIdxs.map((r, i) => [0, 1, 2].map((k) => r.reduce((a, v, j) => a + P[v][k] * e.weights[i][j], 0) + e.offsets[i][k] * ratio * (c.fat || 1))), w = e.ref_vIdxs.map((r, i) => GN.map((_, g) => r.reduce((a, v, j) => a + m.W[v][g] * e.weights[i][j], 0)))
    return { ...c, mesh: mesh(pos, w, null, facesOf(d), d.uvs[0]), tex: path.join(DATA, c.tex || `proxies/${c.id}/textures/${path.basename(c.id)}_diffuse.png`) }
  })
  return { J, skin, cloth, S, h: o.h, headScale: o.headScale }
}
