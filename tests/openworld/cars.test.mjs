// 車の種類・街を走る車・店の表が、食いちがっていないか
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIXED, MODELS } from '../../openworld/src/cars/models.js';
import { KINDS } from '../../openworld/src/life/traffic.js';
import { FLOW_KINDS } from '../../openworld/src/life/freeway.js';
import { NEW_CARS, RENT, USED } from '../../openworld/src/play/data.js';
import { COMMANDS } from '../../openworld/src/admin/commands.js';
import { LANDS } from '../../openworld/src/world/lands.js';

const ADDED = ['super', 'drift', 'muscle', 'cabrio', 'limo', 'grand', 'ev', 'retro', 'jeep', 'wagon', 'camper', 'keitruck', 'scooter', 'chopper', 'ambulance', 'fire', 'school'], WORKING = ['ambulance', 'fire', 'school'];

test('足した車: 名前・速さ・形がそろっている', () => {
  for (const k of ADDED) { const m = MODELS[k]; assert.ok(m?.name, k); assert.ok(m.speed > 60 && m.speed < 400, k); assert.ok(m.accel > 0 && m.L > 1 && m.W > 0.2 && m.H > 0.8, k); }
  const names = Object.values(MODELS).map((m) => m.name).filter(Boolean); assert.equal(new Set(names).size, names.length, '同じ名前がある');
});
test('店の車には全部、値段がある。働く車は売っていない', () => {
  for (const l of ['jp', 'us']) { assert.equal(new Set(NEW_CARS[l]).size, NEW_CARS[l].length); for (const k of NEW_CARS[l]) { assert.ok(MODELS[k].price > 0, k); assert.ok(!WORKING.includes(k), k); } const p = NEW_CARS[l].map((k) => MODELS[k].price); assert.deepEqual(p, [...p].sort((a, b) => a - b), '安い順'); for (const [k, yen] of RENT[l]) assert.ok(MODELS[k] && yen > 0 && yen < MODELS[k].price, k); }
  for (const [k, yen, land] of USED) { assert.ok(yen > 0 && yen < MODELS[k].price, k); assert.ok(!land || NEW_CARS[land].includes(k), k); }
});
test('街と高速を走る車: 長さが本当の形と合う', () => {
  for (const L of [KINDS, FLOW_KINDS, LANDS.us().kinds]) for (const [k, w, len] of L) { assert.ok(MODELS[k], k); assert.ok(w > 0, k); assert.ok(Math.abs(len - MODELS[k].L) < 0.6, `${k} ${len} ${MODELS[k].L}`); }
  for (const l of ['jp', 'us']) for (const k of LANDS[l]().park) assert.ok(MODELS[k], k);
});
test('体が外に見える乗り物には、座る所がある', () => { for (const [k, m] of Object.entries(MODELS)) if (m.bike || m.open) assert.equal(m.seat?.length, 2, k); });
test('救急車と消防車は、色が決まっていてサイレンが鳴る', () => { for (const k of ['ambulance', 'fire']) { assert.equal(MODELS[k].siren, 1); assert.equal(FIXED[k], MODELS[k].fixed); } assert.ok(FIXED.school !== undefined); });
test('管理者の命令で、足した車が全部出せる', () => { const got = [], A = { car: (k) => { got.push(k); return 'ok'; }, own: (k) => { got.push(k); return 'ok'; } }; for (const k of ADDED) assert.equal(COMMANDS.car.run([k], A), 'ok', k); assert.equal(COMMANDS.own.run(['fire'], A), null); });
