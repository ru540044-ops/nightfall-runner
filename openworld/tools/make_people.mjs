// 街の人の形・骨・絵を、MakeHuman（CC0）の体・肌・服・髪から作る。手動で使う道具（ビルドでは動かない）。
//   使い方: meshoptimizer と sharp の入ったフォルダの中から
//     node <この道具> <makehuman-data の public/data> <targets のフォルダ> <出力 openworld/public/people>
//   出力: <名前>.bin（形・骨の重み・三角形 3 段）、<名前>.webp（絵）、<名前>_n.webp（服のしわの凹凸）、people.json（骨の位置など）
// 手順: 体に年齢・性別の変形を足す → 服と髪を体に合わせる → 腕を下ろす → 三角形を減らす → 使う所だけ絵を切り出して 1 枚に並べる
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ATLAS, CELLS, VARIANTS } from './people_table.mjs';

const req = createRequire(path.join(process.cwd(), 'x.js')), { MeshoptSimplifier } = req('meshoptimizer'), sharp = req('sharp'), [DATA, TG, OUT] = process.argv.slice(2), J = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p)));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
function facesOf(d) { const f = d.faces, out = []; let i = 0; while (i < f.length) { const t = f[i++], n = t & 1 ? 4 : 3, v = f.slice(i, i + n); i += n; let m = 0; if (t & 2) m = f[i++]; let u = v; if (t & 8) { u = f.slice(i, i + n); i += n; } if (t & 16) i++; if (t & 32) i += n; out.push({ v, u, m }); } return out; }
const target = (name) => fs.readFileSync(path.join(TG, name + '.target'), 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/).map(Number));
const base = J('models/human_full_size.json'), BF = facesOf(base), NV = base.vertices.length / 3, matName = base.materials.map((m) => m.DbgName);

/** 骨: 名前 → [親, この骨に入れる元の骨, 関節の位置を取る印] */
export const BONES = [
  ['hips', -1, ['root', 'pelvis.L', 'pelvis.R', 'spine05'], 'pelvis'], ['spine', 0, ['spine04', 'spine03'], 'spine-3'], ['chest', 1, ['spine02', 'spine01'], 'spine-2'], ['neck', 2, ['neck01', 'neck02', 'neck03'], 'neck'], ['head', 3, ['head'], 'head'],
  ['clavL', 2, ['clavicle.L', 'shoulder01.L'], 'l-clavicle'], ['armL', 5, ['upperarm01.L'], 'l-shoulder'], ['foreL', 6, ['lowerarm01.L'], 'l-elbow'], ['handL', 7, ['wrist.L'], 'l-hand'], ['clavR', 2, ['clavicle.R', 'shoulder01.R'], 'r-clavicle'], ['armR', 9, ['upperarm01.R'], 'r-shoulder'], ['foreR', 10, ['lowerarm01.R'], 'r-elbow'], ['handR', 11, ['wrist.R'], 'r-hand'],
  ['legL', 0, ['upperleg01.L'], 'l-upper-leg'], ['shinL', 13, ['lowerleg01.L'], 'l-knee'], ['footL', 14, ['foot.L'], 'l-ankle'], ['toeL', 15, ['toe1-1.L', 'toe2-1.L', 'toe3-1.L', 'toe4-1.L', 'toe5-1.L'], 'l-foot-1'], ['legR', 0, ['upperleg01.R'], 'r-upper-leg'], ['shinR', 17, ['lowerleg01.R'], 'r-knee'], ['footR', 18, ['foot.R'], 'r-ankle'], ['toeR', 19, ['toe1-1.R', 'toe2-1.R', 'toe3-1.R', 'toe4-1.R', 'toe5-1.R'], 'r-foot-1'],
];
const NB = BONES.length, IX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), own = new Map(BONES.flatMap((b, i) => b[2].map((n) => [n, i])));
const boneOf = base.bones.map((_, i) => { let k = i; while (k >= 0) { const n = base.bones[k].name.replace('____head', ''); if (own.has(n)) return own.get(n); k = base.bones[k].parent; } return 0; });
const baseW = Array.from({ length: NV }, (_, v) => { const w = new Array(NB).fill(0); for (let k = 0; k < 4; k++) w[boneOf[base.skinIndices[v * 4 + k]]] += base.skinWeights[v * 4 + k]; const s = w.reduce((a, b) => a + b, 0); return s > 0 ? w.map((q) => q / s) : (w[0] = 1, w); });
const jointIdx = (n) => { const m = matName.indexOf('joint-' + n), s = new Set(); for (const f of BF) if (f.m === m) f.v.forEach((v) => s.add(v)); return [...s]; }, JV = BONES.map((b) => jointIdx(b[3])), EXTRA = { toeEndL: jointIdx('l-foot-2'), toeEndR: jointIdx('r-foot-2'), top: jointIdx('head-2') };
const under = (r) => { const s = new Set([IX[r]]); BONES.forEach((b, i) => { if (s.has(b[1])) s.add(i); }); return [...s]; }, SUB = Object.fromEntries(['armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'footL', 'footR'].map((k) => [k, under(k)])), sum = (w, k) => SUB[k].reduce((a, i) => a + w[i], 0);

async function build(name, o) {
  const P = Array.from({ length: NV }, (_, v) => base.vertices.slice(v * 3, v * 3 + 3)); for (const [t, k] of o.targets) for (const [i, x, y, z] of target(t)) { P[i][0] += x * k; P[i][1] += y * k; P[i][2] += z * k; }
  const body = new Set(); for (const f of BF) if (matName[f.m] === 'body') f.v.forEach((v) => body.add(v)); let y0 = 1e9, y1 = -1e9; for (const v of body) { y0 = Math.min(y0, P[v][1]); y1 = Math.max(y1, P[v][1]); }
  const S = o.h / (y1 - y0), ratio = (y1 - y0) / 16.6, pieces = [], hide = new Set();
  for (const [dir, opt] of o.wear) {
    const d = J(`proxies/${dir}/${path.basename(dir)}.json`), m = d.metadata; (m.deleteVerts || []).forEach((v, i) => { if (v) hide.add(i); });
    pieces.push({ pos: m.ref_vIdxs.map((r, i) => [0, 1, 2].map((k) => r.reduce((a, v, j) => a + P[v][k] * m.weights[i][j], 0) + m.offsets[i][k] * ratio)), w: m.ref_vIdxs.map((r, i) => Array.from({ length: NB }, (_, g) => Math.max(0, r.reduce((a, v, j) => a + baseW[v][g] * m.weights[i][j], 0)))), faces: facesOf(d), uv: d.uvs[0], ...opt });
  }
  const bf = BF.filter((f) => matName[f.m] === 'body' && !f.v.every((v) => hide.has(v))), isHead = (f) => f.v.every((v) => baseW[v][IX.head] + baseW[v][IX.neck] > 0.5);
  pieces.unshift({ pos: P, w: baseW, faces: bf.filter(isHead), uv: base.uvs[0], cell: 'head', tris: 3000, tex: o.skin, kind: 'skin' }, { pos: P, w: baseW, faces: bf.filter((f) => !isHead(f)), uv: base.uvs[0], cell: 'arms', tris: 2200, tex: o.skin, kind: 'skin' });
  // 腕を下ろして足を閉じた、立っている姿勢にする
  const at = (l) => [0, 1, 2].map((c) => l.reduce((a, v) => a + P[v][c], 0) / l.length), pv = JV.map(at), rotZ = (p, c, a) => { const s = Math.sin(a), q = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * q - y * s, c[1] + x * s + y * q, p[2]]; }, wrap = (d) => d - Math.round(d / 6.283185) * 6.283185;
  const sh = [pv[IX.armL], pv[IX.armR]], el = [pv[IX.foreL], pv[IX.foreR]], ha = [pv[IX.handL], pv[IX.handR]], out = [0.13, -0.13], up = [0, 1].map((i) => wrap(-1.5708 + out[i] - Math.atan2(el[i][1] - sh[i][1], el[i][0] - sh[i][0]))), e2 = [0, 1].map((i) => rotZ(el[i], sh[i], up[i])), h2 = [0, 1].map((i) => rotZ(ha[i], sh[i], up[i])), fo = [0, 1].map((i) => wrap(-1.5708 + out[i] * 0.4 - Math.atan2(h2[i][1] - e2[i][1], h2[i][0] - e2[i][0])));
  const hip = [pv[IX.legL], pv[IX.legR]], ank = [pv[IX.footL], pv[IX.footR]], legA = (ank[0][0] - hip[0][0] * 0.9) / (hip[0][1] - ank[0][1]);
  // 元の体はひじが前へ曲がっているので、まっすぐに近づける
  const rotX = (p, c, a) => { const s = Math.sin(a), q = Math.cos(a), y = p[1] - c[1], z = p[2] - c[2]; return [p[0], c[1] + y * q - z * s, c[2] + y * s + z * q]; }, bend = [0, 1].map((i) => Math.atan2(h2[i][2] - e2[i][2], e2[i][1] - h2[i][1]) - 0.12);
  const full = (p, w) => { p = rotZ(rotZ(p, hip[0], -legA * sum(w, 'legL')), hip[1], legA * sum(w, 'legR')); p = rotZ(rotZ(p, sh[0], up[0] * sum(w, 'armL')), sh[1], up[1] * sum(w, 'armR')); p = rotZ(rotZ(p, e2[0], fo[0] * sum(w, 'foreL')), e2[1], fo[1] * sum(w, 'foreR')); return rotX(rotX(p, e2[0], bend[0] * sum(w, 'foreL')), e2[1], bend[1] * sum(w, 'foreR')); }, world = (p) => [p[0] * S, (p[1] - y0) * S, p[2] * S];
  const unit = (i) => { const w = new Array(NB).fill(0); w[i] = 1; return w; }, piv = pv.map((p, i) => world(full(p, unit(BONES[i][1] < 0 ? 0 : ['armL', 'armR', 'legL', 'legR'].includes(BONES[i][0]) ? BONES[i][1] : i)))), ends = { toeEndL: world(full(at(EXTRA.toeEndL), unit(IX.toeL))), toeEndR: world(full(at(EXTRA.toeEndR), unit(IX.toeR))), top: world(at(EXTRA.top)) };
  const V = [], I = [], mean = {}, layers = [], bumps = [];
  for (const pc of pieces) {
    const cell = CELLS[pc.cell], pos = [], nor = [], uv = [], ws = [], pt = [], idx = [], seen = new Map(), N = new Map(), tri = []; for (const f of pc.faces) for (const t of f.v.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) tri.push(t.map((k) => [f.v[k], f.u[k]])); if (!tri.length) continue;
    const part = partsOf(tri, pc.kind === 'cloth' ? pc.pos.map((p, i) => world(full(p, pc.w[i]))[1]) : null, o.h);
    const wp = new Map(), W = (v) => { let r = wp.get(v); if (!r) wp.set(v, (r = world(full(pc.pos[v], pc.w[v])))); return r; }; for (const t of tri) { const [a, b, c] = t.map(([v]) => W(v)), n = cross(b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])); for (const [v] of t) { const m = N.get(v) || [0, 0, 0]; N.set(v, m.map((x, k) => x + n[k])); } }
    let ua = 1e9, va = 1e9, ub = -1e9, vb = -1e9; for (const t of tri) for (const [, u] of t) { const x = pc.uv[u * 2], y = pc.uv[u * 2 + 1]; ua = Math.min(ua, x); ub = Math.max(ub, x); va = Math.min(va, y); vb = Math.max(vb, y); } const pad = 0.004; ua = Math.max(0, ua - pad); va = Math.max(0, va - pad); ub = Math.min(1, ub + pad); vb = Math.min(1, vb + pad);
    for (const t of tri) for (const [v, u] of t) { const key = v + ':' + u; let i = seen.get(key); if (i === undefined) { i = pos.length / 3; seen.set(key, i); pos.push(...W(v)); nor.push(...nz(N.get(v))); uv.push((pc.uv[u * 2] - ua) / (ub - ua), 1 - (pc.uv[u * 2 + 1] - va) / (vb - va)); ws.push(pc.w[v]); pt.push(part ? part(v) : ''); } idx.push(i); }
    const ix = reduce(new Uint32Array(idx), pos, nor, uv, pc.tris);
    const cut = async (rel, w, h) => { const file = path.join(DATA, rel), md = await sharp(file).metadata(), r = { left: Math.floor(ua * md.width), top: Math.floor((1 - vb) * md.height), width: Math.max(2, Math.ceil((ub - ua) * md.width)), height: Math.max(2, Math.ceil((vb - va) * md.height)) }; r.width = Math.min(r.width, md.width - r.left); r.height = Math.min(r.height, md.height - r.top); let im = sharp(file).ensureAlpha(); if (pc.patch && !rel.includes('_normal')) im = sharp(await im.composite(await Promise.all(pc.patch.map(async ([sx, sy, a, b, dx, dy]) => ({ input: await sharp(file).extract({ left: Math.round(sx * md.width), top: Math.round(sy * md.height), width: Math.round(a * md.width), height: Math.round(b * md.height) }).png().toBuffer(), left: Math.round(dx * md.width), top: Math.round(dy * md.height) })))).png().toBuffer()); return sharp(await im.extract(r).resize(w, h, { fit: 'fill' }).png().toBuffer()); };
    let im = await cut(pc.tex, cell[2], cell[3]); const ao = pc.tex.replace('_diffuse', '_ao'), nm = pc.tex.replace('_diffuse', '_normal');
    if (pc.kind === 'cloth' && fs.existsSync(path.join(DATA, ao))) im = sharp(await im.composite([{ input: await (await cut(ao, cell[2], cell[3])).png().toBuffer(), blend: 'multiply' }]).png().toBuffer());
    if (pc.kind === 'cloth' && fs.existsSync(path.join(DATA, nm))) bumps.push({ input: await (await cut(nm, cell[2] / 2, cell[3] / 2)).removeAlpha().png().toBuffer(), left: cell[0] / 2, top: cell[1] / 2 });
    layers.push({ input: await im.png().toBuffer(), left: cell[0], top: cell[1] }); const raw = await im.raw().toBuffer(), lum = (u, v) => { const x = Math.min(cell[2] - 1, Math.max(0, Math.round(u * cell[2]))), y = Math.min(cell[3] - 1, Math.max(0, Math.round(v * cell[3]))), i = (y * cell[2] + x) * 4; return [0.3, 0.59, 0.11].reduce((a, k, c) => a + k * (raw[i + c] / 255) ** 2.2, 0); }, map = new Map();
    for (const i of ix) { if (!map.has(i)) { const w = ws[i], kind = pc.kind === 'cloth' ? pt[i] : pc.kind; (mean[kind] ||= []).push(lum(uv[i * 2], uv[i * 2 + 1])); map.set(i, V.length); V.push({ p: pos.slice(i * 3, i * 3 + 3), n: nor.slice(i * 3, i * 3 + 3), u: [(cell[0] + 0.5 + uv[i * 2] * (cell[2] - 1)) / ATLAS[0], (cell[1] + 0.5 + uv[i * 2 + 1] * (cell[3] - 1)) / ATLAS[1]], w, kind }); } I.push(map.get(i)); }
  }
  const Vp = V.flatMap((v) => v.p), Vn = V.flatMap((v) => v.n), Vu = V.flatMap((v) => v.u), mid = reduce(new Uint32Array(I), Vp, Vn, Vu, 3200), low = reduce(mid, Vp, Vn, Vu, 700), ext = Math.max(...Vp.map(Math.abs)), CODE = { skin: 0, hair: 60, top: 120, bot: 180, shoe: 240 };
  // 絵: 髪とまゆ以外は不透明にする
  const flat = await sharp({ create: { width: ATLAS[0], height: ATLAS[1], channels: 4, background: { r: 60, g: 50, b: 45, alpha: 1 } } }).composite(layers).raw().toBuffer({ resolveWithObject: true }), data = flat.data; for (const l of layers) { const r = await sharp(l.input).raw().toBuffer({ resolveWithObject: true }); for (let y = 0; y < r.info.height; y++) data.set(r.data.subarray(y * r.info.width * 4, (y + 1) * r.info.width * 4), ((l.top + y) * ATLAS[0] + l.left) * 4); }
  const soft = pieces.filter((p) => p.alpha).map((p) => CELLS[p.cell]); for (let y = 0; y < ATLAS[1]; y++) for (let x = 0; x < ATLAS[0]; x++) if (!soft.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h)) data[(y * ATLAS[0] + x) * 4 + 3] = 255;
  await sharp(data, { raw: flat.info }).webp({ quality: 80, alphaQuality: 70, effort: 5 }).toFile(path.join(OUT, name + '.webp')); await sharp({ create: { width: ATLAS[0] / 2, height: ATLAS[1] / 2, channels: 3, background: { r: 128, g: 128, b: 255 } } }).composite(bumps).webp({ quality: 78, effort: 5 }).toFile(path.join(OUT, name + '_n.webp'));
  const n = V.length, four = V.map(({ w }) => { const s = w.map((q, i) => [q, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = s.reduce((a, q) => a + q[0], 0) || 1, u = s.map((q) => Math.round((q[0] / t) * 255)); u[0] += 255 - u.reduce((a, b) => a + b, 0); return [s.map((q) => q[1]), u]; }), i8 = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
  const parts = [Int16Array.from(Vp, (v) => Math.round((v / ext) * 32767)), Uint16Array.from(Vu, (v) => Math.round(v * 65535)), Uint16Array.from(I), Uint16Array.from(mid), Uint16Array.from(low), Int8Array.from(V.flatMap((v) => [...v.n.map(i8), 0])), Uint8Array.from(four.flatMap((f) => f[0])), Uint8Array.from(four.flatMap((f) => f[1])), Uint8Array.from(V, (v) => CODE[v.kind])], buf = Buffer.concat(parts.map((a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); return Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]); })); fs.writeFileSync(path.join(OUT, name + '.bin'), buf);
  const med = (a) => +Math.max(0.01, (a || [0.2]).reduce((p, x) => p + x, 0) / (a || [0]).length).toFixed(3), r4 = (p) => p.map((v) => +v.toFixed(4)); console.log(name.padEnd(8), n, '点', I.length / 3, '/', mid.length / 3, '/', low.length / 3, '面', (buf.length / 1024).toFixed(0), 'KB');
  return { h: o.h, sex: o.sex, n, tris: [I.length / 3, mid.length / 3, low.length / 3], ext: +ext.toFixed(5), piv: piv.map(r4), ends: Object.fromEntries(Object.entries(ends).map(([k, v]) => [k, r4(v)])), mean: { top: med(mean.top), bot: med(mean.bot || mean.top), hair: med(mean.hair) } };
}
/** 服の面のつながりごとに、上着（top）かズボン・スカート（bot）かを決める */
function partsOf(tri, high, h) {
  if (!high) return null; const up = new Map(), root = (v) => { while (up.get(v) !== v) { up.set(v, up.get(up.get(v))); v = up.get(v); } return v; }; for (const t of tri) for (const [v] of t) if (!up.has(v)) up.set(v, v); for (const t of tri) { const a = root(t[0][0]); up.set(root(t[1][0]), a); up.set(root(t[2][0]), a); }
  const box = new Map(); for (const v of up.keys()) { const r = root(v), b = box.get(r) || [9, -9]; b[0] = Math.min(b[0], high[v]); b[1] = Math.max(b[1], high[v]); box.set(r, b); } const kind = new Map([...box].map(([r, [a, b]]) => [r, b - a > h * 0.62 ? 'one' : (a + b) / 2 < h * 0.52 ? 'bot' : 'top'])); return (v) => { const k = kind.get(root(v)); return k === 'one' ? (high[v] < h * 0.545 ? 'bot' : 'top') : k; };
}
/** 三角形を count まで減らす（形と絵の境目をなるべく残す） */
function reduce(ix, pos, nor, uv, count) {
  if (ix.length / 3 <= count) return ix; const n = pos.length / 3, a = new Float32Array(n * 5); for (let i = 0; i < n; i++) a.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5); let best = ix;
  for (const [k, fl] of [[0.25, []], [0.12, ['Permissive']], [0.05, ['Permissive', 'Prune']]]) for (const e of [0.01, 0.03, 0.08, 0.2, 0.5]) { const r = MeshoptSimplifier.simplifyWithAttributes(ix, new Float32Array(pos), 3, a, 5, [k, k, k, k * 2, k * 2], null, count * 3, e, fl)[0]; if (r.length < best.length && r.length / 3 >= count * 0.7) best = r; if (best.length / 3 <= count * 1.15) return best; } return best;
}
await MeshoptSimplifier.ready; fs.mkdirSync(OUT, { recursive: true }); const file = path.join(OUT, 'people.json'), only = process.env.ONLY && process.env.ONLY.split(','), R = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)).kinds : {};
for (const [k, v] of Object.entries(VARIANTS)) if (!only || only.includes(k)) R[k] = await build(k, v);
fs.writeFileSync(file, JSON.stringify({ bones: BONES.map((b) => [b[0], b[1]]), kinds: R }) + '\n'); fs.writeFileSync(path.join(OUT, 'LICENSE.txt'), '人の体・肌・服・髪: MakeHuman (http://www.makehumancommunity.org) の公式素材 / CC0 1.0\n');
