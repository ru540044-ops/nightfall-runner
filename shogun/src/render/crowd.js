// 兵 1 人ずつの位置と動き。遊びの計算は部隊ごと、ここでは隊列・歩き・突き合い・倒れる姿を作る
import * as THREE from 'three';
import { UNIT, FOE } from '../core/config.js';
import { spearman, archer, villager, rider, nobori } from './soldier.js';
import { soldierMaterial, soldierDepth } from './soldier-mat.js';
/** 倒れた兵は、いつも軽い形で描く */
const FAR = { x: 1e3, y: 0, z: 0 };
const CAP = 40, rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const TEAM = { ashigaru: rgb('#2453b8'), yumi: rgb('#1f8a8c'), foe: rgb('#b3201a'), foeBow: rgb('#b85a18'), boss: rgb('#7a1420'), convoy: rgb('#7c6a4c'), worker: rgb('#8f8464'), flagOwn: rgb('#1f47a6'), flagFoe: rgb('#a81c17') };
const rand = (n) => { const h = Math.sin(n * 127.1) * 43758.5; return h - Math.floor(h); };
function troop(scene, geometry, max, mat, depth, shadow = true) {
  const g = geometry, m = new THREE.InstancedMesh(g, mat, max), anim = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), team = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  g.setAttribute('aAnim', anim); g.setAttribute('aTeam', team);
  m.customDepthMaterial = depth; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
  scene.add(m);
  const e = m.instanceMatrix.array;
  return {
    m,
    begin() { m.count = 0; },
    add(x, y, z, a, k, ph, wk, at, fall, c) {
      const n = m.count;
      if (n >= max) return;
      const s = Math.sin(a) * k, q = Math.cos(a) * k, i = n * 16;
      e[i] = q; e[i + 1] = 0; e[i + 2] = -s; e[i + 3] = 0; e[i + 4] = 0; e[i + 5] = k; e[i + 6] = 0; e[i + 7] = 0; e[i + 8] = s; e[i + 9] = 0; e[i + 10] = q; e[i + 11] = 0; e[i + 12] = x; e[i + 13] = y; e[i + 14] = z; e[i + 15] = 1;
      anim.setXYZW(n, ph, wk, at, fall); team.setXYZ(n, c[0], c[1], c[2]);
      m.count = n + 1;
    },
    end() { m.instanceMatrix.needsUpdate = anim.needsUpdate = team.needsUpdate = true; },
  };
}
const turnTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
export function createCrowd(scene, ground) {
  const mat = soldierMaterial(), depth = soldierDepth(), T = (g, n, sh) => troop(scene, g, n, mat, depth, sh);
  const kinds = { spear: [T(spearman(1), 170), T(spearman(0.55), 520)], bow: [T(archer(1), 90), T(archer(0.55), 300)], rider: [T(rider(1), 40), null], worker: [T(villager(1), 12), null] };
  const flags = T(nobori(), 60), all = [...Object.values(kinds).flat().filter(Boolean), flags];
  const squads = new Map(), dead = [];
  let stamp = 0;
  const kindOf = (o) => (o.general ? 'rider' : o.kind === 'yumi' ? 'bow' : 'spear');
  const place = (kind, eye, x, z, a, ph, wk, at, fall, c, sink = 0) => {
    const [hi, lo] = kinds[kind], y = ground.y(x, z) - sink, near = (x - eye.x) ** 2 + (z - eye.z) ** 2 + (y - eye.y) ** 2 < 120;
    (near || !lo ? (hi.m.count < hi.m.instanceMatrix.count ? hi : lo || hi) : lo).add(x, y, z, a, kind === 'rider' ? 1.12 : 1.08, ph, wk, at, fall, c);
  };
  /** 部隊の面倒を見る。men = 今の人数、foe = 相手（{x, z}） */
  function squad(o, men, color, foe, reach, eye, dt, own) {
    let q = squads.get(o.id);
    if (!q) { q = { n: 0, x: new Float32Array(CAP), z: new Float32Array(CAP), a: new Float32Array(CAP), ph: new Float32Array(CAP), wk: new Float32Array(CAP), at: 0, ox: o.x, oz: o.z, head: Math.atan2(foe ? foe.x - o.x : own ? 0 : 18 - o.x, foe ? foe.z - o.z : own ? 1 : 18 - o.z), speed: 0 }; squads.set(o.id, q); }
    q.stamp = stamp;
    men = Math.min(CAP, men);
    const kind = kindOf(o), dx = o.x - q.ox, dz = o.z - q.oz, v = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
    q.ox = o.x; q.oz = o.z; q.speed += (Math.min(4, v) - q.speed) * Math.min(1, dt * 6);
    if (foe) q.head = turnTo(q.head, Math.atan2(foe.x - o.x, foe.z - o.z), dt * 4); else if (v > 0.25) q.head = turnTo(q.head, Math.atan2(dx, dz), dt * 4);
    const wide = kind === 'rider' ? 0.52 : 0.27, deep = kind === 'rider' ? 0.75 : 0.31, cols = kind === 'rider' ? 3 : Math.max(1, Math.ceil(Math.sqrt(men * 1.7))), rows = Math.ceil(men / cols), sn = Math.sin(q.head), cs = Math.cos(q.head);
    // 突き合いでは、前の列どうしがぶつかる所まで寄せる
    const gap = foe ? Math.hypot(foe.x - o.x, foe.z - o.z) : 0, melee = foe && reach < 3, push = melee ? Math.max(0, Math.min(0.9, gap / 2 - 0.1 - (rows - 1) * deep * 0.5)) : 0;
    q.at += ((foe ? 1 : 0) - q.at) * Math.min(1, dt * 5);
    const slot = (i, out) => { const c = i % cols, r = Math.floor(i / cols), inRow = Math.min(cols, men - r * cols), j = o.id * 7 + i, sx = (c - (inRow - 1) / 2) * wide + (rand(j) - 0.5) * 0.09, f = ((rows - 1) / 2 - r) * deep * (melee ? 0.82 : 1) + push + (rand(j + 0.4) - 0.5) * 0.1 + (melee ? Math.sin(q.ph[i] * 0.21 + i) * 0.09 : 0); out[0] = o.x + sx * cs + f * sn; out[1] = o.z - sx * sn + f * cs; };
    while (q.n < men) { slot(q.n, tmp); q.x[q.n] = tmp[0]; q.z[q.n] = tmp[1]; q.a[q.n] = q.head; q.ph[q.n] = rand(o.id + q.n) * 30; q.wk[q.n] = 0; q.n++; }
    while (q.n > men) {
      // 倒れるのは、相手にいちばん近い列の誰か
      const k = foe ? Math.floor(Math.random() * Math.min(cols, q.n)) : q.n - 1, l = --q.n;
      fall(kind, q.x[k], q.z[k], q.a[k], q.ph[k], color);
      for (const f of ['x', 'z', 'a', 'ph', 'wk']) q[f][k] = q[f][l];
    }
    for (let i = 0; i < q.n; i++) {
      slot(i, tmp);
      const ex = tmp[0] - q.x[i], ez = tmp[1] - q.z[i], d = Math.hypot(ex, ez), sp = Math.min(d / Math.max(dt, 1e-3), Math.max(1.1, q.speed * 1.25) + d * 1.5), m = sp * dt;
      if (d > 1e-4) { q.x[i] += (ex / d) * Math.min(d, m); q.z[i] += (ez / d) * Math.min(d, m); }
      const go = Math.min(1, Math.max(0, sp - 0.12) / 1.1);
      q.wk[i] += (go - q.wk[i]) * Math.min(1, dt * 8);
      q.a[i] = turnTo(q.a[i], q.at < 0.5 && go > 0.4 ? Math.atan2(ex, ez) : q.head + (rand(i + o.id) - 0.5) * 0.25, dt * 7);
      q.ph[i] += dt * (3 + sp * 5.2 + q.at * (6 + rand(i) * 3));
      place(kind, eye, q.x[i], q.z[i], q.a[i], q.ph[i], q.wk[i], q.at, 0, color);
    }
    if (men > 2) flags.add(o.x - sn * (rows * deep * 0.5 + 0.12), ground.y(o.x, o.z), o.z - cs * (rows * deep * 0.5 + 0.12), 0.3, o.general || o.officer ? 1.15 : 0.92, o.id, 0, 0, 0, own ? TEAM.flagOwn : TEAM.flagFoe);
    return q;
  }
  const tmp = [0, 0];
  function fall(kind, x, z, a, ph, color) { if (dead.length > 90) dead.shift(); dead.push({ kind, x, z, a, ph, color, t: 0 }); }
  return {
    squads, dead, all,
    clear() { squads.clear(); dead.length = 0; },
    update(s, eye, dt) {
      stamp++;
      for (const t of all) t.begin();
      for (const u of s.units) squad(u, Math.ceil((u.hp / u.maxHp) * UNIT[u.kind].men), TEAM[u.kind], u.target || (u.siege ? s.camp : null), UNIT[u.kind].range, eye, dt, true);
      for (const f of s.foes) squad(f, Math.ceil(f.hp / FOE[f.kind].hp), f.general ? TEAM.boss : f.kind === 'yumi' ? TEAM.foeBow : f.kind === 'nidatai' ? TEAM.convoy : TEAM.foe, f.target || f.wall, FOE[f.kind].range || 1, eye, dt, false);
      // いなくなった部隊: 残っていた兵が倒れる（地図の外へ出た荷駄は消えるだけ）
      for (const [id, q] of squads) if (q.stamp !== stamp) { const inside = q.ox > 0.6 && q.ox < 34.4; if (inside) for (let i = 0; i < q.n; i++) fall('spear', q.x[i], q.z[i], q.a[i], q.ph[i], TEAM.foe); squads.delete(id); }
      s.workers.forEach((w, i) => {
        if (w.mode === 'idle') return;
        const a = w.px === undefined ? 0 : Math.hypot(w.x - w.px, w.z - w.pz) > 1e-4 ? Math.atan2(w.x - w.px, w.z - w.pz) : w.face || 0;
        w.face = a; w.px = w.x; w.pz = w.z;
        const work = w.mode === 'work' ? 1 : 0;
        kinds.worker[0].add(w.x, ground.y(w.x, w.z), w.z, a, 1.08, s.time * (work ? 14 : 11) + i, 1 - work, work, 0, TEAM.worker);
      });
      for (let i = dead.length - 1; i >= 0; i--) {
        const d = dead[i]; d.t += dt;
        if (d.t > 16) { dead.splice(i, 1); continue; }
        const f = Math.min(1, d.t * 2.4), sink = Math.max(0, d.t - 13) / 3;
        place(d.kind === 'worker' ? 'spear' : d.kind, FAR, d.x, d.z, d.a, d.ph, 0, 0, Math.max(0.01, f + sink), d.color);
      }
      for (const t of all) t.end();
    },
  };
}
