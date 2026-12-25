// 空の見せ物の粒: 花火・紙吹雪・お札の雨。1 回の描画で済ませて、動きは GPU が時刻から計算する
import { BEND } from '../world/bend.js';
import * as THREE from 'three';

const VERT = `
attribute vec3 aV; attribute vec4 aC; attribute vec4 aS; uniform float uT; uniform float uPx; uniform float uDay; varying vec4 vC; varying vec4 vK;
void main() {
  float t = uT - aS.x, k = t / max(aS.y, .01); vC = vec4(0.); vK = vec4(0.); gl_PointSize = 0.; gl_Position = vec4(2., 2., 2., 1.); if (t < 0. || k >= 1.) return;
  vec3 p = position; float kind = floor(aC.w), slow = fract(aC.w);
  if (kind < .5) { p += aV * (1. - exp(-1.7 * t)) / 1.7; p.y -= (.9 + 3.4 * slow) * t * t * .5; float f = (1. - k) * (1. - k * k); f *= 1. + .5 * step(.55, k) * sin(uT * 47. + aS.w * 90.); vC = vec4(aC.rgb * max(f, 0.), 0.); }
  else { float a = aS.w * 40.; p += aV * (1. - exp(-1.2 * t)) / 1.2; p.y -= (1.15 + .5 * aS.w) * max(0., t - .4); p.x += sin(t * 1.9 + a) * .55; p.z += cos(t * 1.5 + a * 1.7) * .45; vC = vec4(aC.rgb * (.16 + .84 * uDay), 1.) * smoothstep(1., .9, k); }
  vK = vec4(kind, aS.w * 6.28 + t * (2. + 3. * aS.w), cos(t * (3. + 4. * aS.w) + aS.w * 20.), 0.);
  vec4 m = viewMatrix * vec4(p, 1.); if (m.z > -.3) return; gl_PointSize = clamp(aS.z * uPx / -m.z, 1.2, 90.); gl_Position = projectionMatrix * m;
}`;
const FRAG = `
varying vec4 vC; varying vec4 vK;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.; if (vK.x < .5) { float g = max(0., 1. - length(q)); gl_FragColor = vec4(vC.rgb * (g * g * .8 + g * g * g * g * 2.), 0.); return; }
  float s = sin(vK.y), c = cos(vK.y); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); vec2 h = vK.x < 1.5 ? vec2(.62, .4) : vec2(.94, .44); h.y *= .22 + .78 * abs(vK.z); if (abs(q.x) > h.x || abs(q.y) > h.y) discard;
  vec3 col = vC.rgb; if (vK.x > 1.5) { vec2 e = abs(q) / h; float rim = step(.86, max(e.x, e.y)), dot0 = step(length(vec2(q.x / h.x * 1.9, q.y / h.y)), .62); col *= 1. - .34 * rim - .3 * dot0; } gl_FragColor = vec4(col * (.72 + .28 * vK.z), vC.a);
}`;
const rgb = (c, k = 1) => [((c >> 16) / 255) ** 2.2 * k, (((c >> 8) & 255) / 255) ** 2.2 * k, ((c & 255) / 255) ** 2.2 * k];
export const COLORS = [0xff4a3a, 0xffb02a, 0xffe86a, 0x5aff7a, 0x4ac8ff, 0x9a7aff, 0xff7ad0, 0xffffff], PAPER = [0xe8423a, 0xf2b81c, 0x2f9fe0, 0x3fb86a, 0xf07ab0, 0xf4f4f0, 0x8a5ad0], KINDS = ['ball', 'ring', 'willow', 'palm', 'two', 'heart'];
/** 花火 1 発の粒の向き（純ロジック）。kind = 形、n = 数。戻り値 [x, y, z, 2 色目か]… 長さはおよそ 1 */
export function shapeOf(kind, n, rnd = Math.random) {
  const out = [], tilt = rnd() * 0.9 - 0.45, turn = rnd() * 6.2832; for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), j = 0.94 + rnd() * 0.12;
    if (kind === 'ring') { const u = (i / n) * 6.2832; out.push([Math.cos(u) * j, Math.sin(u) * Math.sin(tilt) * j, Math.sin(u) * Math.cos(tilt) * j, 0]); }
    else if (kind === 'heart') { const u = (i / n) * 6.2832, x = (16 * Math.sin(u) ** 3) / 17, v = (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) / 17; out.push([x * Math.cos(turn), v, x * Math.sin(turn), 0]); }
    else if (kind === 'palm') { const b = i % 9, u = (b / 9) * 6.2832 + turn, q = 0.35 + 0.65 * (Math.floor(i / 9) / Math.max(1, n / 9)); out.push([Math.cos(u) * 0.86 * q, (0.42 + 0.3 * ((b * 7) % 3)) * q, Math.sin(u) * 0.86 * q, 0]); }
    else { const s = kind === 'two' && i % 3 === 0 ? 0.52 : 1; out.push([Math.cos(a) * r * j * s, y * j * s, Math.sin(a) * r * j * s, s < 1 ? 1 : 0]); }
  } return out;
}
export function createShower(scene, cap = 3600) {
  const A = (n) => new THREE.BufferAttribute(new Float32Array(cap * n), n).setUsage(THREE.DynamicDrawUsage), geo = new THREE.BufferGeometry(), at = { position: A(3), aV: A(3), aC: A(4), aS: A(4) }, u = { uT: { value: 0 }, uPx: { value: 500 }, uDay: { value: 1 } }, size = new THREE.Vector2(); for (const k in at) geo.setAttribute(k, at[k]);
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }), mesh = new THREE.Points(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; scene.add(mesh);
  mesh.onBeforeRender = (r, s, c) => { const t = r.getRenderTarget(), h = t ? t.height : r.getDrawingBufferSize(size).y; u.uPx.value = h * 0.5 * c.projectionMatrix.elements[5]; };
  let head = 0, first = 0, count = 0, end = 0, time = 0; const P = {};
  /** 粒を 1 つ足す。kind = 0 光・1 紙・2 お札（小数 = 落ちやすさ） */
  function put(x, y, z, vx, vy, vz, c, kind, life, px, wait = 0) { if (!count) first = head; const i = head; head = (head + 1) % cap; count = Math.min(cap, count + 1); at.position.setXYZ(i, x, y, z); at.aV.setXYZ(i, vx, vy, vz); at.aC.setXYZW(i, c[0], c[1], c[2], kind); at.aS.setXYZW(i, time + wait, life, px, Math.random()); end = Math.max(end, time + wait + life); }
  const shells = [], S = {
    get busy() { return shells.length > 0 || time < end; }, get shells() { return shells; },
    /** 花火を 1 発上げる。(x, z) から高さ h まで上がって開く。r = 広がり（m） */
    launch(x, z, h, { kind = 'ball', color = COLORS[0], color2 = COLORS[2], r = 30, wait = 0 } = {}) { shells.push({ x, z, h, kind, color, color2, r, t: -wait, up: 0.9 + h / 90 }); },
    /** 紙吹雪（bill = お札）。(x, y, z) のまわり r m に n 枚 */
    paper(x, y, z, r, n, bill = 0, up = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * r; BEND.to(x + Math.cos(a) * (up ? 0.3 : d), y + (up ? 0 : Math.random() * 5), z + Math.sin(a) * (up ? 0.3 : d), P); put(P.x, P.y, P.z, up ? Math.cos(a) * d : 0, up ? up * (0.6 + Math.random() * 0.6) : 0, up ? Math.sin(a) * d : 0, rgb(bill ? bill : PAPER[i % PAPER.length]), bill ? 2 : 1, 7 + Math.random() * 4, bill ? 0.3 : 0.16, Math.random() * (up ? 0.15 : 1.6)); } },
    /** 手からまくお札。(dx, dz) = 向き、pow = 勢い */
    toss(x, y, z, dx, dz, n, c, pow) { BEND.to(x, y, z, P); const px = P.x, py = P.y, pz = P.z; for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, r = pow * 0.55 * Math.sqrt(Math.random()), f = pow * (0.5 + Math.random() * 0.9); put(px, py, pz, dx * f + Math.cos(a) * r, pow * (0.7 + Math.random() * 1.1), dz * f + Math.sin(a) * r, rgb(c), 2, 2.4 + Math.random() * 2.2 + pow * 0.35, 0.24, Math.random() * 0.12); } },
    /** 開いた時に onBang(x, y, z) を呼ぶ */ onBang: null,
    step(dt, day = 1) {
      time += dt; u.uT.value = time; u.uDay.value = day;
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i]; if ((s.t += dt) < 0) continue; const k = Math.min(1, s.t / s.up), y = s.h * (1 - (1 - k) * (1 - k)); BEND.to(s.x, y, s.z, P); if (k < 1) { for (let q = 0; q < 2; q++) put(P.x, P.y, P.z, (Math.random() - 0.5) * 2, -3 - Math.random() * 4, (Math.random() - 0.5) * 2, [2.6, 1.5, 0.6], 0.2, 0.5 + Math.random() * 0.3, 0.9); continue; }
        shells.splice(i, 1); const w = s.kind === 'willow', n = s.kind === 'ring' ? 72 : s.kind === 'heart' ? 84 : s.kind === 'palm' ? 126 : 156, v = s.r * 1.75, a = rgb(w ? 0xffc46a : s.color, w ? 4 : 8), b = rgb(s.color2, 8); for (const [dx, dy, dz, two] of shapeOf(s.kind, n)) put(P.x, P.y, P.z, dx * v, dy * v, dz * v, two ? b : a, w ? 0.62 : s.kind === 'palm' ? 0.5 : 0.18, (w ? 3.8 : 2.3) + Math.random() * 0.7, w ? 2.2 : 3.2);
        for (let q = 0; q < 6; q++) put(P.x, P.y, P.z, 0, 0, 0, [7, 6, 5], 0, 0.22, 16); S.onBang?.(s.x, y, s.z);
      }
      if (count) { for (const k in at) { const q = at[k], n = q.itemSize, over = first + count - cap; q.addUpdateRange(first * n, Math.min(count, cap - first) * n); if (over > 0) q.addUpdateRange(0, over * n); q.needsUpdate = true; } count = 0; } mesh.visible = time < end;
    },
    clear() { shells.length = 0; end = 0; mesh.visible = false; },
  };
  return S;
}
