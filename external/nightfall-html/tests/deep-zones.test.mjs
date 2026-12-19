// 地下の区画: 判定の純関数と、通知（偽のゲームで）
import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneAt, createZones, ZONE_NAME, INNER, CENTER_Z } from '../addons/deep-zones.js';

test('内側（もとの地下）は区画なし。外側は 3 つの区画', () => {
  assert.equal(zoneAt(0, 50), null); assert.equal(zoneAt(-112, -62), null); assert.equal(zoneAt(112, 162), null);
  assert.equal(zoneAt(130, 50), 'lava'); assert.equal(zoneAt(-130, 50), 'spore');
  assert.equal(zoneAt(0, 170), 'station'); assert.equal(zoneAt(0, -70), 'station');
  assert.equal(zoneAt(-150, 200), 'station', '角は駅（北と南の帯が優先）'); assert.equal(zoneAt(150, -100), 'station');
  for (const id of ['lava', 'spore', 'station']) assert.ok(ZONE_NAME[id]); assert.equal(INNER, 112); assert.equal(CENTER_Z, 50);
});
test('入った区画の名前を 1 回だけ出す。地上では出さない・戻ると出し直す', () => {
  const toasts = []; let deep = true; const G = { player: { p: { x: 0, z: 50 } }, toast: (t) => toasts.push(t) }; const X = { deepOn: () => deep };
  const z = createZones({ G, X }); const step = () => { z.tick(0.6); };
  step(); assert.equal(toasts.length, 0); G.player.p.x = 140; step(); step(); assert.equal(toasts.length, 1); assert.match(toasts[0], /溶岩の湖/); assert.equal(z.current, 'lava');
  G.player.p.x = -140; step(); assert.match(toasts[1], /胞子の森/); G.player.p.x = 0; step(); assert.equal(z.current, null); assert.equal(toasts.length, 2);
  G.player.p.x = 140; step(); assert.equal(toasts.length, 3, '戻って入り直せば、また出る');
  deep = false; step(); assert.equal(z.current, null); G.player.p.x = -140; step(); assert.equal(toasts.length, 3, '地上では出さない');
  deep = true; const n = toasts.length; z.tick(0.1); assert.equal(toasts.length, n, '0.5 秒おきにしか調べない');
});
