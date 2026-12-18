// 光のにじみ（ハロ）: 窓・ランプ・炎の位置に、加算合成の丸い光を置く。Points 1 つ（描画 1 回）・最大 N 個・使い回し。
const D = new Float64Array(64), I = new Int32Array(64)

/** src[0..n) から cam に近い順に最大 max 個（range 以内）を out.pos（x,y,z の並び）へ。数を返す。割り当てなし */
export function pickNearest(src, n, cam, max, range, out) {
  const r2 = range * range; let m = 0; const cap = Math.min(max, 64)
  for (let i = 0; i < n; i++) {
    const s = src[i], dx = s.x - cam.x, dy = s.y - cam.y, dz = s.z - cam.z, d = dx * dx + dy * dy + dz * dz
    if (d > r2 || (m === cap && d >= D[m - 1])) continue
    let j = m < cap ? m++ : m - 1
    while (j > 0 && D[j - 1] > d) { D[j] = D[j - 1]; I[j] = I[j - 1]; j-- }
    D[j] = d; I[j] = i
  }
  for (let j = 0; j < m; j++) { const s = src[I[j]]; out.pos[j * 3] = s.x; out.pos[j * 3 + 1] = s.y; out.pos[j * 3 + 2] = s.z }
  out.n = m; return m
}

const VERT = `uniform float ps, scale; varying float a; varying float h;
void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; float z = max(.6, -v.z);
  gl_PointSize = clamp(scale * ps / z, 3., 150. * ps); a = smoothstep(75., 12., z); h = fract(position.x * 12.9898 + position.z * 78.233); }`
const FRAG = `uniform float k; varying float a; varying float h;
void main(){ float r = length(gl_PointCoord - .5) * 2.; float g = pow(max(0., 1. - r), 2.6);
  vec3 col = mix(vec3(2.4, 1.15, .32), vec3(2.0, .8, .22), h);
  gl_FragColor = vec4(col, g * a * k * .6); }`

/** ハロ用の Points を 1 つ作ってシーンに置く。three のクラスは本体のものを受け取る */
export function createHalo({ Points, Geometry, Attribute, Material, Additive, scene, max = 16 }) {
  const out = { pos: new Float32Array(max * 3), n: 0 }
  const geo = new Geometry(); const attr = new Attribute(out.pos, 3); geo.setAttribute('position', attr); geo.setDrawRange(0, 0)
  const u = { ps: { value: 1 }, scale: { value: 120 }, k: { value: 0 } }
  const mat = new Material({ transparent: true, depthWrite: false, blending: Additive, uniforms: u, vertexShader: VERT, fragmentShader: FRAG })
  const pts = new Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 6; scene.add(pts)
  return {
    // sources の中から近い順に選び直す（0.3 秒ごとなどに呼ぶ）
    retarget(cam, sources, n, range = 70) { const c = pickNearest(sources, n, cam, max, range, out); attr.needsUpdate = true; geo.setDrawRange(0, c); return c },
    // 強さ k（0 で非表示）と、画面の解像度の倍率を毎フレーム反映する
    update(k, ps) { u.k.value = k; u.ps.value = ps; pts.visible = k > 0.01 && out.n > 0 },
    count: () => out.n,
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose() },
  }
}
