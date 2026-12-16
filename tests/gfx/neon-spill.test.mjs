import test from 'node:test';
import assert from 'node:assert/strict';
import { signPlacements, SIGNS } from '../../src/gfx/lights/neon-signs.js';
import { spillQuad, SPILL_MAX_LEN } from '../../src/gfx/lights/neon-spill.js';
import { BUILDINGS, FIRE_ESCAPES } from '../../src/world/layout.js';
import { reservedXZ } from '../../src/world/story-layout.js';

const reserved = reservedXZ();
const place = () => signPlacements(BUILDINGS, 5, reserved, FIRE_ESCAPES);
test('看板の配置は決定的で、十分な数がある', () => {
  assert.deepEqual(place(), place()); assert.ok(place().length >= 16, `${place().length} 枚`);
  assert.notDeepEqual(signPlacements(BUILDINGS, 6, reserved, FIRE_ESCAPES).map((s) => s.x), place().map((s) => s.x));
});
test('看板は路地側の壁面にあり、法線は路地を向く。高さは建物内', () => {
  for (const s of place()) {
    const b = BUILDINGS.find((q) => Math.abs(q.x - s.x) <= q.w / 2 && ((s.nz > 0 && q.z < 0) || (s.nz < 0 && q.z > 0)));
    assert.ok(b, `建物が見つからない ${s.x}`);
    const wall = b.z + s.nz * b.d / 2; assert.ok(Math.abs(s.z - wall) < 0.1);
    assert.equal(s.nz, b.z < 0 ? 1 : -1); assert.ok(s.y > 4 && s.y + s.h / 2 < b.h);
    assert.ok(s.cell >= 0 && s.cell < SIGNS.length);
  }
});
test('予約地点（発電機・端末・NPC・バッテリー等）の 2m 以内に看板が出ない', () => {
  for (const s of place()) for (const [rx, rz] of reserved) assert.ok(Math.hypot(rx - s.x, rz - s.z) >= 2);
});
test('非常階段の範囲に看板が被らない', () => {
  for (const e of FIRE_ESCAPES) { const b = BUILDINGS[e.b]; for (const s of place()) { if (Math.abs(s.x - b.x) <= b.w / 2 && Math.sign(s.nz) === (e.face === 's' ? 1 : -1) && Math.abs(s.z - (b.z + (e.face === 's' ? 1 : -1) * b.d / 2)) < 0.2) assert.ok(s.x + s.w / 2 <= e.x - 1 || s.x - s.w / 2 >= e.x + 5.5); } }
});
test('光だまり: 長さは 13m 以下で法線方向に伸び、高すぎる看板は null', () => {
  const s = place()[0], q = spillQuad({ ...s, spill: 30 });
  assert.ok(q.len <= SPILL_MAX_LEN);
  const far = q.v[2], near = q.v[0];
  assert.ok(Math.hypot(far[0] - s.x, far[1] - s.z) > Math.hypot(near[0] - s.x, near[1] - s.z));
  assert.ok(Math.sign(((q.v[2][0] + q.v[3][0]) / 2 - s.x) * s.nx + ((q.v[2][1] + q.v[3][1]) / 2 - s.z) * s.nz) > 0, '法線側へ');
  assert.equal(spillQuad({ ...s, y: 20 }), null);
});
