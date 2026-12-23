// 未来の街の形を作る道具: 色つきの箱を 1 つの形にまとめる・細い光の棒・平らな板。色が 1 を超えた分は、その色で光る（glowMat）。
/** 箱の並び [x, y, z, 幅, 高さ, 奥行, [r, g, b], 上下の向き, 左右の向き] → 頂点・面の向き・色 */
export function boxData(list) {
  const pos = [], nor = [], col = [];
  for (const [x, y, z, w, h, d, c, yaw = 0, pitch = 0] of list) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), R = (a, b, e) => { const b1 = b * cp - e * sp, e1 = b * sp + e * cp; return [a * cy + e1 * sy, b1, e1 * cy - a * sy]; };
    for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) {
      const N = R(...n), at = (p, q) => { const o = R((n[0] + u[0] * p + v[0] * q) * w / 2, (n[1] + u[1] * p + v[1] * q) * h / 2, (n[2] + u[2] * p + v[2] * q) * d / 2); return [x + o[0], y + o[1], z + o[2]]; };
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(...at(p, q)); nor.push(...N); col.push(...c); }
    }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col) };
}
export function boxGeo(three, list) { const q = boxData(list), g = new three.Geometry(); g.setAttribute('position', new three.Attribute(q.pos, 3)); g.setAttribute('normal', new three.Attribute(q.nor, 3)); g.setAttribute('color', new three.Attribute(q.col, 3)); return g; }
/** x 方向に長さ 1 の三角の棒（6 三角形） */
export function rodGeo(three) { const p = []; for (let k = 0; k < 3; k++) { const a = [k, k + 1].map((q) => [Math.sin(q * 2.0944) * 0.5, Math.cos(q * 2.0944) * 0.5]), A = [-0.5, ...a[0]], B = [0.5, ...a[0]], C = [0.5, ...a[1]], D = [-0.5, ...a[1]]; p.push(...A, ...B, ...C, ...A, ...C, ...D); } const g = new three.Geometry(); g.setAttribute('position', new three.Attribute(new Float32Array(p), 3)); return g; }
/** まん中が原点の 1 × 1 の板（+z 向き） */
export function flatGeo(three) { const g = new three.Geometry(), A = (l, n) => new three.Attribute(new Float32Array(l), n); g.setAttribute('position', A([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setAttribute('normal', A([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', A([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }
/** 下向きの印（四角すい） */
export function markGeo(three) { const T = [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]], P = [0, -0.6, 0], p = []; for (let k = 0; k < 4; k++) p.push(...T[k], ...P, ...T[(k + 1) % 4]); p.push(...T[0], ...T[2], ...T[1], ...T[0], ...T[3], ...T[2]); const g = new three.Geometry(); g.setAttribute('position', new three.Attribute(new Float32Array(p), 3)); return g; }
/** 色の 1 を超えた分が光る材質。1 台ごとの色は、光らない所だけに掛ける。glow = { value } を夜に上げる */
export function glowMat(three, glow, o = {}) {
  const m = new three.Std({ vertexColors: true, roughness: 0.32, metalness: 0.55, ...o }); m.customProgramCacheKey = () => 'nrFutGlow';
  m.onBeforeCompile = (s) => { s.uniforms.nrG = glow; s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif (max(color.r, max(color.g, color.b)) <= 1.) vColor *= instanceColor.xyz;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nrG;').replace('#include <color_fragment>', 'diffuseColor.rgb *= min(vColor.rgb, vec3(1.));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1., vec3(0.)) * nrG;'); farGlow(s); }; return m;
}
/** 光る物は、霧の中でも遠くまで見える（霧の濃さを 0.26 倍で計算する） */
export const farGlow = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\nfloat fz = vFogDepth * fogDensity * .26; gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1. - exp(-fz * fz));\n#endif'); };
/** 置き場所を InstancedMesh の表に書く。[右, 上, 前] の 3 本の向き（長さ込み）と場所 */
export function put(arr, i, ax, ay, az, bx, by, bz, cx, cy, cz, x, y, z) { const o = i * 16; arr[o] = ax; arr[o + 1] = ay; arr[o + 2] = az; arr[o + 3] = 0; arr[o + 4] = bx; arr[o + 5] = by; arr[o + 6] = bz; arr[o + 7] = 0; arr[o + 8] = cx; arr[o + 9] = cy; arr[o + 10] = cz; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1; }
/** y 軸まわりの向きと、大きさ */
export function putYaw(arr, i, x, y, z, yaw, w, h, d) { const c = Math.cos(yaw), s = Math.sin(yaw); put(arr, i, c * w, 0, -s * w, 0, h, 0, s * d, 0, c * d, x, y, z); }
