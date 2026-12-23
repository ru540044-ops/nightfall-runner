// ラジオの曲: どの局も、音の並びが正しい
import assert from 'node:assert/strict';
import test from 'node:test';
import { STATIONS, barOf, cells, hz } from '../../openworld/src/audio/tunes.js';

test('局の設計図: 16 マス・4 小節・3 曲ずつ', () => { assert.equal(new Set(STATIONS.map((s) => s.id)).size, STATIONS.length); for (const s of STATIONS) { for (const k of ['kick', 'snare', 'hat']) assert.equal(s[k].length, 16, s.id + k); assert.equal(cells(s.bass).length, 16); assert.ok(cells(s.bass).every((v) => v === null || (v >= 0 && v <= 12)), s.id + s.bass); assert.equal(s.songs.length, 3); for (const g of s.songs) { assert.equal(g.length, 4); for (const c of g) assert.ok(c.notes.every((n) => n > 40 && n < 90), s.id); } } assert.equal(Math.round(hz(69)), 440); });
test('1 曲ぶん（52 小節）: 同じ曲は同じ音、音の数と高さが無理のない範囲', () => { for (const s of STATIONS) for (const seed of [1, 2, 3]) { let lead = 0; for (let b = 0; b < 52; b++) { const L = barOf(s, b, seed); assert.deepEqual(L, barOf(s, b, seed)); assert.ok(L.length > 0 && L.length < 60, s.id + b + ' ' + L.length); for (const e of L) { assert.ok(e.at >= 0 && e.at < 1.02 && e.d > 0 && e.g > 0); for (const n of [].concat(e.n)) if (n) assert.ok(n > 20 && n < 100, s.id + ' ' + e.k + n); } lead += L.filter((e) => e.k === s.lead && !Array.isArray(e.n)).length; } assert.ok(lead > 30, s.id + lead); } });
