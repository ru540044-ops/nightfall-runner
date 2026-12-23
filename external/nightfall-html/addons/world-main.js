// 国（マップ）の入口。日本の区画・遠景・看板・地図・物資箱と、飛行機での移動。いる国は、x の位置だけで決まる（world-list.js）。
import { CX, CZ, GY, PLACES } from './city-bounds.js';
import { createFar } from './city-far.js';
import { createSigns, signRows } from './city-signs.js';
import { createLifts } from './city-lift.js';
import { createLoot, createLootView } from './city-loot.js';
import { JP, SPLIT_X, WORLDS, boardable, boxAt, chunkIn, isJpChunk, worldAt, reviveAt } from './world-list.js';
import { BANK, BED, JX, JZ, ZONES, jpPads, zoneAt } from './jp-plan.js';
import { createJpBuild } from './jp-build.js';
import { JP_FAR, jpFarAt, jpHills, skyline } from './jp-far.js';
import { createJpMap } from './jp-map.js';
import { createJpSigns, nearSigns } from './jp-signs.js';
import { vendPrints } from './jp-vend.js';
import { VEND_ART, drawVendArt, vendRect } from './jp-vend-art.js';
import { createSurface } from './jp-surface.js';
import { buildFine } from './jp-shapes.js';
import { setScans } from './jp-props.js';
import { createLeaves } from './jp-leaves.js';

export const GATES = { home: { x: 1264, y: GY, z: -92, yaw: 0 }, jp: { x: 892 + JX, y: GY, z: -1196 + JZ, yaw: Math.PI } };   // 飛行機の受付
const WORLD_KEY = 'nr-world-v1', JP_LOOT = 'nr-jp-loot-v1';

export function createWorld({ three, builder, doc, win, photos = null, props = null, light = () => false }) {
  setScans(props);
  const surf = photos && !/oldjapan/.test(win.location ? win.location.search : '') ? createSurface({ three, doc, data: photos }) : null, leaves = surf ? createLeaves({ three, doc }) : null; let dress = null;
  // 自動販売機の印刷物（細かい形の時だけ。近くの 1 回の描画）。上の 1/4（看板と値札）だけ夜に光る
  const prints = new Map(), vends = surf ? createJpSigns({ three, doc, sheet: { size: VEND_ART, draw: drawVendArt, rect: vendRect, cap: 420, name: 'nr-jp-vend', dim: 0.25 } }) : null;
  /** 細かい形と写真の質感を使うか（画質「軽量」の時は使わない） */
  const fineOn = () => !!surf && surf.state !== 'failed' && !light();
  const jp = createJpBuild(), signs = createJpSigns({ three, doc }), map = createJpMap({ win }); let far = null, hills = null, here = 'home', eye = { x: 0, z: 0 }, night = 0, slow = 0, stamp = '', loot = null, view = null, lifts = null, at = null, visited = false, solids = null, boards = null; const seen = new Set();
  const farParts = () => ({ list: [...jp.landmarks().P.out.list, ...skyline()] });
  const outAt = (x, z) => { const b = boxAt(x); return x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1; };
  const marksOnMap = () => solids || (solids = jp.landmarks().P.out.list.filter((p) => p.t === 'solid' && p.w * p.d > 24 && p.h > 1.6));
  const api = {
    JP, WORLDS, GATES, at: worldAt, box: boxAt, chunkIn, own: isJpChunk, pads: jpPads, revive: reviveAt, get here() { return here; }, get visited() { return visited; },
    /** 日本の地面の当たり判定（川の所だけ低い） */
    ground: () => { const x = JP.x0 - 20, X = JP.x1 + 20, g = (z, Z, Y) => ({ x, X, y: GY - 8, Y: GY + Y, z, Z }); return [g(JP.z0 - 20, BANK[0] + JZ, 0), g(BANK[1] + JZ, JP.z1 + 20, 0), g(BANK[0] + JZ, BANK[1] + JZ, BED)]; },
    chunk(kit, n, t, { ladder, ladders, uv }) { const c = jp.chunk(n, t), all = [...c.list, ...builder.extra(n, t)], fine = fineOn(); if (fine) surf.load(); dress = fine ? all : null; builder.place(kit, all, ladder, ladders, fine); for (const p of jpPads()) if (Math.floor((p.x + 12) / 48) === n && Math.floor((p.z + 13) / 52) === t) uv(p.x, p.y, p.z); stamp = ''; return c.list.length; },
    /** 区画の細かい形を、まとめて 1 つの物にして足す（chunk のすぐ後に呼ぶ） */
    dress(out, center, scene) { if (!dress) return; const g = buildFine(dress, center.x, center.y); prints.set(center.x + ',' + center.y, dress.filter((p) => p.kind === 'vend').flatMap(vendPrints)); dress = null; for (const [q, by] of [[g.solid, surf], [g.leaf, leaves]]) { if (!q) continue; const m = by.mesh(q, center.x, center.y); m.userData.center = center; m.userData.shadow = true; scene.add(m); out.meshes.push(m); } },
    /** ゾンビの群れを置けない所か（地図の外・建物の中・川） */
    out: outAt,
    blocked(list, x, z0, z1) { const v0 = z0 - JZ, v1 = z1 - JZ; if (v1 > BANK[0] - 1 && v0 < BANK[1] + 1) return true; for (const s of list) if (x > s.x - 1.2 && x < s.X + 1.2 && z1 > s.z - 0.8 && z0 < s.Z + 0.8 && s.Y > GY + 0.5 && s.y < GY + 1.8) return true; return false; },
    /** 毎フレーム（描く直前）。home = 今の街の遠景を描く関数 */
    far(day, fog, root, cam, home) {
      const now = worldAt(cam.x); eye = cam; night = 1 - day; if (now !== here) { here = now; stamp = ''; if (home.hide) home.hide(); if (far) far.hide(); } if (here === 'home') { if (hills) hills.visible = false; signs.show(false); if (vends) vends.show(false); return home(day, fog, root, cam); }
      if (!far) far = createFar({ three, parts: farParts, spots: JP_FAR, find: jpFarAt, name: 'nr-jpfar-' }); far.step(day, fog, root, cam); signs.night(night); if (surf) { vends.night(night); surf.night(night); leaves.step(1 / 60, day); }
      if (!hills && far.mat) { const h = jpHills(), g = new three.Geometry(); g.setAttribute('position', new three.Attribute(h.pos, 3)); g.setAttribute('color', new three.Attribute(h.col, 3)); g.setAttribute('nrMark', new three.Attribute(h.mark, 4)); hills = new three.Mesh(g, far.mat); hills.frustumCulled = false; hills.name = 'nr-jp-hills'; root.add(hills); } if (hills) hills.visible = true;
    },
    nameAt: (x, z) => { const q = zoneAt(x, z); return q ? q.en : 'HOSHIWATARI'; }, zoneAt,
    /** 大きい地図に書く名前 */
    places: (box) => (box === JP ? ZONES.map((q) => ({ id: q.id, name: q.name, x: (q.u0 + q.u1) / 2 + JX, z: (q.v0 + q.v1) / 2 + JZ })) : PLACES),
    drawMap: (c, all) => map.draw(c, all, eye, all ? marksOnMap() : []),
    /** 飛行機に乗れるか（お金・追われていないか など） */
    board: boardable,
    /** 移る。黒い画面の裏で呼ぶ */
    move(G, to) { const g = GATES[to], P = G.player; P.p.set(g.x + 3.4, g.y + 0.1, g.z + 3.4); if (P.v && P.v.set) P.v.set(0, 0, 0); P.peak = P.p.y; P.fallDamage = 0; P.yaw = g.yaw; P.pitch = 0; stamp = ''; },
    boot({ G, X, storage, give }) {
      let last = 'home'; try { const v = JSON.parse(storage.getItem(WORLD_KEY) || '{}') || {}; visited = !!v.jp; if (v.at === 'jp') { last = 'jp'; api.move(G, 'jp'); } } catch { /* 壊れた保存は無視 */ }   // 日本にいたまま閉じたら、日本の空港から始まる
      api.tick = (dt) => {
        if ((slow += dt) < 0.2) return; slow = 0; const p = G.player.p, scene = X.scene(), on = !!scene && !X.deepOn() && worldAt(p.x) === 'jp'; if (scene && !X.deepOn() && worldAt(p.x) !== last) { last = worldAt(p.x); visited = visited || last === 'jp'; try { storage.setItem(WORLD_KEY, JSON.stringify({ jp: visited ? 1 : 0, at: last })); } catch { /* 保存できなくても遊べる */ } } if (view) view.show(on); if (boards) boards.visible = on; signs.show(on); if (vends) vends.show(on); if (!on) { at = null; return; }
        if (!boards) { const L = jp.landmarks().P.out.signs; boards = createSigns({ three, doc, scene, signs: L, rows: signRows(L), name: 'nr-jp-boards' }); }   // 駅・空港・城などの名前
        if (!loot) { loot = createLoot({ crates: jp.landmarks().loot, storage, key: JP_LOOT, give: (q, c) => { give(q, c, loot.left(), '日本を制覇'); if (view) view.refresh(); return c; } }); view = createLootView({ three, scene, loot }); view.show(true); }
        loot.step(p); lifts = lifts || createLifts({ lifts: jp.landmarks().lifts, move(x, y, z) { p.set(x, y, z); if (G.player.v && G.player.v.set) G.player.v.set(0, 0, 0); G.sound(520, 780, 0.3, 0.12); } }); const to = G.driving ? null : lifts.step(p, 0.2); if (to) G.toast(`エレベーター: ${to}`);
        const key = Math.round(p.x / 14) + ',' + Math.round(p.z / 14); if (key !== stamp) { stamp = key; for (const k of jp.arts.keys()) { const [n, t] = k.split(',').map(Number); if (Math.hypot((n * 2 + 0.5) * CX - p.x, (t * 2 + 0.5) * CZ - p.z) > 320) jp.drop(k); } signs.set(scene, nearSigns(jp.arts.values(), p)); if (vends) { for (const k of prints.keys()) { const [x, z] = k.split(',').map(Number); if (Math.hypot(x - p.x, z - p.z) > 200) prints.delete(k); } vends.set(scene, nearSigns(prints.values(), p, 64, 420)); } }
        const z = zoneAt(p.x, p.z); if (z && z !== at && !seen.has(z.id)) { seen.add(z.id); G.announce(z.name, z.en); } at = z; if (z && win.__nrSiteQ) win.__nrSiteQ.visit('jp:' + z.id);
      };
    },
    tick() {}, state: () => ({ here, signs: signs.count, left: loot ? loot.left() : null, at: at && at.id, far: far ? [...far.made].filter(([, m]) => m.visible).map(([k]) => k) : [], split: SPLIT_X, photo: surf ? surf.state : 'off', fine: fineOn() }),
  };
  return api;
}
