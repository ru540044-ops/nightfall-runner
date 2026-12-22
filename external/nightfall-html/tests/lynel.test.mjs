import test from 'node:test';
import assert from 'node:assert/strict';
import { hpMul, dmgMul, createScaler, HP_CAP, DMG_CAP } from '../addons/level-scale.js';
import { LYNEL, define } from '../addons/lynel-data.js';
import { createBrain, S } from '../addons/lynel-brain.js';
import { pickSpots, planReward, fitWeapons, modeY, siteRadius } from '../addons/lynel-spawn.js';
import { aimDirs, stepArrow, hitsPlayer } from '../addons/lynel-arrows.js';

test('レベル倍率: Lv1 は等倍、1 レベルごとに増え、上限がある', () => {
  assert.equal(hpMul(1), 1); assert.equal(dmgMul(1), 1);
  assert.ok(Math.abs(hpMul(11) - 2) < 1e-9); assert.ok(Math.abs(dmgMul(11) - 1.4) < 1e-9);
  assert.equal(hpMul(999), HP_CAP); assert.equal(dmgMul(999), DMG_CAP);
  assert.equal(hpMul(0), 1); assert.equal(hpMul(NaN), 1); assert.equal(hpMul(undefined), 1);
});
test('Ne と動いている敵に倍率がかかる・二重にかからない・レベルが戻ると戻る', () => {
  const Ne = { walker: { hp: 6, dmg: 35 }, king: { hp: 140, dmg: 77 } };
  const agents = [{ full: 6, hp: 6, dead: false }, { full: 6, hp: 3, dead: false }, { full: 6, hp: 6, dead: true }];
  const sc = createScaler();
  assert.equal(sc.sync(Ne, agents, 1), true); assert.equal(Ne.walker.hp, 6);
  assert.equal(sc.sync(Ne, agents, 1), false, '同じレベルでは何もしない');
  sc.sync(Ne, agents, 11);
  assert.equal(Ne.walker.hp, 12); assert.equal(Ne.walker.dmg, 49); assert.equal(Ne.king.hp, 280);
  assert.equal(agents[0].full, 12); assert.equal(agents[0].hp, 12); assert.equal(agents[1].hp, 6, '半分の体力は半分のまま'); assert.equal(agents[2].hp, 6, '倒れた敵の体力は触らない');
  sc.sync(Ne, agents, 11); assert.equal(Ne.walker.hp, 12);
  sc.sync(Ne, agents, 1); assert.equal(Ne.walker.hp, 6); assert.equal(agents[0].full, 6);
  const late = { full: 12, hp: 12 }; sc.sync(Ne, [late], 6); assert.equal(late.full, 18, '倍率を持たない敵は直前の倍率（×1）として扱い、×1.5 になる'); assert.equal(late.__nrMul, 1.5);
});
test('ライネルの数値: 体力 500・攻撃 90（ユーザー指定）、難易度補正を二重にかけない', () => {
  assert.equal(LYNEL.hp, 500); assert.equal(LYNEL.dmg, 90);
  const Ne = {}; const e = define(Ne); assert.equal(Ne.lynel, e); assert.equal(e.hp, 500); assert.equal(e.dmg, 90); assert.equal(e.__nrHard, true);
  assert.ok(e.size >= 1.2 && e.exp >= 500); assert.equal(e.eye.length, 3);
  const sc = createScaler(); sc.sync(Ne, [], 21); assert.equal(Ne.lynel.hp, 1500); assert.equal(Ne.lynel.dmg, Math.round(90 * 1.8));
});
const base = { dt: 0.1, dist: 20, dy: 0, hpRatio: 1, safe: false };
function run(brain, n, o = {}) { const ev = []; let last; for (let i = 0; i < n; i++) { last = brain.step({ ...base, ...o }); ev.push(...last.events); } return { ev, last }; }
test('行動: 遠いと気づかず、近づくと気づき、離れすぎると見失う', () => {
  const b = createBrain(LYNEL, () => 0.9);
  assert.deepEqual(run(b, 3, { dist: 80 }).ev, []); assert.equal(b.aggro(), false);
  assert.ok(run(b, 1, { dist: 30 }).ev.includes('alert')); assert.equal(b.aggro(), true);
  assert.ok(run(b, 1, { dist: 90 }).ev.includes('leave')); assert.equal(b.aggro(), false);
});
test('行動: 高さが違う・安全地帯のプレイヤーには気づかない／追うのをやめる', () => {
  const b = createBrain(LYNEL); assert.deepEqual(run(b, 2, { dist: 20, dy: 6 }).ev, []); assert.deepEqual(run(b, 2, { dist: 20, safe: true }).ev, []);
  run(b, 1, { dist: 20 }); assert.equal(b.aggro(), true); assert.ok(run(b, 1, { dist: 20, safe: true }).ev.includes('leave'));
});
test('行動: 矢は距離 9〜32m で冷却後に溜めてから撃ち、溜め中はほぼ止まる', () => {
  const b = createBrain(LYNEL, () => 0.99);   // 乱数が大きいと突進ではなく矢
  run(b, 1, { dist: 20 }); const early = run(b, 10, { dist: 20 }); assert.ok(!early.ev.includes('aimStart'), '冷却中は撃たない');
  const r = run(b, 20, { dist: 20 }); assert.ok(r.ev.includes('aimStart')); assert.ok(r.ev.includes('arrow'), '溜め終わりに撃つ');
  const b2 = createBrain(LYNEL, () => 0.99); run(b2, 1, { dist: 20 }); run(b2, 35, { dist: 5 }); assert.ok(!run(b2, 5, { dist: 5 }).ev.includes('aimStart'), '近すぎると撃たない');
  const b3 = createBrain(LYNEL, () => 0.99); run(b3, 1, { dist: 20 }); let still = 1; for (let i = 0; i < 60; i++) { const x = b3.step({ ...base, dist: 20 }); if (x.state === S.AIM) still = Math.min(still, x.speedMul); } assert.ok(still < 0.05);
});
test('行動: 突進は溜め → 突進 → 後隙。終わると冷却に入り、すぐには再突進しない', () => {
  const b = createBrain(LYNEL, () => 0.1);
  run(b, 1, { dist: 15 }); const a = run(b, 90, { dist: 15 });
  for (const e of ['windStart', 'chargeStart', 'chargeEnd']) assert.ok(a.ev.includes(e), e);
  assert.ok(a.ev.indexOf('windStart') < a.ev.indexOf('chargeStart') && a.ev.indexOf('chargeStart') < a.ev.indexOf('chargeEnd'));
  const again = run(b, 20, { dist: 15 }); assert.ok(!again.ev.includes('windStart'), '冷却中');
});
test('行動: 突進が壁で止められる / 体力が半分を切ると咆哮は 1 回だけ', () => {
  const b = createBrain(LYNEL, () => 0.1); run(b, 1, { dist: 15 });
  for (let i = 0; i < 60 && b.state() !== S.CHARGE; i++) b.step({ ...base, dist: 15 }); assert.equal(b.state(), S.CHARGE); b.abortCharge(); assert.equal(b.state(), S.RECOVER);
  const c = createBrain(LYNEL, () => 0.99); run(c, 1, { dist: 20, hpRatio: 1 });
  const r1 = run(c, 3, { dist: 20, hpRatio: 0.4 }); assert.equal(r1.ev.filter((e) => e === 'roar').length, 1);
  const r2 = run(c, 80, { dist: 20, hpRatio: 0.3 }); assert.equal(r2.ev.filter((e) => e === 'roar').length, 0, '2 回目は無い');
});
test('出現場所: 地上・集落とプレイヤーから離れた所を、間隔をあけて選ぶ', () => {
  const homes = []; for (let i = 0; i < 40; i++) homes.push({ x: (i % 8) * 40 - 140, y: 0, z: Math.floor(i / 8) * 40 - 80 });
  homes.push({ x: 0, y: 12, z: 0 });   // 屋上
  assert.equal(modeY(homes), 0);
  const sites = [{ x: 0, z: 0, i0: 0, i1: 2, j0: 0, j1: 2 }]; assert.ok(siteRadius(sites[0]) > 50);
  const spots = pickSpots(homes, { sites, player: { x: 120, z: 80 }, n: 3, gap: 70, far: 70, rnd: () => 0.3 });
  assert.equal(spots.length, 3); for (const s of spots) { assert.equal(s.y, 0); assert.ok(Math.hypot(s.x - 120, s.z - 80) >= 70); assert.ok(Math.hypot(s.x, s.z) >= siteRadius(sites[0]) + 25); }
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z) >= 70);
  const nearOnly = pickSpots(homes, { sites, player: { x: 120, z: 80 }, n: 9, gap: 10, far: 70, maxFar: 100, rnd: () => 0.3 }); for (const h of nearOnly) assert.ok(Math.hypot(h.x - 120, h.z - 80) <= 100, '遠すぎる出現点は選ばない');
  assert.deepEqual(pickSpots([], { player: { x: 0, z: 0 } }), []);
  assert.equal(pickSpots(homes, { sites, player: { x: 0, z: 0 }, ok: () => false }).length, 0, '安全地帯などを除外できる');
});
test('報酬: ネジ 400・「強い」を必ず 1 つ・3% で「最強」・もう 1 つは「ちょい強い」か「強い」', () => {
  const tiers = { 5: ['a5', 'b5'], 6: ['a6', 'b6'], 7: ['a7'] };
  const p = planReward(LYNEL, tiers, () => 0.5); assert.equal(p.screws, 400); assert.equal(p.weapons.length, 2); assert.equal(p.weapons[0].tier, 6);
  assert.ok([5, 6].includes(p.weapons[1].tier));
  assert.equal(planReward(LYNEL, tiers, () => 0.01).weapons[0].tier, 7, '3% の当たり');
  let strongOk = 0, best = 0; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4000; i++) { const w = planReward(LYNEL, tiers, rnd).weapons[0]; if (w.tier >= 6) strongOk++; if (w.tier === 7) best++; }
  assert.equal(strongOk, 4000, '最初の 1 つは必ず「強い」以上'); assert.ok(best / 4000 > 0.015 && best / 4000 < 0.05, '最強はおよそ 3%: ' + best / 4000);
  assert.deepEqual(planReward(LYNEL, { 5: [], 6: [], 7: [] }, () => 0.5).weapons, [], '候補が無くても落ちない');
});
test('持ち物がいっぱいのとき、入らない分はネジに換える', () => {
  const w = [{ type: 'a' }, { type: 'b' }];
  assert.deepEqual(fitWeapons(w, 0, 20, 200), { put: w, screws: 0, lost: 0 });
  const f = fitWeapons(w, 19, 20, 200); assert.equal(f.put.length, 1); assert.equal(f.screws, 200); assert.equal(f.lost, 1);
  assert.equal(fitWeapons(w, 20, 20, 200).screws, 400);
});
test('矢: 3 方向に広がり、進み、寿命で消え、体に当たる', () => {
  const d = aimDirs({ x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 10 }, 3, 0.17); assert.equal(d.length, 3);
  assert.ok(d[0].x < 0 && Math.abs(d[1].x) < 1e-9 && d[2].x > 0, '左・中・右'); for (const v of d) assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - 1) < 1e-9); assert.ok(d[1].y < 0, '下の的を狙う');
  const a = { x: 0, y: 1, z: 0, dx: 0, dy: 0, dz: 1, speed: 24, age: 0, life: 2 };
  assert.equal(stepArrow(a, 0.5), true); assert.equal(a.z, 12); assert.equal(stepArrow(a, 1.6), false, '寿命');
  assert.equal(hitsPlayer({ x: 0.5, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, 0.95), true); assert.equal(hitsPlayer({ x: 2, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, 0.95), false);
  assert.equal(hitsPlayer({ x: 0, y: 3, z: 0 }, { x: 0, y: 0, z: 0 }, 0.95), false, '頭の上は外れる');
});

// 体の形
import { trunk, leg, tail, horns, bow } from '../addons/lynel-body.js'; import { safeNormals } from '../addons/lynel-model.js';
test('体の形: 数はすべて有限、つぶれた面が無い、足は地面に着く、重すぎない', () => {
  const L = [leg(true, false), leg(false, true)], parts = { trunk: trunk(), tail: tail(), horns: horns(), bow: bow(), fu: L[0].up, fl: L[0].low, ru: L[1].up, rl: L[1].low }; let tris = 0;
  for (const [k, d] of Object.entries(parts)) {
    assert.ok([...d.pos, ...d.col, ...d.uv].every(Number.isFinite), k); assert.equal(d.pos.length, d.col.length); assert.ok(Math.max(...d.idx) < d.pos.length / 3); tris += d.idx.length / 3 * (/^[fr]/.test(k) ? 2 : 1); let flat = 0;
    for (let i = 0; i < d.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => d.pos.slice(d.idx[i + q] * 3, d.idx[i + q] * 3 + 3)), u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]); if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) < 1e-9) flat++; } assert.equal(flat, 0, k + ' つぶれた面 ' + flat);
  }
  assert.ok(tris < 9500, String(tris)); for (const [d, hip, knee] of [[L[0], 1.45, L[0].knee], [L[1], 1.48, L[1].knee]]) { let low = 9; for (let i = 1; i < d.low.pos.length; i += 3) low = Math.min(low, d.low.pos[i]); assert.ok(Math.abs(hip + knee[1] + low) < 0.03, String(hip + knee[1] + low)); }
  assert.deepEqual([...safeNormals([0, 0, 0, NaN, 0, 0, 0, 0, 1])], [0, 1, 0, 0, 1, 0, 0, 0, 1]);
});
