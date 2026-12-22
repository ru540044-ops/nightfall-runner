// 家の箱の形と、質感の貼り方（three に依存しない部分）。
//  - bevelGeo: 角を丸めた単位の箱。位置は角の符号（±0.5）だけを持ち、丸みはシェーダーが「実寸」で付ける（大きさを変えても丸みが伸びない）
//  - patchSurface: 標準の材質に「実寸で質感を貼る・隅の暗がり・部屋の中の明るさ・水面のゆれ」を足す
// 重い処理はしない（テクスチャの読み込みは材質あたり最大 1 枚・計算は足し算と掛け算だけ）。

// 角の丸い箱。soft=false: 24 頂点 44 三角形（面取り）/ soft=true: 96 頂点 108 三角形（クッションなど）
export function bevelGeo(soft = false) {
  const pos = [], nor = [], idx = [], face = [], key = new Map();   // face = どの面の頂点か（[1,0]=x [0,1]=y [0,0]=z。質感を貼る向きに使う）
  const vert = (p, n, ax) => { pos.push(...p); nor.push(...n); face.push(ax === 0 ? 1 : 0, ax === 1 ? 1 : 0); return pos.length / 3 - 1; };
  const tri = (a, b, c) => {   // 向きを外側にそろえる（r=0.1 の実際の位置で確かめる）
    const P = (i) => [0, 1, 2].map((k) => pos[i * 3 + k] + 0.1 * (nor[i * 3 + k] - 2 * pos[i * 3 + k])), A = P(a), B = P(b), C = P(c), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = [0, 1, 2].map((k) => (A[k] + B[k] + C[k]) / 3);
    if (Math.hypot(...n) < 1e-9) return; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  if (soft) {
    const T = [[-0.5, -1], [-0.5, 0], [0.5, 0], [0.5, 1]];   // [角の符号, 傾き]
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const g = T.map(([pa, ta]) => T.map(([pb, tb]) => { const p = [0, 0, 0], n = [0, 0, 0], a = (ax + 1) % 3, b = (ax + 2) % 3; p[ax] = s * 0.5; p[a] = pa; p[b] = pb; n[ax] = s; n[a] = ta; n[b] = tb; const l = Math.hypot(...n); return vert(p, n.map((v) => v / l), ax); }));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]);
    }
    return { pos, nor, idx, face };
  }
  const S = [-1, 1], id = (ax, c) => ax + ':' + c.join();
  for (let ax = 0; ax < 3; ax++) for (const x of S) for (const y of S) for (const z of S) { const c = [x, y, z], n = [0, 0, 0]; n[ax] = c[ax]; key.set(id(ax, c), vert(c.map((v) => v / 2), n, ax)); }
  for (let ax = 0; ax < 3; ax++) {
    const a = (ax + 1) % 3, b = (ax + 2) % 3, at = (s, i, j) => { const c = [0, 0, 0]; c[ax] = s; c[a] = i; c[b] = j; return c; };
    for (const s of S) quad(key.get(id(ax, at(s, -1, -1))), key.get(id(ax, at(s, 1, -1))), key.get(id(ax, at(s, 1, 1))), key.get(id(ax, at(s, -1, 1))));   // 面
    for (const i of S) for (const j of S) { const c0 = at(-1, i, j), c1 = at(1, i, j); quad(key.get(id(a, c0)), key.get(id(a, c1)), key.get(id(b, c1)), key.get(id(b, c0))); }   // 辺
  }
  for (const x of S) for (const y of S) for (const z of S) { const c = [x, y, z]; tri(key.get(id(0, c)), key.get(id(1, c)), key.get(id(2, c))); }   // 角
  return { pos, nor, idx, face };
}

// 色（0xRRGGBB・見た目の色）→ 線形の 3 値
export const linRGB = (hex) => [16, 8, 0].map((s) => { const v = ((hex >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

const ROOM_U = `uniform vec3 uLo; uniform vec3 uHi; uniform vec3 uLo2; uniform vec3 uHi2; uniform vec3 uGlow; uniform float uWin;\nvarying vec3 vHw;\n`;
// 部屋の中: 空の光を弱め、窓に近いほど明るくする。灯りがついていれば、暖かい明るさを足す
const ROOM_F = `
  vec3 nrQ = step(uLo, vHw) * step(vHw, uHi); float nrIn = nrQ.x * nrQ.y * nrQ.z;
  nrQ = step(uLo2, vHw) * step(vHw, uHi2); nrIn = max(nrIn, nrQ.x * nrQ.y * nrQ.z);   // 2 つ目の範囲 = ガレージ
  float nrDz = min(vHw.z - uLo.z, uHi.z - vHw.z);
  float nrDay = mix(0.42, 1.25, exp(-max(nrDz, 0.) * 0.3));
  reflectedLight.indirectDiffuse *= nrAo * mix(vec3(1.), vec3(1.16, 1.02, 0.86) * mix(0.4, nrDay, uWin), nrIn);
  reflectedLight.indirectSpecular *= nrAo * mix(1., mix(0.25, 0.6, uWin), nrIn);
  totalEmissiveRadiance += nrIn * diffuseColor.rgb * uGlow * nrAo;
`;
// 法線の安全策: 面の向きが打ち消し合って長さ 0 になると、計算が NaN になり、ブルームで画面ぜんぶが真っ黒になる。0 と NaN はカメラ向きに直す
export function safeNormals(f) {
  return f.replace('#include <normal_fragment_begin>', 'vec3 nrVN = dot(vNormal, vNormal) > 1e-5 ? vNormal : vec3(0., 0., 1.);\n#define vNormal nrVN\n#include <normal_fragment_begin>\n#undef vNormal')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = dot(normal, normal) > 1e-5 ? normal : vec3(0., 0., 1.);')
    .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 60.);');
}
const VERT_DECL = `varying vec3 vHw; varying vec3 vHl; varying vec3 vHs; varying vec3 vHn;\nuniform float uBev; uniform vec2 uTile; uniform float uGrain; uniform float uFace;\n`;
const VERT_UV = `#include <uv_vertex>
  vec3 nrS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  float nrR = min(uBev, min(min(nrS.x, nrS.y), nrS.z) * 0.45);
  vHw = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vHl = position; vHs = nrS; vHn = abs(normal);
  vec3 nrA = vHn;
  #ifdef USE_MAP
  if (uFace > .5) nrA = vec3(uv.x, uv.y, 1. - uv.x - uv.y);
  { vec2 q, z; if (nrA.y >= max(nrA.x, nrA.z)) { q = vHw.xz; z = nrS.xz; } else if (nrA.x > nrA.z) { q = vHw.zy; z = nrS.zy; } else { q = vHw.xy; z = nrS.xy; }
    if (uGrain > .5 && z.x > z.y) q = q.yx; q = q / uTile; vMapUv = q;
    #ifdef USE_BUMPMAP
    vBumpMapUv = q;
    #endif
  }
  #endif`;

/** 箱（InstancedMesh）用。U は共有の uniform（uLo uHi uGlow uWin uTime）。o: { tile:[u,v], bev, ao:[水平面, 垂直面], grain, water, light } */
export function patchSurface(mat, U, o = {}) {
  const own = { uBev: { value: o.bev || 0 }, uTile: { value: o.tileV }, uGrain: { value: o.grain ? 1 : 0 }, uAo: { value: o.aoV }, uSelf: { value: o.light || 0 }, uFace: { value: o.face ? 1 : 0 } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = VERT_DECL + s.vertexShader.replace('#include <uv_vertex>', VERT_UV)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal) * nrS;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + nrR * (normal - 2. * position) / nrS;');
    let f = ROOM_U + 'varying vec3 vHl; varying vec3 vHs; varying vec3 vHn; uniform vec2 uAo; uniform float uSelf; uniform float uTime;\n' + s.fragmentShader;
    if (o.water) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 w = vHw.xz * 3.; vec2 g = vec2(sin(w.x * 1.7 + uTime * 1.3) + sin(w.y * 2.9 - uTime * 1.7 + w.x), sin(w.y * 1.9 + uTime * 1.1) + sin(w.x * 3.1 + uTime * 1.9 - w.y)); normal = normalize(normal + (viewMatrix * vec4(g.x, 0., g.y, 0.)).xyz * 0.05); }`);
    s.fragmentShader = safeNormals(f).replace('#include <aomap_fragment>', `#include <aomap_fragment>
      vec3 nrE = (0.5 - abs(vHl)) * vHs; float nrH = step(max(vHn.x, vHn.z), vHn.y);
      float nrAo = 1. - mix(uAo.y * exp(-nrE.y * 2.6), uAo.x * exp(-min(nrE.x, nrE.z) * 1.7), nrH);
      ${ROOM_F}
      totalEmissiveRadiance += diffuseColor.rgb * uSelf;`);
  };
  mat.customProgramCacheKey = () => 'nrhome-surf' + (o.water ? 'w' : '');
  return own;
}
/** 家具（位置・UV は持っている形のまま）用。部屋の明るさだけを足す */
export function patchModel(mat, U, self = 0) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uSelf: { value: self } });
    s.vertexShader = 'varying vec3 vHw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHw = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = ROOM_U + 'uniform float uSelf;\n' + safeNormals(s.fragmentShader).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  float nrAo = 1.;\n' + ROOM_F + '  totalEmissiveRadiance += diffuseColor.rgb * uSelf * step(.05, uGlow.x);\n');
  };
  mat.customProgramCacheKey = () => 'nrhome-model';
}
