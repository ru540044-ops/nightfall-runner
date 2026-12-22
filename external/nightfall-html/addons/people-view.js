// 街の住人を描く。姿（種類）ごとに InstancedMesh 2 つ（近い人用の細かい形・遠い人用の軽い形）。
// ゲーム側は、町ごとに town(人の一覧) を呼び、最後に commit() を呼ぶ。歩く・立ち話の動きはシェーダーで付ける。
import { linRGB } from './home-surface.js';
import { PERSON_RIG, patchLimbs, depthMaterial } from './limb-shader.js';
import { decodePerson, lookOf, pickNear, inView } from './people-shape.js';

const FAR_MAX = 120, CAP_FAR = 80;
const FRAG = `{ float nrK = vK * 255.; vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .59, .11));
  if (nrK < 30.) diffuseColor.rgb = min(vec3(1.), c * 1.14 + .008);
  else if (nrK < 90.) diffuseColor.rgb = mix(c, vHc * clamp(l / uMean.z, .25, 2.4), .85);
  else if (nrK >= 90. && nrK < 150.) diffuseColor.rgb = mix(c, vTc * clamp(l / uMean.x, .12, 2.), .88);
  else if (nrK >= 150. && nrK < 210.) diffuseColor.rgb = mix(c, vBc * clamp(l / uMean.y, .12, 2.2), .8); }\n`;

export function createPeople({ X, data, doc = globalThis.document }) {
  const looks = new Map(), sets = {}; let root = null, dummy = null, list = [], ok = !!(data && doc), clock = 0, last = 0, stat = { near: 0, far: 0, tris: 0, draws: 0 };
  const uClock = { value: 0 }, touch = !!(doc && doc.defaultView.matchMedia && doc.defaultView.matchMedia('(pointer: coarse)').matches), NEAR = touch ? { range: 10, max: 7 } : { range: 15, max: 14 };

  function make(kind) {   // 初めて使う姿だけ、形と絵を読み込む
    const kit = X.kit(), e = data[kind], d = decodePerson(e, (s) => doc.defaultView.atob(s)), V = (a) => new kit.Vec3(...a);
    const img = new doc.defaultView.Image(), t = new kit.Texture(img); t.version = 0; t.flipY = false; t.colorSpace = 'srgb'; t.anisotropy = 4; const q = { on: false, meshes: [] };
    img.onload = () => { t.needsUpdate = true; q.on = true; }; img.src = 'data:image/webp;base64,' + e.tex;
    const U = { uHip: { value: V(e.piv.hip) }, uKnee: { value: V(e.piv.knee) }, uSh: { value: V(e.piv.sh) }, uEl: { value: V(e.piv.el) }, uNeck: { value: V(e.piv.neck) }, uMean: { value: V([e.mean.top, e.mean.bot, e.mean.hair]) }, uClock };
    const mat = new kit.Std({ map: t, roughness: 0.82, metalness: 0, alphaTest: 0.38, side: 2 }), vary = 'varying float vK; varying vec3 vTc; varying vec3 vBc; varying vec3 vHc;\n';
    patchLimbs(mat, { attrs: PERSON_RIG.attrs + 'attribute vec3 iT; attribute vec3 iB; attribute vec3 iH;', pose: PERSON_RIG.pose }, U, { vary, varyMain: ' vK = aK.y; vTc = iT; vBc = iB; vHc = iH;\n', fragHead: 'uniform vec3 uMean;\n', frag: FRAG, key: 'person' });
    const depth = depthMaterial(kit, PERSON_RIG, U, 'person'), at = (a, n) => new kit.Attribute(a, n), shared = { position: at(d.pos, 3), normal: at(d.nor, 3), uv: at(d.uv, 2), aW: at(d.w, 4), aK: at(d.k, 2) };
    for (const [idx, cap] of [[d.near, NEAR.max], [d.far, CAP_FAR]]) {
      const g = new kit.Geometry(); for (const [n, a] of Object.entries(shared)) g.setAttribute(n, a); g.setIndex(Array.from(idx));
      const im = new kit.Inst(g, mat, cap), IA = im.instanceMatrix.constructor; for (const [n, k] of [['iA', 4], ['iT', 3], ['iB', 3], ['iH', 3]]) g.setAttribute(n, new IA(new Float32Array(cap * k), k));
      im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.customDepthMaterial = depth; im.count = 0; im.visible = false; root.add(im); q.meshes.push({ im, g, cap, n: 0, tris: idx.length / 3 });
    }
    return (sets[kind] = q);
  }
  function look(E) {
    let l = looks.get(E); if (!l) { l = lookOf(E, data); l.T = linRGB(l.top); l.B = linRGB(l.bot); l.H = linRGB(l.hair); l.mv = 0; l.go = 0; l.head = 0; l.near = false; looks.set(E, l); }
    return l;
  }
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    get ready() { return ok && !!X.kit() && !!X.scene(); }, get stat() { return stat; },
    /** 町の住人を今のフレームの一覧に入れる。y = 地面の高さ、P = プレイヤーの位置、talk = 話している相手 */
    town(people, y, P, talk) { for (const E of people) { const d = Math.hypot(E.x - P.x, E.z - P.z, y - P.y); if (d < FAR_MAX) list.push({ E, d, y, talk: E === talk, P }); } },
    commit(now = 0) {
      if (!root) { if (!list.length) return; const kit = X.kit(); root = new kit.Group(); dummy = new kit.Group(); dummy.rotation.order = 'YXZ'; X.scene().add(root); }
      const cam = X.camera && X.camera(), m4 = cam && cam.matrixWorld && cam.matrixWorld.elements; if (m4) list = list.filter((q) => inView(q.E.x - m4[12], q.E.z - m4[14], -m4[8], -m4[10]));
      const dt = Math.min(0.1, Math.max(0, now - last)); last = now; clock = (clock + dt) % 1000; uClock.value = clock;
      for (const q of list) q.near = look(q.E).near; const near = pickNear(list, NEAR); stat = { near: near.size, far: list.length - near.size, tris: 0, draws: 0 };
      for (const s of Object.values(sets)) for (const m of s.meshes) m.n = 0;
      list.forEach((q, i) => {
        const E = q.E, l = look(E), s = sets[l.kind] || make(l.kind); l.near = near.has(i); const m = s.meshes[l.near ? 0 : 1]; if (!s.on || m.n >= m.cap) return; const n = m.n++, a = m.g.attributes, k = Math.min(1, dt * 8);
        l.mv += ((E.moving ? (E.role === 'child' ? 0.5 : 0.36) : 0) - l.mv) * k; l.go += ((q.talk ? 1 : 0) - l.go) * k;
        const want = q.d < 7 && !E.moving ? Math.max(-0.9, Math.min(0.9, turn(Math.atan2(q.P.x - E.x, q.P.z - E.z) - E.yaw))) : 0; l.head += (want - l.head) * Math.min(1, dt * 4);
        dummy.position.set(E.x, q.y, E.z); dummy.rotation.y = E.yaw; dummy.scale.setScalar(l.scale); dummy.updateMatrix(); m.im.setMatrixAt(n, dummy.matrix);
        a.iA.array.set([E.moving ? E.phase : 0.4 + (E.seed % 7), l.mv, l.head, l.go], n * 4); a.iT.array.set(l.T, n * 3); a.iB.array.set(l.B, n * 3); a.iH.array.set(l.H, n * 3);
      });
      for (const s of Object.values(sets)) for (const m of s.meshes) { m.im.count = m.n; m.im.visible = m.n > 0; if (!m.n) continue; m.im.instanceMatrix.needsUpdate = true; for (const n of ['iA', 'iT', 'iB', 'iH']) m.g.attributes[n].needsUpdate = true; stat.draws++; stat.tris += m.n * m.tris; }
      list = [];
    },
    hide() { list = []; for (const s of Object.values(sets)) for (const m of s.meshes) { m.im.count = 0; m.im.visible = false; } },
  };
}
