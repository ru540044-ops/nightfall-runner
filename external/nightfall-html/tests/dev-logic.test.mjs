import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, SPEC, createTuning, dayAt, hourOf, hourLabel, toJson, toJs, applyJson, resetTuning } from '../addons/tuning.js';
import { createFps, loadOf, fmtLoad } from '../addons/fps-monitor.js';
import { createScaler } from '../addons/dyn-scale.js';
import { validate, SAMPLE, LIMITS, emptyMap } from '../addons/map-schema.js';
import { mixTargets, heartPeriod } from '../addons/dyn-audio-mix.js';

test('既定値は元のゲームの定数と同じ（無変更なら挙動は変わらない）', () => {
  const o = { walk: 5.8, run: 9.8, jump: 7.7, gravity: 21, stamina: 0.073, regen: 0.141, accelGround: 14, accelAir: 3.4, fovGain: 2.1, fovMax: 14, bob: 0.047, land: 0.024, climbTime: 0.43, mantleReach: 1.65, slideTime: 0.78, coyote: 0.2 };
  for (const [k, v] of Object.entries(o)) assert.equal(DEFAULTS[k], v, k);
  assert.equal(DEFAULTS.hour, -1); assert.equal(DEFAULTS.god, false);
});
test('スライダー定義: 全キーが既定値を持ち、既定値は範囲内', () => {
  for (const [k, , lo, hi, step] of SPEC) { assert.ok(k in DEFAULTS, k); assert.ok(DEFAULTS[k] >= lo && DEFAULTS[k] <= hi, `${k} 範囲`); assert.ok(step > 0); }
});
test('昼夜値: 夜0・昼1・夜明け/日没はなめらか・24h 循環', () => {
  assert.equal(dayAt(0), 0); assert.equal(dayAt(3), 0); assert.equal(dayAt(12), 1); assert.equal(dayAt(22), 0);
  assert.ok(dayAt(6) > 0.3 && dayAt(6) < 0.7); assert.ok(dayAt(18.5) > 0 && dayAt(18.5) < 1);
  assert.equal(dayAt(36), dayAt(12)); assert.equal(dayAt(-12), dayAt(12));
  let prev = dayAt(5); for (let h = 5; h <= 7; h += 0.25) { assert.ok(dayAt(h) >= prev); prev = dayAt(h); }
});
test('時刻ラベル', () => { assert.equal(hourLabel(-1), 'AUTO'); assert.equal(hourLabel(6.5), '06:30'); assert.equal(hourLabel(23.25), '23:15'); });
test('書き出し: JSON / JS 定数、変更点のみ', () => {
  const t = createTuning({ run: 12 });
  assert.equal(JSON.parse(toJson(t, true)).run, 12); assert.deepEqual(JSON.parse(toJson(t, false)), { run: 12 });
  assert.match(toJs(t, false), /^const NR_TUNING = \{\n {2}run: 12,\n\};$/);
  assert.equal(Object.keys(JSON.parse(toJson(createTuning()))).length, Object.keys(DEFAULTS).length);
});
test('取り込み: 型違い・未知キー・壊れた JSON は無視し、既定値に戻せる', () => {
  const t = createTuning();
  assert.equal(applyJson(t, '{"run":11,"walk":"x","zzz":1,"god":true,"jump":null}'), 2); assert.equal(t.run, 11); assert.equal(t.walk, 5.8); assert.equal(t.god, true);
  assert.equal(applyJson(t, '{oops'), 0); assert.equal(applyJson(t, '{"run":NaN}'), 0);
  resetTuning(t); assert.deepEqual(t, DEFAULTS);
});
test('FPS モニター: 0.5 秒ごとに集計し、最悪フレームを記録する', () => {
  const f = createFps(); for (let i = 0; i < 31; i++) f.tick(1 / 60);
  assert.ok(Math.abs(f.stats().fps - 60) < 1); f.tick(0.2); f.tick(0.3);
  assert.ok(f.stats().worst >= 190 && f.stats().fps < 60);
  assert.deepEqual(loadOf(undefined), { calls: 0, tris: 0, geoms: 0, tex: 0, progs: 0 });
  assert.match(fmtLoad(loadOf({ render: { calls: 12, triangles: 34500 }, memory: { geometries: 3, textures: 4 }, programs: [1, 2] })), /^DC 12\s+△34\.5k\s+G3 T4 P2$/);
});
test('動的解像度: 遅いと下がり、軽いと戻り、OFF・PC では動かない', () => {
  let ps = 1; const tune = { dyn: true, dynAll: false, slowMs: 43, psMin: 0.68 };
  const sc = createScaler({ get: () => ps, set: (v) => { ps = v; }, isTouch: () => true, tune });
  for (let i = 0; i < 10; i++) sc.step(60); assert.equal(ps, 0.84);
  for (let i = 0; i < 200; i++) sc.step(60); assert.equal(ps, 0.68);   // 下限で止まる
  for (let i = 0; i < 180; i++) sc.step(10); assert.equal(ps, 0.76);   // 回復
  tune.dyn = false; ps = 1; for (let i = 0; i < 50; i++) sc.step(80); assert.equal(ps, 1);
  tune.dyn = true; const pc = createScaler({ get: () => ps, set: (v) => { ps = v; }, isTouch: () => false, tune });
  for (let i = 0; i < 50; i++) pc.step(80); assert.equal(ps, 1, 'PC は既定で動かない');
  tune.dynAll = true; for (let i = 0; i < 10; i++) pc.step(80); assert.equal(ps, 0.84);
  pc.reset(); assert.equal(ps, 1);
});
test('マップ検証: サンプルは通り、不正な要素は捨てて警告し、上限を守る', () => {
  const r = validate(SAMPLE); assert.ok(r.ok); assert.equal(r.map.blocks.length, 4); assert.equal(r.warnings.length, 0);
  assert.deepEqual(validate(JSON.stringify(SAMPLE)).map, r.map);
  assert.equal(validate('{oops').ok, false); assert.equal(validate(null).ok, false); assert.equal(validate([]).ok, false);
  const bad = validate({ blocks: [{ kind: 'wall', x: 0 }, { kind: 'roof', x: 'a', z: Infinity, w: -5, d: 1e9, top: 5 }, 'x', null], uv: 5, spawns: [{ type: 'dragon' }], items: [{ type: 'medkit', x: 1, z: 2 }] });
  assert.ok(bad.ok); assert.equal(bad.map.blocks.length, 1); assert.deepEqual([bad.map.blocks[0].x, bad.map.blocks[0].z, bad.map.blocks[0].w, bad.map.blocks[0].d], [0, 0, 0.5, 60]);
  assert.equal(bad.map.spawns.length, 0); assert.equal(bad.map.items.length, 1); assert.ok(bad.warnings.length >= 4);
  const big = validate({ blocks: Array.from({ length: LIMITS.blocks + 50 }, () => ({ kind: 'roof', x: 1, z: 1 })) });
  assert.equal(big.map.blocks.length, LIMITS.blocks); assert.match(big.warnings[0], /50/);
  assert.deepEqual(validate({}).map, emptyMap());
});
test('マップ検証: 座標は範囲に丸められ、障害物は高さを持つ', () => {
  const r = validate({ blocks: [{ kind: 'obstacle', x: 99999, z: -99999, top: 3 }] }).map.blocks[0];
  assert.equal(r.x, LIMITS.extent); assert.equal(r.z, -LIMITS.extent); assert.equal(r.h, 1.2);
});
test('オーディオのミックス: 夜は低音が増え、近いと緊張→心拍が速く、UV 安全地帯では静まる', () => {
  const day = mixTargets({ night: 0, nearest: 99, chased: false, safe: false });
  const night = mixTargets({ night: 1, nearest: 99, chased: false, safe: false });
  const near = mixTargets({ night: 1, nearest: 3, chased: true, safe: false });
  const safe = mixTargets({ night: 1, nearest: 3, chased: true, safe: true });
  assert.ok(night.drone > day.drone); assert.ok(day.wind > night.wind); assert.equal(day.heart, 0);
  assert.ok(near.tension > 0.6 && near.heartBpm > 110 && near.heart > night.heart && near.drone > night.drone);
  assert.ok(safe.tension < near.tension * 0.2 && safe.pad > 0 && safe.drone < near.drone && safe.heart === 0 || safe.heart < near.heart);
  assert.equal(mixTargets({ night: 0, deep: true, nearest: 99 }).night, 1);
  assert.ok(Math.abs(heartPeriod(60) - 1) < 1e-9); assert.equal(heartPeriod(0), 2);
  for (const s of [day, night, near, safe]) for (const v of Object.values(s)) assert.ok(Number.isFinite(v));
});

test('時計: ゲームの秒 → 時刻。進み続け（逆に進まない）、明るさの区切りと合う', () => {
  assert.equal(hourOf(0), 7); assert.equal(hourOf(150), 17); assert.equal(hourOf(190), 20); assert.equal(hourOf(340), 5); assert.equal(hourOf(380), 7); assert.ok(Math.abs(hourOf(360) - 6) < 1e-9, '寝て起きたら朝 6 時'); assert.equal(hourOf(-380), 7);
  let prev = 7; for (let s = 1; s < 380; s++) { let h = hourOf(s); if (h < 7) h += 24; assert.ok(h > prev); prev = h; } for (const [s, day] of [[80, 1], [250, 0]]) assert.equal(dayAt(hourOf(s)), day);
});
