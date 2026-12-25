import test from 'node:test';
import assert from 'node:assert/strict';
import { RIVALS } from '../../openworld/src/play/live-grow.js';
import { AGAIN, ANSWER, CAST, QUICK, TIPS } from '../../openworld/src/play/watch-cast.js';
import { airing, bondOf, createShow, heartOf, nextIn, onAir, startedNow, viewersOf } from '../../openworld/src/play/watch-rules.js';
import { watchSpot } from '../../openworld/src/play/watch-spot.js';
import { PLACE, PROPS } from '../../openworld/src/world/stage-props.js';
import { CLIPS } from '../../openworld/src/people/motion.js';
import { TALK as T } from '../../openworld/src/play/live-lines.js';
import { SCENE } from '../../openworld/src/play/live-lines-scene.js';
import { LANDS, walkHeight } from '../../openworld/src/world/lands.js';
import { createSolids } from '../../openworld/src/world/solids.js';

const seeded = (s) => () => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const TALK = { ...T, ...SCENE }, MAP = { still: 'idle', aimless: 'gaze' }, clip = (c) => MAP[c] || c;
test('配信者 12 人の中身: 順番と数が合い、動き・置く物・コメントの種類が全部ある', () => {
  assert.equal(CAST.length, RIVALS.length); assert.equal(CAST.length, 12);
  CAST.forEach((c, i) => {
    const n = RIVALS[i][0]; assert.ok(c.t && c.thx.includes('{w}'), n); assert.ok(c.hi.length >= 1 && c.say.length >= 5 && c.act.length >= 2 && c.ev.length >= 3 && c.fan.length >= 5, n); if (c.prop) assert.ok(PROPS[c.prop] && PLACE[c.prop], n); assert.ok(c.how === 'walk' || PLACE[c.prop || 'none'], n);
    for (const a of c.act) { assert.ok(CLIPS[clip(a[0])], `${n} の動き ${a[0]}`); assert.ok(TALK[a[3]], `${n} のコメント ${a[3]}`); } for (const e of c.ev) { assert.ok(CLIPS[clip(e[1])], `${n} の動き ${e[1]}`); assert.ok(TALK[e[3]], `${n} のコメント ${e[3]}`); }
  }); for (const [, , k] of ANSWER) assert.ok(CLIPS[clip(k)], k);
});
test('いつ開いても 3 人以上が配信していて、並びは見ている人が多い順', () => {
  for (let d = 1; d <= 20; d++) for (let h = 0; h < 24; h += 0.5) { const L = airing(d, h); assert.ok(L.length >= 3, `${d} 日 ${h} 時`); assert.equal(new Set(L).size, L.length); const v = L.map((i) => viewersOf(i, d, h)); assert.deepEqual(v, [...v].sort((a, b) => b - a)); assert.deepEqual(L, airing(d, h)); }
  const seen = new Set(); for (let h = 0; h < 24; h++) airing(3, h).forEach((i) => seen.add(i)); assert.ok(seen.size >= 11, '1 日で、ほとんどの人に会える'); const L = airing(2, 21); let i = L[0]; for (let k = 0; k < L.length; k++) i = nextIn(L, i); assert.equal(i, L[0]);
});
test('夜中をまたぐ配信は、日が変わっても続いている', () => {
  const i = CAST.findIndex((c) => c.on[1] > 24); assert.ok(i >= 0); let n = 0; for (let d = 1; d < 40; d++) if (onAir(i, d, 23.9)) { assert.ok(onAir(i, d + 1, 0.1), `${d} 日`); n++; } assert.ok(n > 25);
});
test('配信の流れ: あいさつ → 話・動き → 出来事。コメントは読まれる事があり、投げ銭にはかならずお礼', () => {
  for (let i = 0; i < 12; i++) {
    const rnd = seeded(7 + i), b = { n: 1, y: 0, on: 0 }, S = createShow(i, 'テスト', b, rnd), out = []; for (let t = 0; t < 240; t += 0.1) { const e = S.step(0.1); if (e) out.push(e); } assert.ok(CAST[i].hi.includes(out[0].say)); assert.ok(out.length > 25 && out.length < 90, `${out.length} 個`); assert.ok(out.some((e) => e.ev), '出来事'); assert.ok(out.every((e) => e.say && CLIPS[clip(e.clip)] && !/\{w\}/.test(e.say)));
    S.tip(5000); let thanks = null; for (let t = 0; t < 8 && !thanks; t += 0.1) { const e = S.step(0.1); if (e?.say.includes('テスト')) thanks = e; } assert.ok(thanks, 'お礼'); assert.equal(b.y, 5000);
  }
  const b = { n: 1, y: 0, on: 0 }, S = createShow(0, 'テスト', b, seeded(3)); let ok = 0; for (let k = 0; k < 200; k++) { if (S.hear('はじめまして！')) ok++; } assert.ok(ok > 80 && ok < 150, `読まれた ${ok}`); assert.ok(S.busy <= 2);
});
test('よく来る人は覚えてもらえる。なじみは 5 まで', () => {
  const L = {}, b = bondOf(L, 4); assert.equal(bondOf(L, 4), b); assert.equal(heartOf(b), 0); b.n = 3; assert.equal(heartOf(b), 1); b.y = 40_000; assert.equal(heartOf(b), 4); b.y = 1e9; assert.equal(heartOf(b), 5); const S = createShow(4, 'テスト', b, seeded(9)); let hit = false; for (let t = 0; t < 40; t += 0.1) { const e = S.step(0.1); if (e && AGAIN.some((q) => e.say === q.replace(/\{w\}/g, 'テスト'))) hit = true; } assert.ok(hit); assert.ok(TIPS.every((y, i) => !i || y > TIPS[i - 1]) && QUICK.length >= 5);
});
test('フォローした人が始めると、1 日に 1 回だけ知らせる', () => {
  const L = {}, i = 5, b = bondOf(L, i); const h = CAST[i].on[0] % 24; assert.equal(startedNow(L, 1, h + 0.1), -1); b.on = 1; let n = 0; for (let d = 1; d <= 30; d++) for (let q = 0; q < 24; q += 0.1) if (startedNow(L, d, q) === i) n++; assert.ok(n > 20 && n <= 30, `${n} 回`);
});
test('立つ所は、かならず歩道。前にカメラと物を置けて、壁にうまらない', () => {
  for (const id of ['jp', 'us']) { const land = LANDS[id](), H = walkHeight(land), S = createSolids(land.floor), rnd = seeded(11), [x, , z] = land.start; let n = 0; for (let k = 0; k < 40; k++) { const q = watchSpot({ land, solids: S, loaded: () => true, x, z, rnd }); if (!q) continue; n++; assert.ok(H(q.x, q.z) >= 0.1, `${id} 歩道`); const d = Math.hypot(q.x - x, q.z - z); assert.ok(d < 260 && d >= 7, `自分から ${d.toFixed(1)} m`); } assert.ok(n >= 38, `${id} ${n}`); assert.equal(watchSpot({ land, solids: S, loaded: () => false, x, z, rnd }), null); }
});
