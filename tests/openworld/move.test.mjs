// 新しいゲーム（openworld/）の主人公・運転・当たり判定・時計・セーブを確かめる
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELS } from '../../openworld/src/cars/models.js';
import { carBody } from '../../openworld/src/cars/body.js';
import { bustle, createClock } from '../../openworld/src/core/clock.js';
import { fresh, parse } from '../../openworld/src/core/save.js';
import { CLIPS, NAMES, NB } from '../../openworld/src/people/motion.js';
import { bake } from '../../openworld/src/people/skeleton.js';
import { createDrive } from '../../openworld/src/player/drive.js';
import { createWalker } from '../../openworld/src/player/walker.js';
import { createSolids } from '../../openworld/src/world/solids.js';
import { readFileSync } from 'node:fs';

const world = (...b) => { const s = createSolids(() => 0); s.add('t', Float32Array.from(b.flat())); return s; }, walk = (p, sec, x, z, run = false) => { for (let i = 0; i < sec * 60; i++) p.step(1 / 60, x, z, run, false); return p; };
test('壁は通りぬけない。段差は上がれて、高い台には上がれない', () => {
  const s = world([0, 1.5, 5, 10, 3, 0.4], [6, 0.1, 0, 3, 0.2, 3], [-6, 0.6, 0, 3, 1.2, 3]); assert.ok(walk(createWalker(s, [0, 0, 0, 0]), 4, 0, 1, true).z < 4.6); const up = walk(createWalker(s, [3, 0, 0, 0]), 1.6, 1, 0); assert.ok(up.x > 5 && Math.abs(up.y - 0.2) < 0.02, `${up.x} ${up.y}`); assert.ok(walk(createWalker(s, [-3, 0, 0, 0]), 4, -1, 0).x > -4.6);
});
test('ジャンプして着地する。走るのは歩くより速い', () => { const s = world([90, 0, 90, 1, 1, 1]), p = createWalker(s, [0, 0, 0, 0]); p.step(1 / 60, 0, 0, false, true); let top = 0; for (let i = 0; i < 90; i++) { p.step(1 / 60, 0, 0, false, false); top = Math.max(top, p.y); } assert.ok(top > 0.7 && top < 1.3, `${top}`); assert.ok(p.on && p.y === 0); assert.ok(walk(createWalker(s, [0, 0, 0, 0]), 3, 0, 1, true).z > walk(createWalker(s, [0, 0, 0, 0]), 3, 0, 1).z * 2); });
test('区画を捨てると、当たり判定も消える', () => { const s = world([0, 1, 0, 2, 2, 2]); assert.equal(s.ground(0, 0, 9), 2); s.remove('t'); assert.equal(s.ground(0, 0, 9), 0); assert.equal(s.size, 0); });
const car = (k = 'sedan') => ({ kind: k, model: MODELS[k], x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, v: 0, steer: 0, roll: 0, pitch: 0, lean: 0 }), run = (d, c, sec, i, o = []) => { for (let k = 0; k < sec * 60; k++) d(c, { gas: 0, brake: 0, x: 0, hand: false, ...i }, 1 / 60, o); return c; };
test('運転: 加速して最高速をこえず、ブレーキで止まり、右ハンドルで右へ曲がる', () => {
  const d = createDrive(world([900, 0, 900, 1, 1, 1])); for (const k of ['sedan', 'kei', 'sports', 'bike', 'truck']) { const c = run(d, car(k), 60, { gas: 1 }); assert.ok(c.v * 3.6 <= c.model.speed + 1 && c.v * 3.6 > c.model.speed * 0.7, `${k} ${c.v * 3.6}`); } const c = run(d, car(), 6, { gas: 1 }); assert.ok(c.v > 14); run(d, c, 5, { brake: 1 }); assert.ok(c.v < 0.7); const r = run(d, run(d, car(), 2, { gas: 1 }), 1.2, { gas: 0.4, x: 1 }); assert.ok(r.x < -1, `南向き（+z）に走って右 = -x: ${r.x}`);
});
test('運転: 壁とほかの車にぶつかると止まる', () => { const d = createDrive(world([0, 2, 40, 60, 4, 1])), c = run(d, car(), 6, { gas: 1 }); assert.ok(c.z < 38, `${c.z}`); const e = run(createDrive(world([900, 0, 900, 1, 1, 1])), car(), 5, { gas: 1 }, [{ x: 0, z: 30, hx: 0, hz: 1, v: 0, len: 4.6, wide: 1.8 }]); assert.ok(e.z < 27, `${e.z}`); });
test('車の形: 壊れた数字が無く、大きさが表と合う', () => { for (const [k, o] of Object.entries(MODELS)) for (const fine of [true, false]) { const g = (o.build || carBody)(o, fine); assert.ok(g.pos.every(Number.isFinite), k); let hi = 0, lo = 0; for (let i = 2; i < g.pos.length; i += 3) { hi = Math.max(hi, g.pos[i]); lo = Math.min(lo, g.pos[i]); } assert.ok(Math.abs(hi - lo - o.L) < 0.5, `${k} ${hi - lo}`); assert.ok(g.idx.length / 3 < (fine ? 9000 : 2600), `${k} ${g.idx.length / 3}`); } });
test('人の動き: どの種類の人でも、足が地面から離れすぎず、もぐらない', () => {
  const d = JSON.parse(readFileSync(new URL('../../openworld/public/people/people.json', import.meta.url))), par = d.bones.map((b) => b[1]); assert.equal(d.bones.length, NB); for (const [k, q] of Object.entries(d.kinds)) { const b = bake(q, par, NAMES, 30); assert.ok(b.data.every(Number.isFinite), k); assert.ok(b.clips.walk.speed / q.h > 0.5 && b.clips.walk.speed / q.h < 0.8, `${k} ${b.clips.walk.speed}`); assert.ok(b.clips.run.speed > b.clips.walk.speed * 1.8); } for (const n of NAMES) assert.ok(CLIPS[n].sec > 0);
});
test('時計: 48 分で 1 日。雨でぬれ、止むと乾く。深夜は人が少ない', () => { const c = createClock({ hour: 23.5, day: 2, rnd: () => 0.99 }); for (let i = 0; i < 120; i++) c.step(1); assert.equal(c.day, 3); assert.ok(c.hour < 1); assert.match(c.text(), /^00:\d\d$/); c.set('rain'); for (let i = 0; i < 90; i++) c.step(1); assert.ok(c.w.wet > 0.9 && c.w.rain > 0.9); c.set('clear'); for (let i = 0; i < 260; i++) c.step(1); assert.ok(c.w.wet < 0.1); assert.ok(bustle(3) < 0.2 && bustle(12) > 0.9 && bustle(12, 1) < bustle(12)); });
test('セーブ: 往復して同じ。壊れたデータでも初めから遊べる', () => { const s = { ...fresh(), yen: 1234, hour: 20 }; assert.deepEqual(parse(JSON.stringify(s)), s); for (const t of ['', '{', 'null', '[]', '{"v":99}', '{"v":1,"yen":"x"}']) assert.equal(parse(t).yen, 30000); });
