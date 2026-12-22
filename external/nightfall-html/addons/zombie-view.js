// 敵を描く。種類ごとに InstancedMesh 2 つ（近い敵の細かい形・遠い敵の軽い形）。生きている敵も死体も同じ物で描く（描画は 1 種類 2 回まで）。
// ゲーム側は draw(近い順の敵の一覧…) を毎フレーム呼ぶ。絵の用意ができていない種類だけを返すので、それは元の描き方で描かれる。
import { depthMaterial } from './limb-shader.js';
import { shapeOf, tintOf, decodeZombie, maskOf, lostOf } from './zombie-shape.js';
import { ZOMBIE_RIG, gaitOf, gaitArray, beat } from './zombie-rig.js';
import { zombieMaterial } from './zombie-skin.js';
import { split, makePieces, stepCorpse, fadeOf, MAX } from './zombie-corpse.js';

const VEC = [['iA', 4], ['iB', 4], ['iT', 3], ['iC', 3], ['iE', 3]], SPARE = 100;
export function createZombies({ X, data, table = {}, doc = globalThis.document, rim = { value: 0 } }) {
  const win = doc && doc.defaultView, touch = !!(win && win.matchMedia && win.matchMedia('(pointer: coarse)').matches), LOD = touch ? { range: 11, max: 6, all: 40 } : { range: 17, max: 12, all: 50 }, CAP = [LOD.max + 8, 56];
  const fill = { value: 0.2 }, sets = {}, memo = new Map(), dead = []; let root = null, M4 = null, tmp = null, last = 0, now = 0, day = 0, eyeAt = null, stat = { near: 0, far: 0, tris: 0, draws: 0, dead: 0 };

  function image(b64, srgb) { const kit = X.kit(), img = new win.Image(), t = new kit.Texture(img); t.version = 0; t.flipY = false; if (srgb) t.colorSpace = 'srgb'; t.anisotropy = touch ? 2 : 4; const q = { t, img, ok: false }; img.onload = () => { t.needsUpdate = true; q.ok = true; }; img.src = 'data:image/webp;base64,' + b64; return q; }
  function make(kind) {   // 初めて出てきた種類だけ、形と絵を読み込む
    const kit = X.kit(), e = data[kind], d = decodeZombie(e, (s) => win.atob(s)), V = (a) => ({ value: new kit.Vec3(...a) }), tex = image(e.tex, true), nrm = image(e.nrm, false);
    const U = { uHip: V(e.piv.hip), uKnee: V(e.piv.knee), uSh: V(e.piv.sh), uEl: V(e.piv.el), uNeck: V(e.piv.neck), uJaw: V(e.piv.jaw), uR: { value: gaitArray(kind) } }, mat = zombieMaterial(kit, tex.t, nrm.t, U, rim, fill), depth = depthMaterial(kit, ZOMBIE_RIG, U, 'zombie');
    const at = (a, n) => new kit.Attribute(a, n), shared = { position: at(d.pos, 3), normal: at(d.nor, 3), uv: at(d.uv, 2), aW: at(d.w, 4), aK: at(d.k, 4) }, q = { tex, nrm, mid: d.mid, pace: gaitOf(kind).pace, used: 0, get on() { return tex.ok && nrm.ok; }, meshes: [] };
    [d.near, d.far].forEach((idx, i) => {
      const g = new kit.Geometry(), cap = CAP[i]; for (const [n, a] of Object.entries(shared)) g.setAttribute(n, a); g.setIndex(Array.from(idx));
      const im = new kit.Inst(g, mat, cap), IA = im.instanceMatrix.constructor; for (const [n, k] of VEC) g.setAttribute(n, new IA(new Float32Array(cap * k), k));
      im.frustumCulled = false; im.castShadow = i === 0; im.receiveShadow = true; im.customDepthMaterial = depth; im.count = 0; im.visible = false; root.add(im); q.meshes.push({ im, g, cap, n: 0, tris: idx.length / 3 });
    });
    return (sets[kind] = q);
  }
  function start() { if (root) return; const kit = X.kit(); root = new kit.Group(); tmp = new kit.Group(); tmp.rotation.order = 'YXZ'; M4 = tmp.matrix.constructor; X.scene().add(root); }
  const ready = () => !!(data && win && X.kit() && X.scene());
  function setOf(type) { const k = shapeOf(type, data); if (!k) return null; const s = sets[k] || make(k); s.used = now; return s; }
  const row = (it) => table[it.type || 'walker'] || {}, scaleOf = (it) => (it.mutant ? 1.19 : row(it).size || 1) * (1 + 0.05 * Math.sin(it.phase));
  function self(it) { let m = memo.get(it); if (!m || m.type !== it.type) { m = { type: it.type, tint: tintOf(it, row(it)), v: 0.15, mv: 0, hp: it.hp, hurt: 0, x: it.p.x, z: it.p.z, near: false, at: now }; memo.set(it, m); } return m; }
  function put(s, near, matrix, A, B, tint, glow) {
    let m = s.meshes[near ? 0 : 1]; if (m.n >= m.cap) m = s.meshes[near ? 1 : 0]; if (m.n >= m.cap) return; const n = m.n++, a = m.g.attributes; m.im.setMatrixAt(n, matrix);
    a.iA.array.set(A, n * 4); a.iB.array.set(B, n * 4); a.iT.array.set(tint.skin, n * 3); a.iC.array.set(tint.cloth, n * 3); for (let k = 0; k < 3; k++) a.iE.array[n * 3 + k] = tint.eye[k] * glow;
  }
  function place(it, yaw, rx = 0, rz = 0) { tmp.position.set(it.p.x, it.p.y + (it.lift || 0), it.p.z); tmp.rotation.set(rx, yaw, rz); tmp.scale.setScalar(scaleOf(it)); tmp.updateMatrix(); return tmp.matrix; }

  function corpses(dt) {
    for (let i = dead.length - 1; i >= 0; i--) if (!stepCorpse(dead[i], dt, dead[i].splash)) dead.splice(i, 1);
    const a = new M4(), b = new M4(), q = tmp.quaternion.constructor, V = tmp.position.constructor;
    for (const c of dead) {
      const f = fadeOf(c.age), near = eyeAt && Math.hypot(c.at.x - eyeAt.x, c.at.z - eyeAt.z) < LOD.range;
      for (const p of c.pieces) {
        const Q = p.body ? new q().setFromAxisAngle(new V(p.axis.x, 0, p.axis.z), -p.angle) : new q(...p.turn), s = p.body ? 1 : Math.max(0.001, 1 - f);
        a.compose(new V(p.p.x, p.p.y - (p.body ? f * 0.45 : 0), p.p.z), Q, new V(s, s, s)); b.makeTranslation(-p.from.x, -p.from.y, -p.from.z).multiply(c.world); a.multiply(b);
        put(c.set, near, a, [0, 1, c.v * Math.max(0, 1 - c.age * 3), 0], [c.T, p.mask, p.only || -Math.min(1, c.age * 3.5), 0], c.tint, (1 - day * 0.93) * Math.max(0, 1 - c.age * 0.8));
      }
    }
  }
  function tidy() { if (memo.size > 500) for (const [k, m] of memo) if (now - m.at > 30) memo.delete(k); const on = Object.values(sets); if (on.length > 6) for (const s of on) if (now - s.used > SPARE) { s.tex.t.dispose(); s.nrm.t.dispose(); s.used = now; } }   // 長く出てこない種類の絵は、画面用の記憶から下ろす（次に出たら自動で載る）

  return {
    get ready() { return ready(); }, get stat() { return stat; }, get corpses() { return dead.length; }, sets, LOD,
    /** list = 近い順の敵、et = 時計、St = 昼の明るさ、P = プレイヤーの位置。新しい体で描けなかった敵を返す */
    draw(list, et, St, P) {
      if (!ready()) return list; start(); const dt = Math.max(0, Math.min(0.05, et - last)); last = now = et; day = St; fill.value = 0.05 + 0.27 * St; eyeAt = P; const rest = []; let nearN = 0, all = 0;
      for (const s of Object.values(sets)) for (const m of s.meshes) m.n = 0;
      for (const it of list) {
        const s = setOf(it.type); if (!s || !s.on) { rest.push(it); continue; } if (all++ >= LOD.all) break; const m = self(it), R = row(it), d = Math.hypot(it.p.x - P.x, it.p.y - P.y, it.p.z - P.z), k = Math.min(1, dt * 9);
        const go = dt > 0 ? Math.hypot(it.p.x - m.x, it.p.z - m.z) / dt : 0; m.x = it.p.x; m.z = it.p.z; m.at = et; m.mv += ((go > 0.25 ? 1 : 0.12) - m.mv) * Math.min(1, dt * 6);
        if (it.hp < m.hp) m.hurt = 1; m.hp = it.hp; m.hurt = Math.max(0, m.hurt - dt * 4.5);
        const hit = it.stun ? 0 : it.leap > 0 ? 1 : d < 3 + (R.reach || 0) ? 0.97 : 0.15; m.v += (hit - m.v) * k; m.near = nearN < LOD.max && d < LOD.range + (m.near ? 2 : 0); if (m.near) nearN++;
        const T = et + it.phase, st = it.stun || 0, yaw = Math.atan2(P.x - it.p.x, P.z - it.p.z), A = beat(s.pace, T, m.v); if (st || m.hurt) A[3] += Math.sin(T * 47) * Math.max(m.hurt * 0.5, Math.min(1, st) * 0.35);
        put(s, m.near, place(it, yaw, -0.45 * Math.min(1, st * 2) - m.hurt * 0.14, 0.28 * Math.min(1, st * 3) + m.hurt * 0.08 * Math.sin(it.phase)), A, [T % 1000, maskOf(lostOf(it)), 0, m.mv], m.tint, 1 - St * 0.93);
      }
      corpses(dt); stat = { near: nearN, far: all - nearN, tris: 0, draws: 0, dead: dead.length };
      for (const s of Object.values(sets)) for (const m of s.meshes) { m.im.count = m.n; m.im.visible = m.n > 0; if (!m.n) continue; m.im.instanceMatrix.needsUpdate = true; for (const [n] of VEC) m.g.attributes[n].needsUpdate = true; stat.draws++; stat.tris += m.n * m.tris; }
      if (Math.floor(et) % 20 === 0) tidy(); return rest;
    },
    /** 倒れた敵を死体にする。できなければ false（元の描き方で倒れる） */
    die(it, kind, dir, force, et, P, blood) {
      if (!ready() || !root) return false; const s = setOf(it.type); if (!s || !s.on) return false; const m = self(it), world = place({ p: it.p, phase: it.phase, mutant: it.mutant, type: it.type }, Math.atan2(P.x - it.p.x, P.z - it.p.z)).clone(), l = Math.hypot(dir.x, dir.z) || 1, D = { x: dir.x / l, z: dir.z / l }, V = tmp.position.constructor;
      const mid = (g) => { const c = s.mid[g] || [0, 1, 0], v = new V(...c).applyMatrix4(world); return { x: v.x, y: v.y, z: v.z }; }, green = it.type === 'bloater' || it.type === 'spitter' ? 4147720 : 3998982, splash = (p, r) => blood(p, r, green);
      const pieces = makePieces({ groups: split(kind, it.phase, lostOf(it), (g) => !!s.mid[g]), kind, feet: { x: it.p.x, y: it.p.y, z: it.p.z }, dir: D, force, mid }); dead.push({ set: s, tint: m.tint, world, pieces, floor: it.p.y, age: 0, at: { x: it.p.x, z: it.p.z }, T: (et + it.phase) % 1000, v: m.v, splash }); if (dead.length > MAX) dead.shift();
      splash(it.p, it.type === 'bloater' ? 3.4 : 2 * (row(it).size || 1)); if (kind !== 'topple') for (let i = 0; i < 3; i++) splash({ x: it.p.x + D.x * (1 + i) + Math.random() - 0.5, y: it.p.y, z: it.p.z + D.z * (1 + i) + Math.random() - 0.5 }, 0.5 + Math.random()); memo.delete(it); return true;
    },
    /** 生きている敵から 1 か所だけ取れて飛ぶ */
    lop(it, g, dir, force, et, P, blood) {
      if (!ready() || !root) return false; const s = setOf(it.type); if (!s || !s.on || !s.mid[g]) return false; const m = self(it), world = place(it, Math.atan2(P.x - it.p.x, P.z - it.p.z)).clone(), l = Math.hypot(dir.x, dir.z) || 1, V = tmp.position.constructor, c = new V(...s.mid[g]).applyMatrix4(world), green = it.type === 'bloater' || it.type === 'spitter' ? 4147720 : 3998982;
      const pieces = makePieces({ groups: [[g]], kind: 'dismember', feet: it.p, dir: { x: dir.x / l, z: dir.z / l }, force, mid: () => ({ x: c.x, y: c.y, z: c.z }) }); dead.push({ set: s, tint: m.tint, world, pieces, floor: it.p.y, age: 0, at: { x: c.x, z: c.z }, T: (et + it.phase) % 1000, v: m.v, splash: (p, r) => blood(p, r, green) }); if (dead.length > MAX) dead.shift();
      blood({ x: c.x, y: it.p.y, z: c.z }, 0.5 + Math.random() * 0.4, green); return true;
    },
    clear() { dead.length = 0; for (const s of Object.values(sets)) for (const m of s.meshes) { m.im.count = 0; m.im.visible = false; } },
  };
}
