// 血の跡（床の血だまり・飛び散り・引きずった跡・壁のしぶき）。元のゲームの「丸い板 24 枚」の代わり。
// 1 枚の絵（4×2 マス、起動後に 1 回だけ作る）と InstancedMesh 1 つなので、いくつあっても描画は 1 回。使い方は元と同じ add / tick / clear。
// 絵の値は「血の厚さ」。0.5 より上が血で、縁はシェーダーで切る（小さい絵でも縁がぼやけない）。
export const COLS = 4, ROWS = 2, CELL = 128;
export const KINDS = { pool: [0, 1], burst: [2, 3], drag: [4], wall: [5, 6, 7] };
export const LIFE = 30;            // 秒（元と同じ）
const MAIN = 48, TRAIL = 24;       // 床と壁 / 引きずった跡 の枚数（古い順に使い回す）
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** 1 マス分の「厚さ」0〜1 を描く。n = 一辺の画素。u は右、v は上。必ずマスの内側に収める */
export function paintCell(kind, seed, n = CELL) {
  const F = new Float32Array(n * n), r = rng(seed), P2 = Math.PI * 2;
  // なめらかな粒（楕円）。a = 向き。近くの粒どうしは溶けてつながる
  const dot = (x, y, rx, ry = rx, a = 0, k = 1) => { const c = Math.cos(a), s = Math.sin(a), R = Math.max(rx, ry) * 1.02, x0 = Math.max(0, Math.floor((x - R) * n)), x1 = Math.min(n - 1, Math.ceil((x + R) * n)), y0 = Math.max(0, Math.floor((y - R) * n)), y1 = Math.min(n - 1, Math.ceil((y + R) * n)); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = (i + 0.5) / n - x, dy = (j + 0.5) / n - y, p = (dx * c + dy * s) / rx, q = (-dx * s + dy * c) / ry, d = p * p + q * q; if (d < 1) F[j * n + i] += k * (1 - d) * (1 - d); } };
  if (kind === 'pool') {   // まん中の血だまり＋入り組んだ縁＋まわりの粒
    dot(0.5, 0.5, 0.27); for (let i = 0; i < 16; i++) { const a = r() * P2, d = 0.1 + r() * 0.15; dot(0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, 0.05 + r() * 0.1, 0.04 + r() * 0.07, a, 0.9); }
    for (let i = 0; i < 34; i++) { const a = r() * P2, d = 0.27 + r() * r() * 0.17, s = 0.006 + r() * 0.017; dot(0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, s * (1 + r()), s, a, 1.6); }
  } else if (kind === 'burst') {   // 左から右へ勢いよく飛んだ跡（遠いほど細長い粒）
    dot(0.2, 0.5, 0.1, 0.08); for (let i = 0; i < 9; i++) { const a = (r() - 0.5) * 1.1, l = 0.12 + r() * 0.26; dot(0.2 + Math.cos(a) * l * 0.55, 0.5 + Math.sin(a) * l * 0.55, l * 0.5, 0.012 + r() * 0.022, a, 1.3); }
    for (let i = 0; i < 70; i++) { const a = (r() - 0.5) * 1.25, d = 0.12 + Math.sqrt(r()) * 0.58, s = 0.004 + r() * r() * 0.02; dot(0.2 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, s * (1 + d * 3), s, a, 1.7); }
  } else if (kind === 'drag') {   // 引きずった筋（u の向き）。端はかすれて消える
    for (let i = 0; i < 26; i++) { const y = 0.24 + r() * 0.52, l = 0.14 + r() * 0.26, x = 0.03 + l + r() * (0.94 - 2 * l); dot(x, y, l, 0.008 + r() * 0.03, (r() - 0.5) * 0.06, 0.75); } for (let i = 0; i < 5; i++) dot(0.25 + r() * 0.5, 0.42 + r() * 0.16, 0.2, 0.05, 0, 0.5);
  } else {   // 壁: まん中から放射状のしぶき＋下へ垂れる筋
    dot(0.5, 0.62, 0.12, 0.1); for (let i = 0; i < 12; i++) { const a = r() * P2, l = 0.08 + r() * 0.14; dot(0.5 + Math.cos(a) * l, 0.62 + Math.sin(a) * l, l * 0.8, 0.014 + r() * 0.02, a, 1.1); }
    for (let i = 0; i < 60; i++) { const a = r() * P2, d = 0.12 + r() * 0.24, s = 0.004 + r() * r() * 0.016; dot(0.5 + Math.cos(a) * d, 0.62 + Math.sin(a) * d, s * (1 + d * 3), s, a, 1.7); }
    for (let i = 0; i < 7; i++) { const x = 0.36 + r() * 0.28, l = 0.1 + r() * 0.22, w = 0.006 + r() * 0.008; dot(x, 0.58 - l, w * 1.2, l, 0, 1.2); dot(x, 0.58 - l * 1.9, w * 1.9, w * 2.4, 0, 1.3); }
  }
  const out = new Uint8ClampedArray(n * n); for (let i = 0; i < out.length; i++) { const x = i % n, y = (i / n) | 0, e = Math.min(x, y, n - 1 - x, n - 1 - y) / 3; out[i] = Math.min(1, F[i] / 0.7) * Math.min(1, e) * 255; } return out;
}
/** 絵 1 枚（RGBA）。マスの並びは左上から KINDS の番号順。行は上から下（画像の向き） */
export function paintSheet() {
  const W = COLS * CELL, H = ROWS * CELL, px = new Uint8ClampedArray(W * H * 4);
  for (const [kind, ids] of Object.entries(KINDS)) for (const id of ids) { const c = paintCell(kind, 41 + id * 977), X = (id % COLS) * CELL, Y = ((id / COLS) | 0) * CELL; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const v = c[(CELL - 1 - y) * CELL + x], o = ((Y + y) * W + X + x) * 4; px[o] = px[o + 1] = px[o + 2] = v; px[o + 3] = 255; } }
  return { W, H, px };
}
/** いちばん近い壁（1.5 m 以内）→ { x, z, nx, nz } か null。薄い物（金網など）・低い物・幅の狭い物・角の近くは壁と見なさない */
export function wallNear(p, solids, reach = 1.5, half = 0.8) {
  let best = null, m = reach; const lo = p.y + 0.3, hi = p.y + 2.2;
  for (const s of solids) {
    if (s.soft || s.y > lo || s.Y < hi || s.X < p.x - reach || s.x > p.x + reach || s.Z < p.z - reach || s.z > p.z + reach) continue; const inX = p.x > s.x + half && p.x < s.X - half, inZ = p.z > s.z + half && p.z < s.Z - half;
    if (inX && s.Z - s.z > 0.6) { for (const [z, n] of [[s.Z, 1], [s.z, -1]]) { const d = (p.z - z) * n; if (d >= 0 && d < m) { m = d; best = { x: p.x, z, nx: 0, nz: n }; } } }
    if (inZ && s.X - s.x > 0.6) { for (const [x, n] of [[s.X, 1], [s.x, -1]]) { const d = (p.x - x) * n; if (d >= 0 && d < m) { m = d; best = { x, z: p.z, nx: n, nz: 0 }; } } }
  }
  return best;
}

/** three = { Inst, Plane, Std, Texture, Attr }（本体のクラス）/ solids() / agents() / eye() = 見ている場所 */
export function createBlood({ three: T, scene, doc, solids = () => [], agents = () => [], eye = () => null, rnd = Math.random }) {
  const N = MAIN + TRAIL, S = paintSheet(), cv = doc.createElement('canvas'); cv.width = S.W; cv.height = S.H; cv.getContext('2d').putImageData(new ImageData(S.px, S.W, S.H), 0, 0);
  const tex = new T.Texture(cv), geo = new T.Plane(1, 1), info = new T.Attr(new Float32Array(N * 4), 4); geo.setAttribute('iB', info);
  const mat = new T.Std({ color: 0xffffff, roughness: 0.3, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.customProgramCacheKey = () => 'nrBlood'; mat.onBeforeCompile = (s) => {
    s.uniforms.nrBloodT = { value: tex }; s.vertexShader = 'attribute vec4 iB; varying vec2 vB; varying vec2 vBd;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vB=(uv*.985+.0075+iB.xy)/vec2(${COLS}.,${ROWS}.); vBd=iB.zw;`);
    s.fragmentShader = 'uniform sampler2D nrBloodT; varying vec2 vB; varying vec2 vBd;\n' + s.fragmentShader.replace('#include <map_fragment>', ' float bF=texture2D(nrBloodT,vB).r; float bW=clamp(fwidth(bF)*.8,.02,.3); float bA=smoothstep(.5-bW,.5+bW,bF); float bT=smoothstep(.5,.98,bF);\n diffuseColor.rgb*=mix(1.7,.72,bT)*mix(1.,.55,vBd.y); diffuseColor.a*=bA*vBd.x*mix(.8,.97,bT); if(diffuseColor.a<.01)discard;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(.55,.24,bT),.85,vBd.y);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90=.22; material.specularColor*=.7;');   // 斜めから見た時に、空を映して白くならないように
  };
  const mesh = new T.Inst(geo, mat, N); mesh.count = N; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
  const M = mesh.instanceMatrix.array, slots = Array.from({ length: N }, () => ({ age: 99, on: false })), color = { toArray(t, i) { t[i] = this.r; t[i + 1] = this.g; t[i + 2] = this.b; return t; } }, lin = (v) => (v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  let main = 0, trail = 0, acc = 0, live = 0; const last = new Map();
  // o: 中心、U: 絵の右の向き、V: 絵の上の向き（どちらも長さ 1）、su・sv: 大きさ
  function place(i, kind, hex, o, U, V, su, sv, grow) {
    const s = slots[i], ids = KINDS[kind], id = ids[(rnd() * ids.length) | 0]; if (!s.on) live++; Object.assign(s, { on: true, age: 0, o, U, V, W: [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], su, sv, grow });
    info.array[i * 4] = id % COLS; info.array[i * 4 + 1] = ROWS - 1 - ((id / COLS) | 0); color.r = lin(((hex >> 16) & 255) / 255); color.g = lin(((hex >> 8) & 255) / 255); color.b = lin((hex & 255) / 255); mesh.setColorAt(i, color); mesh.instanceColor.needsUpdate = true; write(i); mesh.visible = true;
  }
  function write(i) {
    const s = slots[i], k = s.on ? (s.grow ? 0.35 + 0.65 * Math.min(1, s.age * 1.6) : 1) : 0, a = i * 16; for (let c = 0; c < 3; c++) { M[a + c] = (s.U ? s.U[c] : 0) * s.su * k || 0; M[a + 4 + c] = (s.V ? s.V[c] : 0) * s.sv * k || 0; M[a + 8 + c] = s.W ? s.W[c] * (k ? 1 : 0) : 0; } M[a + 12] = s.o ? s.o[0] : 0; M[a + 13] = s.o ? s.o[1] : -999; M[a + 14] = s.o ? s.o[2] : 0; M[a + 15] = 1;
    info.array[i * 4 + 2] = s.on ? Math.min(0.96, Math.max(0, (LIFE - s.age) / 6)) : 0; info.array[i * 4 + 3] = Math.min(1, s.age / 22);
  }
  const floor = (i, kind, p, a, su, sv, hex, grow) => { const c = Math.cos(a), s = Math.sin(a); place(i, kind, hex, [p.x, p.y + 0.024 + (i % 12) * 0.0015, p.z], [c, 0, s], [s, 0, -c], su, sv, grow); };
  for (let i = 0; i < N; i++) { slots[i].su = slots[i].sv = 0; write(i); }
  return {
    mesh, get live() { return live; },
    /** 元と同じ呼び方: 場所・大きさ（m）・色。大きい時（倒れた時）は、飛び散りと、近い壁のしぶきも足す */
    add(p, size, hex) {
      const next = () => main++ % MAIN, a = rnd() * 7; if (size < 1.6) { floor(next(), rnd() < 0.55 ? 'pool' : 'burst', p, a, size * 1.35, size * 1.35, hex, true); return; }
      floor(next(), 'pool', p, a, size * 1.25, size * 1.25, hex, true); floor(next(), 'burst', { x: p.x + Math.cos(a) * size * 0.45, y: p.y, z: p.z + Math.sin(a) * size * 0.45 }, a, size * 1.1, size * 1.1, hex, false);
      const w = wallNear(p, solids()); if (w) { const v = 1.5 + rnd() * 0.5; place(next(), 'wall', hex, [w.x + w.nx * 0.022, p.y + 1.0 + rnd() * 0.25, w.z + w.nz * 0.022], [w.nz, 0, -w.nx], [0, 1, 0], v, v, false); }
    },
    tick(dt) {
      acc += dt; if (acc > 0.15) { acc = 0; const e = eye(); if (e) for (const g of agents()) if (g.type === 'crawler' && !g.dead && !g.gone && Math.abs(g.p.x - e.x) < 26 && Math.abs(g.p.z - e.z) < 26) { const q = last.get(g), dx = q ? g.p.x - q.x : 0, dz = q ? g.p.z - q.z : 0, d = Math.hypot(dx, dz); if (!q || d > 4) last.set(g, { x: g.p.x, z: g.p.z }); else if (d > 0.7) { floor(MAIN + (trail++ % TRAIL), 'drag', { x: g.p.x - dx / 2, y: g.p.y, z: g.p.z - dz / 2 }, Math.atan2(dz, dx), d * 1.35, 0.62, 0x3d0506, false); last.set(g, { x: g.p.x, z: g.p.z }); } } if (last.size > 60) last.clear(); }
      if (!live) { mesh.visible = false; return; } for (let i = 0; i < N; i++) { const s = slots[i]; if (!s.on) continue; s.age += dt; if (s.age > LIFE) { s.on = false; live--; } write(i); } mesh.instanceMatrix.needsUpdate = true; info.needsUpdate = true;
    },
    clear() { for (let i = 0; i < N; i++) { slots[i].on = false; write(i); } live = 0; last.clear(); mesh.visible = false; mesh.instanceMatrix.needsUpdate = info.needsUpdate = true; },
  };
}
