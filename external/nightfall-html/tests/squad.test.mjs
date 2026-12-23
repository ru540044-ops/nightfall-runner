import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodePerson } from '../addons/people-shape.js';
import { measure, torsoRings } from '../addons/squad-fit.js';
import { POSES, solveArm, bendArm, unbendArm, limbs, blendPose, alongWeapon, stanceOf } from '../addons/squad-pose.js';
import { buildGear, STUFF } from '../addons/squad-gear.js';
import { TROOPS } from '../addons/squad-view.js';

const data = JSON.parse(fs.readFileSync(new URL('../assets/people/people.json', import.meta.url)));
const body = Object.fromEntries([...new Set(Object.values(TROOPS).flatMap((t) => t.kinds))].map((k) => { const d = decodePerson(data[k]); return [k, { d, m: measure(d, data[k].piv) }]; }));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('腕の逆算: 届く場所なら、手がぴったりそこへ行く', () => {
  for (const { m } of Object.values(body)) for (const side of ['R', 'L']) for (let i = 0; i < 200; i++) {
    const arm = m.arms[side], len = far(arm.S, arm.E) + far(arm.E, arm.H), a = i * 2.39996, h = -0.9 + (i / 200) * 1.7, r = len * (0.45 + ((i * 7) % 50) / 100), s = Math.sqrt(1 - Math.min(0.98, h * h)), T = [arm.S[0] + Math.sin(a) * s * r, arm.S[1] + h * r, arm.S[2] + Math.abs(Math.cos(a)) * s * r + 0.05];
    if (Math.hypot(T[0] - arm.S[0], T[2] - arm.S[2]) < 0.12) continue; const q = solveArm(arm, T); assert.ok(q.every(Number.isFinite)); if (far(T, arm.S) < len * 0.99) assert.ok(far(bendArm(arm, q), T) < 0.012, `${i} ずれ ${far(bendArm(arm, q), T)}`);
  }
});
test('盾の向き: 曲げる前へ戻して、また曲げると元の場所', () => {
  const arm = body.manA.m.arms.L, q = solveArm(arm, [0.1, 1.2, 0.4]); for (const P of [[0, 0, 0], [0.2, 1.4, 0.5], [-0.3, 0.9, 0.2]]) assert.ok(far(bendArm(arm, q, unbendArm(arm, q, P)), P) < 1e-9);
});
test('構え: 全部の隊・全部の体で、手が武器を握っている', () => {
  for (const [kind, T] of Object.entries(TROOPS)) for (const k of T.kinds) for (const [name, pose] of Object.entries(POSES[kind])) {
    const { m } = body[k], p = blendPose(null, pose, 1), q = limbs(kind, p, m.arms), R = bendArm(m.arms.R, q.R), L = bendArm(m.arms.L, q.L), id = `${kind} ${k} ${name}`; assert.ok([...q.R, ...q.L, ...q.grip, q.th, q.yaw].every(Number.isFinite), id);
    assert.ok(far(q.grip, kind === 'bow' ? L : R) < 1e-9, id + ' 武器が手にない'); if (pose.on) assert.ok(far(alongWeapon(q.grip, q.th, q.yaw, pose.on), L) < 0.09, `${id} 左手が武器から ${far(alongWeapon(q.grip, q.th, q.yaw, pose.on), L).toFixed(3)} m 離れている`);
    if (kind === 'bow' && !pose.R) assert.ok(Math.abs(L[2] - R[2] - 0.17 - pose.draw) < 0.06 && Math.abs(L[0] - R[0]) < 0.04, id + ' 右手が弦にない'); assert.ok(R[1] > 0.6 && L[1] > 0.6, id + ' 手が低すぎる');
  }
});
test('構えの選び方', () => {
  const v = (o) => ({ kind: 'sword', swing: 0, cool: 9, moving: false, ...o }); assert.equal(stanceOf(v({})), 'idle'); assert.equal(stanceOf(v({ moving: true })), 'walk'); assert.equal(stanceOf(v({ swing: 0.3 }), 0), 'hit'); assert.equal(stanceOf(v({ cool: 0.1 }), 1), 'wind'); assert.equal(stanceOf(v({ cool: 0.7 }), 1), 'ready'); assert.equal(stanceOf(v({ cool: 0.1 }), 5), 'idle');
});
test('装備の形: 重さ・重み・色が正しく、胴の鎧は体を包む', () => {
  for (const [kind, T] of Object.entries(TROOPS)) for (const k of T.kinds) for (const lo of [false, true]) {
    const { d, m } = body[k], g = buildGear(kind, d, m, { lo }), n = g.pos.length / 3, id = `${kind} ${k} ${lo ? '遠' : '近'}`; assert.ok(g.tris < (lo ? 1300 : 3100), `${id} が重い ${g.tris}`); for (const [a, c] of [['nor', 3], ['uv', 2], ['c', 4], ['w', 4], ['k', 4]]) { assert.equal(g[a].length, n * c, id + a); assert.ok(g[a].every(Number.isFinite), id + a); }
    const groups = new Set(); for (let i = 0; i < n; i++) { groups.add(g.k[i * 4 + 1]); assert.ok(Math.abs(g.w[i * 4]) <= 1 && Math.abs(g.w[i * 4 + 2]) <= 1 && g.k[i * 4] >= 0 && g.k[i * 4] <= 1.001); } assert.ok(groups.has(1), id + ' 武器がない');
  }
  const { d, m } = body.manA, y0 = m.hip[1] + 0.13, y1 = m.neck[1] - 0.12, R = torsoRings(d, { y0, y1, rows: 8, seg: 20, off: 0.02 }); let out = 0, all = 0;
  for (let i = 0; i < d.pos.length / 3; i++) { const [x, y, z] = d.pos.subarray(i * 3, i * 3 + 3); if (y < y0 || y > y1 || Math.abs(d.w[i * 4 + 2]) > 0.2 || d.k[i * 2] > 0.3) continue; all++; const row = R[Math.round(((y - y0) / (y1 - y0)) * 7)], p = row[Math.round(((Math.atan2(x, z - 0.015) / (Math.PI * 2) + 1) % 1) * 20) % 20]; if (Math.hypot(x, z - 0.015) > Math.hypot(p[0], p[2] - 0.015) + 0.004) out++; } assert.ok(all > 60 && out / all < 0.04, `鎧から体がはみ出す ${out} / ${all}`);
  for (const s of Object.values(STUFF)) assert.equal(s.length, 6);
});
