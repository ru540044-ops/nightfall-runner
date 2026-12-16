import test from 'node:test';
import assert from 'node:assert/strict';
import { windowLayout, TONES } from '../../src/gfx/tex/window-layout.js';
import { FacadeBuilder, kindFor } from '../../src/world/facade-builder.js';
import { Collision } from '../../src/world/collision.js';
import { BUILDINGS } from '../../src/world/layout.js';

test('windowLayout: 同じ seed で同じ結果（決定的）', () => {
  assert.deepEqual(windowLayout(7, 6, 6), windowLayout(7, 6, 6));
  assert.notDeepEqual(windowLayout(7, 6, 6).lit, windowLayout(8, 6, 6).lit);
});
test('windowLayout: 点灯率は 25〜50%、色味は 4 種すべて出て、TV の青は少数派', () => {
  const l = windowLayout(3, 16, 16), n = l.lit.length, on = l.lit.filter(Boolean).length / n;
  assert.ok(on > 0.25 && on < 0.5, `点灯率 ${on}`);
  assert.equal(TONES.length, 4);
  const c = [0, 0, 0, 0]; l.tone.forEach((t) => c[t]++);
  assert.ok(c.every((v) => v > 0)); assert.ok(c[3] < c[0]);
});
test('FacadeBuilder: 衝突ボックスは従来の建物ボックスと完全に同じ（見た目だけの変更）', () => {
  const old = new Collision(), neu = new Collision();
  for (const b of BUILDINGS) old.add(b.x - b.w / 2, 0, b.z - b.d / 2, b.x + b.w / 2, b.h, b.z + b.d / 2);
  const fb = new FacadeBuilder(neu); BUILDINGS.forEach((b, i) => fb.add(b, kindFor(i)));
  assert.deepEqual(neu.boxes, old.boxes);
});
test('kindFor: 建物ごとに種類が混ざる', () => {
  const kinds = new Set(BUILDINGS.map((_, i) => kindFor(i))); assert.ok(kinds.size >= 3);
});
import { textureMB, TEXTURE_BUDGET_MB } from '../../src/gfx/tex/budget.js';
import { TIERS } from '../../src/gfx/quality.js';
test('テクスチャの GPU 合計は予算内（MID ≤ 8MB / HIGH ≤ 24MB）で、低いティアほど小さい', () => {
  assert.ok(textureMB(TIERS.mid) <= TEXTURE_BUDGET_MB.mid, `mid ${textureMB(TIERS.mid).toFixed(1)}MB`);
  assert.ok(textureMB(TIERS.high) <= TEXTURE_BUDGET_MB.high, `high ${textureMB(TIERS.high).toFixed(1)}MB`);
  assert.ok(textureMB(TIERS.low) <= textureMB(TIERS.mid) && textureMB(TIERS.mid) < textureMB(TIERS.high));
});
