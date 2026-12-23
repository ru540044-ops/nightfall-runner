// 武器の見た目を、本物らしい形で組み立てる。形は weapon-shapes*.js、スキャンの素材は assets/weapons/scans.json。
// 元のゲームの Ml()（手に持つ・落ちている・投げた武器の全部が通る所）から part() が呼ばれ、group に部品を足して「先までの長さ」を返す。強さ・持ち方・改造部品は元のまま。
import { Forge } from './weapon-forge.js';
import { SHAPES } from './weapon-shapes.js';
import { GUNS } from './weapon-shapes-guns.js';
import { ADMIN } from './weapon-shapes-admin.js';
import { forgeHand } from './weapon-hand.js';
import { createLaptop } from './pc-hand.js';

export const WEAPONS = { ...SHAPES, ...GUNS, ...ADMIN };
/** 自作の形の色の直し（元の alloy と dull は茶色がかっているので、鉄らしい灰色に寄せる） */
const FIX = { alloy: [0.92, 1.04, 1.18], dull: [0.72, 0.98, 1.34], steel: [1.0, 0.98, 0.94] };
/** スキャンの色替え: 掛ける色 [赤, 緑, 青] */
const TINT = { dull: [0.5, 0.5, 0.52], red: [1.15, 0.5, 0.42], black: [0.36, 0.33, 0.42], royal: [0.62, 0.42, 0.75], gold: [2.6, 1.9, 0.8] };
/** スキャンの表面: 色の絵の α = 金属のつや、凹凸の絵の青 = ざらつき。uW = [ぼろさ, 金色, -, -] */
const PARTS = [
  ['#include <map_fragment>', '#include <map_fragment>\n float nrS = smoothstep(.36, .72, diffuseColor.a); diffuseColor.a = 1.; vec3 nrL = vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))); diffuseColor.rgb = mix(diffuseColor.rgb, nrL * vec3(.62, .5, .38), uW.x * .7); diffuseColor.rgb = mix(diffuseColor.rgb, (nrL * 1.5 + .12) * mix(vec3(.5, .22, .62), vec3(1., .7, .24), nrS), uW.y * .85);'],
  ['#include <roughnessmap_fragment>', 'vec4 nrN = texture2D(normalMap, vNormalMapUv); float roughnessFactor = clamp(nrN.b + uW.x * .3 - uW.y * .15, .2, 1.);'],
  ['#include <metalnessmap_fragment>', 'float metalnessFactor = nrS * mix(.78, .25, uW.x);'],
  ['#include <normal_fragment_maps>', 'vec3 nrM = vec3(nrN.xy * 2. - 1., 0.); nrM.z = sqrt(max(.05, 1. - dot(nrM.xy, nrM.xy))); nrM.xy *= normalScale; normal = normalize(tbn * nrM);'],
];
/** 握る位置 [x, y, z]（書いていない物は原点）。side = 棒の向きで握る（杖のように前へ倒して持つ物） */
export const HAND_AT = { chainsaw: [0, -0.2, 0], flamer: [0, 0.24, 0], dragon: [0, 0.27, -0.01], minigun: [0, -0.045, -0.1], gatling: [0, -0.045, -0.1], railgun: [0, -0.03, -0.045], plasmatorch: [0, 0.02, -0.07], crossbow: [0, -0.068, 0.088], repeater: [0, -0.068, 0.088], rocket: [0, 0.008, -0.04], nuke: [0, 0, -0.1], pebble: [-0.004, 0.005, 0.01] };
const LEAN = { rod: 1, healrod: 1 };
/** 手に持つと上を向いてしまう小物は、プレイヤーの方へ起こす */
const FACE = { amulet: 1, boots: 1, watch: 1, wallet: 1, decoy: 1, gravorb: 1, whistle: 1, ropes: 1, lens: 1 };
const bytes = (s, atobFn) => { const b = atobFn(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function decodeScan(d, atobFn) { const v = new Int16Array(bytes(d.v, atobFn)), pos = new Float32Array(v.length); for (let i = 0; i < v.length; i++) { const a = i % 3; pos[i] = d.e[a] + ((v[i] + 32768) / 65535) * (d.e[a + 3] - d.e[a]); } return { pos, uv: new Uint16Array(bytes(d.t, atobFn)), idx: new Uint16Array(bytes(d.i, atobFn)) }; }

export function createWeapons({ X, scans = {}, swap = {}, doc = globalThis.document, base = null }) {
  const win = doc && doc.defaultView, shapes = new Map(), scanned = new Map(), mats = new WeakMap(), base0 = base && base.alloy.color.clone(), shade = []; let gloves = null, hands = null, made = 0;
  /** 武器の色合い（交換した見た目）を、スキャンの材質にも掛ける */
  const tint = (m) => { const t = m.userData.nrT, c = base ? base.alloy.color : null; m.color.setRGB(t[0] * (c ? c.r / base0.r : 1), t[1] * (c ? c.g / base0.g : 1), t[2] * (c ? c.b / base0.b : 1)); };
  function geometry(p) { const kit = X.kit(), g = new kit.Geometry(); g.setAttribute('position', new kit.Attribute(p.pos, 3)); if (p.nor) g.setAttribute('normal', new kit.Attribute(p.nor, 3)); g.setAttribute('uv', p.idx ? new kit.Attribute(p.uv, 2, true) : new kit.Attribute(p.uv, 2)); if (p.col) g.setAttribute('color', new kit.Attribute(p.col, 3)); if (p.idx) { g.setIndex(Array.from(p.idx)); g.computeVertexNormals(); } g.userData.nrKeep = true; return g; }
  /** 自作の形: 材質の名前 → 形。1 つの武器につき 1 回だけ作る */
  function forged(n) { let q = shapes.get(n); if (!q) { const s = WEAPONS[n], f = new Forge(); let r = typeof s === 'function' ? s(f) : s.r; if (s.add) s.add(f); q = { r, geo: Object.entries(f.finish()).map(([m, p]) => { const c = FIX[m]; if (c) for (let i = 0; i < p.col.length; i++) p.col[i] *= c[i % 3]; return [m, geometry(p)]; }) }; shapes.set(n, q); made++; } return q; }
  /** 元の材質に「明るさ（頂点の色）」を足した物。色そのものは元の材質と共有するので、色合いの交換もそのまま効く */
  function shaded(m) { let v = mats.get(m); if (!v) { v = m.clone(); v.color = m.color; v.vertexColors = true; v.onBeforeCompile = m.onBeforeCompile; const k = m.onBeforeCompile.toString().length; v.customProgramCacheKey = () => 'nrwv' + k; mats.set(m, v); } return v; }
  function image(b64, srgb) { const kit = X.kit(), img = new win.Image(), t = new kit.Texture(img); t.version = 0; t.flipY = false; if (srgb) t.colorSpace = 'srgb'; t.anisotropy = 4; const q = { t, ok: false }; img.onload = () => { t.needsUpdate = true; q.ok = true; for (const m of shade) if (m.nrOk && m.nrOk()) { m.visible = true; m.nrOk = null; } for (let i = shade.length - 1; i >= 0; i--) if (!shade[i].nrOk) shade.splice(i, 1); }; img.src = 'data:image/webp;base64,' + b64; return q; }
  function scan(id) { let q = scanned.get(id); if (!q) { const d = scans[id]; q = { geo: geometry(decodeScan(d, (s) => win.atob(s))), tex: image(d.tex, true), nrm: image(d.nrm, false), mats: new Map() }; scanned.set(id, q); } return q; }
  function skin(q, e, grade, name) {   // 手に持つ用（懐中電灯を弱く受ける）と、落ちている用で材質を分ける
    const hand = e === base ? 1 : 0, key = hand + grade + (name || ''); let m = q.mats.get(key); if (m) return m; const kit = X.kit(), first = e.wood.onBeforeCompile;
    m = new kit.Std({ map: q.tex.t, normalMap: q.nrm.t, roughness: 1, metalness: 1 }); m.userData.nrT = TINT[name] || [1, 1, 1]; const uW = { value: [grade === 'poor' ? 1 : 0, grade === 'rich' ? 1 : 0, 0, 0] };
    m.onBeforeCompile = (s) => { first && first(s); s.uniforms.uW = uW; s.fragmentShader = 'uniform vec4 uW;\n' + s.fragmentShader; for (const [a, b] of PARTS) s.fragmentShader = s.fragmentShader.replace(a, b); }; m.customProgramCacheKey = () => 'nrws' + hand; tint(m); q.mats.set(key, m); return m;
  }
  const mesh = (g, m) => { const o = new (X.kit().Mesh)(g, m); o.castShadow = false; return o; };
  return {
    has: (n) => !!WEAPONS[n],
    /** group に武器の部品を足し、先までの長さを返す。知らない武器は undefined（元の作り方に任せる） */
    part(group, n, grade = 'std', e = base) {
      const s = WEAPONS[n]; if (!s || (s.scan && !scans[s.scan])) return undefined; const q = forged(n), sw = swap[grade] || {};
      if (s.scan) { const a = scan(s.scan), m = skin(a, e, grade, s.tint), o = mesh(a.geo, m); if (s.k) o.scale.set(...s.k); o.onBeforeRender = () => tint(m); if (!(a.tex.ok && a.nrm.ok)) { o.visible = false; o.nrOk = () => a.tex.ok && a.nrm.ok; shade.push(o); } group.add(o); }
      for (const [m, g] of q.geo) group.add(mesh(g, shaded(e[sw[m]] || e[m] || e.steel))); if (FACE[n] && e === base) for (const o of group.children) o.rotation.x = 1.05; return q.r;
    },
    /** 握る手。n = 武器、kind = 種類（銃は握りが上下なので回す）、m = [手袋, 袖] の材質 */
    hand(group, n, kind, m) { gloves = m; hands ??= Object.entries(forgeHand(new Forge()).finish(0.35)).map(([k, p]) => [k, geometry(p)]); const h = new (X.kit().Group)(), gun = kind === 'gun' || kind === 'spray' || kind === 'saw' || kind === 'rocket'; for (const [k, g] of hands) h.add(mesh(g, shaded(m[k === 'sleeve' ? 1 : 0]))); if (LEAN[n]) h.rotation.y = Math.PI; else if (gun) { h.rotation.x = Math.PI / 2; h.position.set(0, -0.022, -0.028); if (FACE[n]) h.position.z = -0.06; } if (HAND_AT[n]) h.position.set(...HAND_AT[n]); group.add(h); return h; },
    /** 手に持つパソコン（武器ではない）。camera に付ける */
    laptop(camera) { return base ? Object.assign(createLaptop({ X, doc, camera, tools: { geometry, shaded, base } }), { gloves: () => gloves }) : null; },
    warm(list) { for (const n of list) { const s = WEAPONS[n]; if (s && s.scan && scans[s.scan]) scan(s.scan); } },
    get stat() { return { made, scans: scanned.size, waiting: shade.length }; },
  };
}
