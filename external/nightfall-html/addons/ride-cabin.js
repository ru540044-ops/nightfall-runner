// 乗り物の中の部屋の描画と当たり判定。停めた乗り物の真上 130 m に、閉じた部屋を 1 つだけ置く（街の道の幅は 7〜10 m なので、同じ場所には置けない）。
//  - 入っている間は、カメラの描く距離を 40 m に縮める（街は 130 m 下なので描かれない = 軽い）
//  - 固い箱は入った時に登録し、出た時に全部外す。ゲームが表を作り直しても登録し直す
import { cabinPlan, rackSlots } from './ride-cabin-plan.js';
import { surfacesOf, boxBatches } from './box-batch.js';
import { createModels } from './home-models.js';
import { matOf } from './home-mats.js';
import { linRGB } from './home-surface.js';

const UP = 130, FAR = 40, CABIN_GLOW = [1, 0.8, 0.58];
export function createCabin({ X, assets = null, doc = globalThis.document }) {
  const k = () => X.kit(), rooms = {}; let cur = null, mine = [], far0 = 0;
  function make(type) {
    const kit = k(), plan = cabinPlan(type), root = new kit.Group(), V = () => ({ value: new kit.Vec3(0, 0, 0) });
    const U = { uLo: V(), uHi: V(), uLo2: { value: new kit.Vec3(9e5, 9e5, 9e5) }, uHi2: { value: new kit.Vec3(9e5, 9e5, 9e5) }, uGlow: V(), uWin: { value: 0 }, uTime: { value: 0 } };
    const batches = boxBatches({ kit, surf: surfacesOf({ X, assets, doc }), boxes: plan.boxes, U, root, off: { x: 0, y: 0, z: 0 }, shadow: false }); let models = null;
    if (assets && assets.models && plan.items.length) { models = createModels({ kit, doc, data: assets.models, U }); models.mount(root, plan.items); models.show(plan.items, { x: 0, y: 0, z: 0 }); }
    const sky = []; let n = 0; for (const b of plan.boxes) if (matOf(b[6])[0] === 'led') { if (b[6] === 'sky') sky.push(n); n++; }   // 窓（光る箱の何番目か）
    return (rooms[type] = { type, plan, root, U, batches, models, rack: null, sky, lum: -1 });
  }
  // 窓の光: 昼は空の色、夜は街の明かりがうっすら
  function windows(r, day) { const d = Math.round(Math.min(1, Math.max(0, day)) * 20) / 20; if (r.lum === d) return; r.lum = d; const im = r.batches.led.im, a = linRGB(0x2b3d63), b = linRGB(0xcfe6ff), c = a.map((v, i) => v + (b[i] - v) * d), q = { toArray(t, i) { t[i] = c[0]; t[i + 1] = c[1]; t[i + 2] = c[2]; return t; } }; for (const i of r.sky) im.setColorAt(i, q); im.instanceColor.needsUpdate = true; }
  function solidsOn() { const s = X.solids(); if (s && mine.length && !s.includes(mine[0])) s.push(...mine); }
  function solidsOff() { const s = X.solids(), set = new Set(mine); if (s) for (let i = s.length - 1; i >= 0; i--) if (set.has(s[i])) s.splice(i, 1); mine = []; }
  function lens(on) { const c = X.camera && X.camera(); if (!c) return; if (on) { if (c.far !== FAR) { far0 = c.far; c.far = FAR; c.updateProjectionMatrix(); } } else if (far0) { c.far = far0; far0 = 0; c.updateProjectionMatrix(); } }
  const api = {
    get inside() { return cur; }, get solidCount() { return mine.length; },
    /** 車 v の上に部屋を出し、入った人が立つ場所を返す */
    enter(type, v) {
      const r = rooms[type] || make(type), { plan } = r, o = { x: v.p.x, y: v.p.y + UP, z: v.p.z }; api.leave(); cur = { type, v, o, plan, room: r };
      r.root.position.set(o.x, o.y, o.z); r.U.uLo.value.set(o.x - plan.w / 2 - 0.3, o.y - 0.3, o.z - plan.d / 2 - 0.3); r.U.uHi.value.set(o.x + plan.w / 2 + 0.3, o.y + plan.h + 0.3, o.z + plan.d / 2 + 0.3); X.scene().add(r.root);
      mine = plan.boxes.filter((b) => b[7]).map((b) => ({ x: o.x + b[0] - b[3] / 2, X: o.x + b[0] + b[3] / 2, y: o.y + b[1] - b[4] / 2, Y: o.y + b[1] + b[4] / 2, z: o.z + b[2] - b[5] / 2, Z: o.z + b[2] + b[5] / 2, nrHome: true })); solidsOn(); lens(true);
      return { x: o.x + plan.spawn.x, y: o.y + 0.05, z: o.z + plan.spawn.z, yaw: plan.spawn.yaw };
    },
    leave() { if (!cur) return; cur.room.root.removeFromParent(); solidsOff(); lens(false); cur = null; },
    /** 部屋の中か（t = 位置）。UV の明かりの範囲も同じ */
    has(t, m = 0.6) { if (!cur || !t) return false; const { o, plan } = cur; return Math.abs(t.x - o.x) < plan.w / 2 + m && Math.abs(t.z - o.z) < plan.d / 2 + m && t.y > o.y - 1 && t.y < o.y + plan.h + 1; },
    /** 近くにある物: bed / rack / drive / exit */
    near(t) {
      if (!cur) return {}; const { o, plan } = cur, x = t.x - o.x, z = t.z - o.z, d = (q) => (q ? Math.hypot(q.x - x, q.z - z) : 99);
      return { bed: plan.beds.some((b) => d(b) < 1.75), rack: d(plan.rack) < 1.7, drive: d(plan.drive) < 1.5, exit: d(plan.exit) < 1.5 };
    },
    /** 棚に、倉庫の武器を並べる（先頭から 8 本） */
    arrange(list) {
      const w = doc && doc.defaultView && doc.defaultView.__nrWeap; if (!cur || !cur.plan.rack || !w) return 0; const kit = k(), { room, plan } = cur; if (room.rack) room.rack.removeFromParent(); const g = (room.rack = new kit.Group()), S = rackSlots(); let n = 0;
      list.slice(0, S.length).forEach((it, i) => { const q = new kit.Group(), r = w.part(q, it.type, it.grade || 'std'); if (typeof r !== 'number') return; const s = Math.min(1, 1.25 / Math.max(0.3, r + 0.25)); q.scale.set(s, s, s); q.rotation.set(Math.PI / 2, 0, 0); q.position.set(plan.rack.wall - 0.14, S[i][1], plan.rack.z + S[i][0] - (r * s) / 2); g.add(q); n++; });
      room.root.add(g); return n;
    },
    tick(day, now) { if (!cur) return; solidsOn(); lens(true); const { U, batches } = cur.room, n = 1 - Math.min(1, Math.max(0, day)), g = (cur.type === 'jet' ? 0.4 : 0.6) - 0.06 * n; windows(cur.room, day); U.uTime.value = now % 1000; U.uGlow.value.set(CABIN_GLOW[0] * g, CABIN_GLOW[1] * g, CABIN_GLOW[2] * g); if (batches.led) batches.led.own.uSelf.value = 1.1; },
    dispose() { api.leave(); for (const r of Object.values(rooms)) { for (const q of Object.values(r.batches)) { q.im.dispose && q.im.dispose(); q.m.dispose(); } if (r.models) r.models.dispose(); } for (const t of Object.keys(rooms)) delete rooms[t]; },
  };
  return api;
}
