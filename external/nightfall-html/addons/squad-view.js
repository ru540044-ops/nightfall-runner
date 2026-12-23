// 部隊の兵隊を描く。近い人 = 住人の体（絵つき）+ 細かい装備、遠い人 = 体と装備を 1 つにした軽い形（隊ごとに 1 回で描く）。
// ゲーム側は、毎フレーム add(兵) を呼び、最後に commit() を呼ぶ。動き・体力・攻撃はゲームのまま（見た目だけ）。
import { linRGB } from './home-surface.js';
import { pickNear, inView } from './people-shape.js';
import { measure } from './squad-fit.js';
import { buildGear } from './squad-gear.js';
import { POSES, stanceOf, paceOf, blendPose, limbs, alongWeapon, limitYaw } from './squad-pose.js';
import { gearSkin, bodySkin, flagSkin } from './squad-skin.js';
import { createPeople } from './people-view.js';

/** 隊ごとの体（2 人に 1 人ずつ）と色。遠くの形は 1 つ目の体で作る */
export const TROOPS = { sword: { kinds: ['jacket', 'manA'], color: 0x3f4f6b }, spear: { kinds: ['worker', 'manA'], color: 0x74382e }, bow: { kinds: ['ladyA', 'manA'], color: 0x46573c }, gun: { kinds: ['jacket', 'worker'], color: 0x33323a } };
const GOLD = 0x9a7330, CAP = 48, TALL = 1.76, MOVE = 0.55;

export function createSquad({ X, assets, data, doc = globalThis.document }) {
  const men = new WeakMap(), fits = new Map(), sets = new Map(), touch = !!(doc.defaultView.matchMedia && doc.defaultView.matchMedia('(pointer: coarse)').matches), NEAR = touch ? { range: 9, max: 5 } : { range: 14, max: 9 }, uClock = { value: 0 };
  let root = null, dummy = null, list = [], seq = 0, built = 0, flag = null, flash = null, stat = { near: 0, far: 0, tris: 0, draws: 0 };
  const fit = (kind) => { let m = fits.get(kind); if (!m) { const A = assets.get(kind); m = measure(A.d, A.piv); m.k = TALL / data[kind].h; fits.set(kind, m); } return m; };
  function mesh(g, skin, cap, extra, tris) {
    const kit = X.kit(), im = new kit.Inst(g, skin.mat, cap), IA = im.instanceMatrix.constructor; for (const [n, k] of extra) g.setAttribute(n, new IA(new Float32Array(cap * k), k));
    im.frustumCulled = false; im.castShadow = im.receiveShadow = true; if (skin.depth) im.customDepthMaterial = skin.depth; im.count = 0; im.visible = false; root.add(im); return { im, a: g.attributes, extra, cap, n: 0, tris };
  }
  const BODY = [['iA', 4], ['iP', 4], ['iQ', 4]], GEAR = [...BODY, ['iG', 4], ['iC', 4]];
  /** 初めて使う形を作る。1 コマに 1 つだけ（まとめて作ると、動きが止まって見える） */
  function get(key) {
    const s = sets.get(key); if (s || built) return s; built = 1; const kit = X.kit(), [what, kind, troop] = key.split('|'), A = assets.get(kind), at = (v, n) => new kit.Attribute(v, n), g = new kit.Geometry(); let q;
    if (what === 'body') { for (const [n, a] of Object.entries(A.shared)) g.setAttribute(n, a); g.setIndex(Array.from(A.d.near)); q = mesh(g, bodySkin(kit, A, A.U), NEAR.max, [...BODY, ['iT', 3], ['iB', 3], ['iH', 3]], A.d.near.length / 3); }
    else { const b = buildGear(troop, A.d, fit(kind), { lo: what === 'far' }); for (const [n, v, k] of [['position', b.pos, 3], ['normal', b.nor, 3], ['uv', b.uv, 2], ['aC', b.c, 4], ['aW', b.w, 4], ['aK', b.k, 4]]) g.setAttribute(n, at(v, k)); q = mesh(g, gearSkin(kit, A.U), what === 'far' ? CAP : NEAR.max, GEAR, b.tris); }
    sets.set(key, q); return q;
  }
  function makeFlag(kit) {
    const P = [], N = [], T = [], F = [], quad = (a, b, c, d, f, uv) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(([p, i]) => { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); T.push(...(uv ? uv[i] : [0, 0])); F.push(...f(p)); }); };
    const rod = (a, b, r, ax) => { for (let i = 0; i < 6; i++) { const q = (j, e) => { const t = (j / 6) * Math.PI * 2, s = Math.sin(t) * r, c = Math.cos(t) * r; return ax ? [e, a[1] + c, a[2] + s] : [a[0] + s, e, a[2] + c]; }, k = ax ? 0 : 1; quad(q(i, a[k]), q(i + 1, a[k]), q(i + 1, b[k]), q(i, b[k]), () => [0, 0]); } };
    rod([0, 0.95, -0.24], [0, 3.02, -0.24], 0.016, 0); rod([-0.31, 2.92, -0.215], [0.31, 2.92, -0.215], 0.011, 1); const W = 6, H = 9, at = (i, j) => { const x = i / W, y = j / H, tail = 0.86 - 0.16 * (1 - Math.abs(x * 2 - 1)); return [(x - 0.5) * 0.56, 2.9 - y * tail, -0.2]; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), (p) => [(2.9 - p[1]) * 1.1, 1], [[i / W, 1 - (j + 1) / H], [(i + 1) / W, 1 - (j + 1) / H], [(i + 1) / W, 1 - j / H], [i / W, 1 - j / H]]);
    const g = new kit.Geometry(), A = (v, n) => new kit.Attribute(new Float32Array(v), n); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(N, 3)); g.setAttribute('uv', A(T, 2)); g.setAttribute('aF', A(F, 2)); return mesh(g, { mat: flagSkin(kit, { uClock }, doc) }, 16, [['iF', 3]], P.length / 9);
  }
  function man(F) { let s = men.get(F); if (!s) { const i = seq++, T = TROOPS[F.kind] || TROOPS.spear, n = Number.isInteger(F.slot) ? F.slot : i; s = { kind: T.kinds[n % 2], far: T.kinds[0], T: linRGB(F.gold ? GOLD : T.color), tall: 0.965 + ((n * 37 + i * 11) % 9) / 100, pose: null, fought: 99, mv: 0, head: 0, near: false, seed: n * 1.7 + i }; men.set(F, s); } return s; }
  const put = (m, n, name, v) => m.a[name].array.set(v, n * v.length), HAIR = [0.012, 0.008, 0.006], PANTS = [0.03, 0.027, 0.025];
  function write(m, s, F, pose, M, extra) {
    if (!m || m.n >= m.cap) return false; const n = m.n++, q = limbs(F.kind, pose, M.arms, s.mv * Math.sin(F.walk)); m.im.setMatrixAt(n, dummy.matrix);
    put(m, n, 'iA', [F.walk, s.mv, s.head, q.yaw]); put(m, n, 'iP', [q.R[0], q.R[1], q.L[0], q.L[1]]); put(m, n, 'iQ', [q.R[2], q.L[2], s.nod || 0, q.lean]); if (m.a.iG) put(m, n, 'iG', [...q.grip, q.th]); extra(n); return q;
  }
  return {
    get ready() { return !!(data && X.kit() && X.scene()); }, get stat() { return stat; }, man,
    add(F, d) { list.push({ F, d }); },
    commit(dt, clock) {
      if (!root) { if (!list.length) return; const kit = X.kit(); root = new kit.Group(); dummy = new kit.Group(); dummy.rotation.order = 'YXZ'; X.scene().add(root); }
      built = 0; uClock.value = clock % 1000; const cam = X.camera && X.camera(), e = cam && cam.matrixWorld && cam.matrixWorld.elements; for (const m of [...sets.values(), flag, flash]) if (m) m.n = 0;
      for (const q of list) {   // 姿勢は、見えていない兵も進める（ふり向いた時に、とんだように見えない）
        const { F } = q, s = man(F), name = F.dead ? 'idle' : stanceOf(F, s.fought); s.fought = F.swing > 0 ? 0 : s.fought + dt; s.mv += ((F.moving && !F.dead ? MOVE : 0) - s.mv) * Math.min(1, dt * 8);
        s.pose = blendPose(s.pose, POSES[F.kind][name], Math.min(1, dt * paceOf(name))); const want = name === 'idle' && !F.dead ? Math.sin(clock * 0.37 + s.seed) * 0.5 * Math.max(0, Math.sin(clock * 0.21 + s.seed * 2)) : 0; s.head += (limitYaw(want) - s.head) * Math.min(1, dt * 3); s.nod = name === 'walk' ? 0.05 : 0; q.near = s.near;
      }
      if (e) list = list.filter((q) => inView(q.F.p.x - e[12], q.F.p.z - e[14], -e[8], -e[10])); const near = pickNear(list, NEAR); stat = { near: 0, far: 0, tris: 0, draws: 0 };
      list.forEach(({ F }, i) => {
        const s = man(F), rgb = [...s.T, (F.gold ? 10 : 0) + Math.max(0, s.pose.draw)]; let near1 = near.has(i); const A = near1 && assets.get(s.kind), body = near1 && get('body|' + s.kind), gear = near1 && get(`near|${s.kind}|${F.kind}`); near1 = !!(A && A.on && body && gear && body.n < body.cap && gear.n < gear.cap); s.near = near.has(i);
        const M = fit(near1 ? s.kind : s.far), k = M.k * s.tall; dummy.position.set(F.p.x, F.p.y + s.mv * 0.055 * (Math.abs(Math.cos(F.walk)) - 0.6) + (F.dead ? 0.1 : 0), F.p.z); dummy.rotation.set(F.dead ? -Math.min(1, F.dead * 3) * 1.5 : 0, F.yaw, 0); dummy.scale.setScalar(k); dummy.updateMatrix(); let q;
        if (near1) { write(body, s, F, s.pose, M, (n) => { put(body, n, 'iT', s.T); put(body, n, 'iB', PANTS); put(body, n, 'iH', HAIR); }); q = write(gear, s, F, s.pose, M, (n) => put(gear, n, 'iC', rgb)); stat.near++; }
        else { const far = get(`far|${s.far}|${F.kind}`); if (!far) return; q = write(far, s, F, s.pose, M, (n) => put(far, n, 'iC', rgb)); stat.far++; }
        if (F.banner && !F.dead) { flag ??= makeFlag(X.kit()); if (flag.n < flag.cap) { flag.im.setMatrixAt(flag.n, dummy.matrix); put(flag, flag.n++, 'iF', s.T); } }
        if (q && F.kind === 'gun' && F.swing > 0.25) { if (!flash) { const kit = X.kit(), g = new kit.Cone(0.09, 0.34, 7), m = new kit.Basic({ color: 0xffc860, transparent: true, opacity: 0.9, depthWrite: false }); flash = { im: new kit.Inst(g, m, 8), a: {}, extra: [], cap: 8, n: 0, tris: 14 }; flash.im.frustumCulled = false; root.add(flash.im); } if (flash.n < 8) { const p = alongWeapon(q.grip, q.th, q.yaw, 1.2), h = new dummy.constructor(); h.position.set(...p); h.rotation.x = -Math.PI / 2; h.updateMatrix(); h.matrix.premultiply(dummy.matrix); flash.im.setMatrixAt(flash.n++, h.matrix); } }
      });
      for (const m of [...sets.values(), flag, flash]) { if (!m) continue; m.im.count = m.n; m.im.visible = m.n > 0; if (!m.n) continue; m.im.instanceMatrix.needsUpdate = true; for (const [n] of m.extra) m.a[n].needsUpdate = true; stat.draws++; stat.tris += m.n * m.tris; } list = [];
    },
    hide() { list = []; for (const m of [...sets.values(), flag, flash]) if (m) { m.im.count = 0; m.im.visible = false; } },
  };
}
/** 住人と同じ形・絵を使い回す兵隊（住人がまだ作られていなければ、ここで作る） */
export function createSquadFor(X, data, doc) { const w = doc.defaultView, P = (w.__nrPeople ||= createPeople({ X, data, doc })); return createSquad({ X, assets: P.assets, data, doc }); }
