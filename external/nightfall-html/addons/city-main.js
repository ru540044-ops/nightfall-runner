// 広げた街の入口。本体（patch_city.py）からは、ここが返すものだけを使う。
import { BOUNDS, CX, CZ, GY, NEW, OLD, PLACES, ROADS, noStreet, roadAt, open, outerPads, placeAt } from './city-bounds.js';
import { createBuilder } from './city-build.js';
import { createFar } from './city-far.js';
import { createSigns } from './city-signs.js';
import { createLoot, createLootView } from './city-loot.js';
import { createLifts } from './city-lift.js';
import { worldAt } from './world-list.js';
import { createWorld } from './world-main.js';

const GRID = 6;

export function createCity({ kit, doc, win, photos = null, props = null, light = () => false }) {
  // kit は本体の three のクラス。使う時に読む（起動の順番に左右されない）
  let cls = null; const three = new Proxy({}, { get: (_, k) => (cls || (cls = kit()))[k] });
  const builder = createBuilder({ three });
  const far = createFar({ three, parts: () => builder.parts() });
  const world = createWorld({ three, builder, doc, win, photos, props, light }), abroad = (x) => worldAt(x) !== 'home';   // 外国（日本）
  let signs = null, loot = null, view = null, at = null, slow = 0, shapes = null, near = null, lifts = null; const seen = new Set();
  const outside = (x, z, m = 0) => Math.abs(x) > OLD.i * CX + 12 - m || Math.abs(z) > OLD.j * CZ + 13 - m;
  const api = {
    world, BOUNDS, NEW, OLD, PLACES, open, noStreet, outerPads, base: 95,
    /** もとの街の拠点を全部つけたか（クリアの条件は今までと同じ） */
    secured(lit) { let n = 0; for (const k of lit) if (k < api.base) n++; return n >= api.base; },
    chunk: (...a) => builder.chunk(...a),
    far: Object.assign((...a) => far.step(...a), { hide: () => far.hide() }),
    placeAt, roadAt, nameAt: (x, z) => { if (abroad(x)) return world.nameAt(x, z); const p = placeAt(x, z); return p ? p.en : ''; },
    /** ゾンビの群れを置けない所か（新しい場所の、建物や壁の中）。x = 通りの線、z0..z1 = 歩く範囲 */
    blocked(solids, x, z0, z1) {
      if (abroad(x)) return world.blocked(solids, x, z0, z1);
      if (!outside(x, (z0 + z1) / 2) || !open(Math.round(x / CX), Math.round((z0 + z1) / 2 / CZ))) return false;
      for (const s of solids) if (x > s.x - 1.6 && x < s.X + 1.6 && z1 > s.z - 1 && z0 < s.Z + 1 && s.Y > GY + 0.5 && s.y < GY + 1.8) return true;
      return false;
    },
    /** 人が住む街で、住人が入ってはいけない所（建物・壁・プール）を調べる関数。(x, z, 余白) → 当たっているか */
    noGo(site) {
      if (!site.cls) return () => false; const cells = new Map(), x0 = site.x0 - 2, x1 = site.x1 + 2, z0 = site.z0 - 2, z1 = site.z1 + 2;
      for (const p of builder.parts().list) if (p.t === 'solid' && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.y - p.h / 2 < 1.7 && p.y + p.h / 2 > 0.3) {
        const r = [p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2];
        for (let i = Math.floor((r[0] - 1) / GRID); i <= Math.floor((r[1] + 1) / GRID); i++) for (let j = Math.floor((r[2] - 1) / GRID); j <= Math.floor((r[3] + 1) / GRID); j++) { const k = i + ',' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(r); }
      }
      return (x, z, m) => { const l = cells.get(Math.floor(x / GRID) + ',' + Math.floor(z / GRID)); return !!l && l.some((r) => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m); };
    },
    /** 地図・ミニマップ: 場所の色と道。c は、世界の x・z がそのまま使える向きにしてあるもの */
    drawMap(c, all) {
      if (world.here !== 'home') return world.drawMap(c, all);
      for (const p of PLACES) { c.fillStyle = p.map; c.fillRect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0); if (p.id === 'port') { c.fillStyle = '#1d4a60'; c.fillRect(p.x0, 1478, p.x1 - p.x0, p.z1 - 1478); } }
      if (!shapes) {   // 建物や壁の形。場所ごとに 1 つ（ミニマップは毎回描くので、近くの場所の分だけにする）
        shapes = new Map(PLACES.map((p) => [p.id, new win.Path2D()]));
        for (const p of builder.parts().list) if (p.t === 'solid' && p.w * p.d > 14 && p.h > 1) { const at = placeAt(p.x, p.z); if (at) shapes.get(at.id).rect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d); }
      }
      c.fillStyle = 'rgba(12,20,28,.5)'; for (const [id, q] of shapes) if (all || (near && near.id === id)) c.fill(q);
      c.fillStyle = '#8f979d'; for (const [x, z, w, d] of ROADS) c.fillRect(x, z, w, d);
      c.fillStyle = '#d8b13a'; for (const [x, z, w, d] of ROADS) if (w < d) c.fillRect(x + w / 2 - 1, z, 2, d); else c.fillRect(x, z + d / 2 - 1, w, 2);
      c.strokeStyle = '#d5d9d6'; c.lineWidth = 5; c.strokeRect(BOUNDS.x0, BOUNDS.z0, BOUNDS.x1 - BOUNDS.x0, BOUNDS.z1 - BOUNDS.z0);
    },
    boot({ G, X, storage, yen }) {
      const crates = builder.parts().loot;
      const give = (p, c, n, all) => {
        G.reward(p.screws, p.exp); const y = yen(); if (y) y.add(p.yen); const M = win.__nrMoney, cur = M ? M.crate(c.rank) : ''; if (p.chest) G.chest();
        G.toast(`物資箱を開けた！ ネジ +${p.screws}　¥${p.yen.toLocaleString('en-US')}${cur ? `　${cur}` : ''}${n ? `（残り ${n} 個）` : ''}`); G.sound(420, 880, 0.4, 0.18); if (win.__nrSiteQ) win.__nrSiteQ.loot(); if (win.__nrAi) win.__nrAi.earn('crate'); if (!n) G.announce('全部の物資箱を開けた！', all);
      };
      loot = createLoot({ crates, storage, give(p, c) { give(p, c, loot.left(), '外側の街を制覇'); if (view) view.refresh(); return c; } }); world.boot({ G, X, storage, give });
      api.tick = (dt) => {
        world.tick(dt);
        if ((slow += dt) < 0.2) return; slow = 0; const p = G.player.p, scene = X.scene();
        if (!scene || X.deepOn()) { if (view) view.show(false); if (signs) signs.visible = false; at = null; return; }
        const out = !abroad(p.x) && outside(p.x, p.z, 200) && p.y < GY + 130;
        if (out && !signs) { signs = createSigns({ three, doc, scene, signs: builder.parts().signs }); view = createLootView({ three, scene, loot }); }
        if (signs) { signs.visible = out; view.show(out); } if (!out) { at = null; return; }
        loot.step(p);
        lifts = lifts || createLifts({ lifts: builder.parts().lifts, move(x, y, z) { p.set(x, y, z); if (G.player.v && G.player.v.set) G.player.v.set(0, 0, 0); G.sound(520, 780, 0.3, 0.12); } });
        const to = G.driving ? null : lifts.step(p, 0.2); if (to) G.toast(`エレベーター: ${to}`);
        near = placeAt(p.x, p.z, 110); const here = placeAt(p.x, p.z);
        if (here && here !== at) { if (!seen.has(here.id)) { seen.add(here.id); G.announce(here.name, here.en); } } at = here; if (here && win.__nrSiteQ) win.__nrSiteQ.visit(here.id);
      };
      return api;
    },
    tick() {}, state: () => ({ signs: !!signs, left: loot ? loot.left() : null, at: at && at.id, parts: builder.parts().list.length, far: [...far.made].filter(([, m]) => m.visible).map(([k]) => k) }),
  };
  return api;
}
