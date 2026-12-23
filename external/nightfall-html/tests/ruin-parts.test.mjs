import test from 'node:test';
import assert from 'node:assert/strict';
import { RUINS, SIZE } from '../addons/ruin-list.js';
import { ruinBoxes } from '../addons/ruin-parts2.js';
import { gateSpots, openSpots, reach } from '../addons/ruin-nest.js';
import { SITES, siteBox } from '../addons/layout.js';
import { cityParts } from '../addons/city-build.js';
import { GREEN } from '../addons/ruin-green.js';

const MATS = new Set(['wood', 'plaster', 'tile', 'dark', 'white', 'cloth', 'glass', 'uv', 'rot', 'tin', 'sack', 'grime', 'tarp', 'marble', 'parquet', 'blue', 'gold', 'royal', 'ivory', 'crystal', 'stone', 'kawara', 'water', 'orange', 'gem', 'soil', 'leaf', 'flame', 'conc', 'soot', 'brick', 'pane', 'win', 'grass']);
const box = (r) => siteBox(SITES.find((s) => s.id === r.id));

test('形: 4 段階とも、数・材質・大きさが正しく、敷地からはみ出さない', () => {
  for (const r of RUINS) { const b = box(r); for (let n = 0; n <= 3; n++) {
    const l = ruinBoxes(r.id, n); assert.ok(l.length > 400 && l.length < 3200, `${r.id} ${n}: ${l.length}`);
    for (const q of l) { assert.ok(q.slice(0, 6).every(Number.isFinite) && q[3] > 0 && q[4] > 0 && q[5] > 0, JSON.stringify(q)); assert.ok(MATS.has(q[6]), q[6]); assert.ok(Math.abs(q[0]) + q[3] / 2 < b.hw - 0.5 && Math.abs(q[2]) + q[5] / 2 < b.hd - 0.5, `${r.id} はみ出し ${q}`); }
  } assert.deepEqual(ruinBoxes(r.id, 2), ruinBoxes(r.id, 2), '何度作っても同じ'); }
  assert.deepEqual(ruinBoxes('nope', 1), []);
});

test('門からの十字の通りと広場は、どの段階でも通れる。店の人・金庫の前も空いている', () => {
  for (const r of RUINS) { const b = box(r); for (let n = 0; n <= 3; n++) {
    const sol = ruinBoxes(r.id, n).filter((q) => q[7] && q[1] < 1.7 && q[1] + q[4] > 0.45), hit = (x, z, m) => sol.find((q) => Math.abs(x - q[0]) < q[3] / 2 + m && Math.abs(z - q[2]) < q[5] / 2 + m);
    for (let u = -b.hw + 1; u < b.hw; u += 0.5) assert.ok(!hit(u, 0, 1.2), `${r.id} ${n} 東西 ${u} ${hit(u, 0, 1.2)}`); for (let u = -b.hd + 1; u < b.hd; u += 0.5) assert.ok(!hit(0, u, 1.2), `${r.id} ${n} 南北 ${u} ${hit(0, u, 1.2)}`);
    for (const [role, x, z, , from] of r.posts) if (n >= from) assert.ok(!hit(x, z, 0.3), `${r.id} ${n} ${role} ${hit(x, z, 0.3)}`);
    if (r.vault && n) assert.ok(!hit(r.vault[0], r.vault[1], 0.4), `${r.id} ${n} 金庫 ${hit(r.vault[0], r.vault[1], 0.4)}`);
  } }
});

const walk = (r, n) => { const b = box(r); return reach(ruinBoxes(r.id, n), b.hw, b.hd); };

test('巣: 敵を置く所は十分にあり、プレイヤーの所まで歩いて来られる。取り返した後は、銀行の窓口と金庫まで歩ける', () => {
  for (const r of RUINS) {
    const b = box(r), ok = walk(r, 0), l = openSpots(ruinBoxes(r.id, 0), b.hw, b.hd); assert.ok(l.length > SIZE[r.rank].at * 8, `${r.id} ${l.length}`); assert.ok(l.every(([x, z]) => ok(x, z)), r.id);
    assert.ok(gateSpots(b.hw, b.hd).every(([x, z]) => Math.abs(x) > b.hw + 8 || Math.abs(z) > b.hd + 8)); if (r.vault) { assert.ok(!ok(...r.vault, 0.5), '取り返す前は、金庫に入れない'); for (const n of [1, 2, 3]) { const w = walk(r, n); assert.ok(w(...r.vault, 0.5), `${r.id} ${n} 金庫`); const c = r.posts[0]; assert.ok(w(c[1], c[2] + 2.7, 0), `${r.id} ${n} 窓口（話せる 3.2 m の中まで近づける）`); } }
  }
});

test('木: 建物・屋台・通りに重ならない。どの跡地にもある', () => {
  for (const r of RUINS) { const b = box(r); assert.ok(GREEN[r.id].length >= 3, r.id); for (const [x, z, R = 3] of GREEN[r.id]) { assert.ok(Math.abs(x) > 8 + R && Math.abs(z) > 8 + R && Math.abs(x) + R < b.hw - 3 && Math.abs(z) + R < b.hd - 3, `${r.id} ${x},${z}`); for (let n = 0; n <= 3; n++) { const q = ruinBoxes(r.id, n).find((q) => q[7] && q[1] < 7 && q[4] > 0.4 && Math.abs(q[0] - x) < q[3] / 2 + R * 0.6 && Math.abs(q[2] - z) < q[5] / 2 + R * 0.6); assert.ok(!q, `${r.id} ${n} ${x},${z} ${q}`); } for (const p of r.posts) assert.ok(Math.hypot(p[1] - x, p[2] - z) > R + 2, r.id); } }
});

test('看板: 絵は 56 種類まで（1 枚に入る数）', () => { const P = cityParts(); assert.ok(new Set(P.signs.map((s) => [s.text, s.sub, s.bg].join('|'))).size <= 56); for (const r of RUINS) { const b = box(r); assert.ok(P.signs.some((s) => Math.abs(s.x - b.x) < b.hw && Math.abs(s.z - b.z) < b.hd), r.id); } });
