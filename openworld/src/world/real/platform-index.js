// 駅のホームを、街の区画ごとに引く表（純ロジック。Worker の中で使う）: 区画 → ホームの切れ、建物のくりぬき、遠くの形
import { layerOf } from '../jp/layers.js';
import { deckAt } from './decks.js';
import { EVERY, RISE, boardsOf, layPlatforms, spot } from './platform.js';
import { buildLegs, buildPlatform, openHouses, platformForms, roofed } from './platform-parts.js';
import { buildGate, gateForm, gatesOf } from './gate.js';
import { inside } from './poly.js';

const W = 48, D = 52, METAL = layerOf('metal'), CONC = layerOf('concrete');
/** data = rail.bin の中身、high = 地面の高さ */
export function createPlatformIndex(id, data, high) {
  const list = layPlatforms(id, data), cells = new Map(), near = new Map(); for (const P of list) { P.boards = boardsOf(P); for (let j = 0; j < P.n - 1; j++) { const o = spot(P, (j + 0.5) * EVERY, 1), k = Math.floor(o.x / W) + ',' + Math.floor(o.z / D); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ P, j }); } }
  const doors = gatesOf(id), door = (n, t) => doors.filter((g) => Math.floor(g.x / W) === n && Math.floor(g.z / D) === t);
  const at = (n, t) => cells.get(n + ',' + t) || [], round = (n, t, r) => { const k = n + ',' + t; let q = near.get(k); if (!q) { q = []; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) q.push(...at(n + a, t + b)); if (near.size > 400) near.clear(); near.set(k, q); } return q; };
  return {
    list, at,
    /** 区画 (n, t) の建物の表を、ホームと電車の通る所だけ開ける */
    open: (houses, n, t) => openHouses(houses, round(n, t, 3), high, inside),
    /** 近くの形。decks = まわりの高架 */
    build(S, n, t, env, decks, houses) {
      for (const b of houses) if (b.legs) { let x = 0, z = 0; const r = b.rings[0]; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } buildLegs(S, b, high((x * 2) / r.length, (z * 2) / r.length) + 0.12); }
      const rails = (x, z, y) => decks.some((d) => { if (d.kind !== 'rail' && d.kind !== 'road') return false; const h = deckAt({ ...d, w: d.w + 2, len: d.len + 2 }, x, z); return h !== null && h < y + 0.5; }); for (const { P, j } of at(n, t)) buildPlatform(S, P, j, { ...env, rails, boards: P.boards });
      for (const g of door(n, t)) buildGate(S, g, id === 'newyork', high, env.light, list[g.on[0]]?.color);
    },
    forms: (n, t) => [...at(n, t).flatMap(({ P, j }) => platformForms(P, j)), ...door(n, t).map((g) => gateForm(g, high))],
    /** 遠くから見る形: 床と屋根と、横の面だけ */
    far(S, n, t) {
      for (const { P, j } of at(n, t)) { const a = j * EVERY, A = spot(P, a, 0), B = spot(P, a + EVERY - 1e-3, 0), Aw = spot(P, a, A.w), Bw = spot(P, a + EVERY - 1e-3, B.w), us = P.us, top = (y, c, l) => { const q = [[A.x, A.y + y, A.z], [B.x, B.y + y, B.z], [Bw.x, Bw.y + y, Bw.z], [Aw.x, Aw.y + y, Aw.z]]; if (P.side > 0) q.reverse(); S.quad(...q, 0, 1, 0, [[0, 0], [8, 0], [8, 4], [0, 4]], c, l); }, sd = (p, q, s, y0, y1, c) => { const nx = -A.uz * P.side * s, nz = A.ux * P.side * s, v = [[p.x, p.y + y0, p.z], [q.x, q.y + y0, q.z], [q.x, q.y + y1, q.z], [p.x, p.y + y1, p.z]], f = -(q.z - p.z) * nx + (q.x - p.x) * nz; if (f > 0) v.reverse(); S.quad(...v, nx, 0, nz, [[0, 0], [8, 0], [8, 2], [0, 2]], c, CONC); };
        top(0, us ? 0x8d7a60 : 0xb1aea6, CONC); if (roofed(P, j)) top(us ? 3.3 : 3.45, us ? 0x59665c : 0x7d888d, METAL); sd(A, B, -1, -RISE, 0, us ? 0x59605a : 0xc4c1b8); if (!A.isle) sd(Aw, Bw, 1, -RISE - 0.4, us ? 2.3 : 1.9, us ? 0x9fb0a2 : 0xe4e0d4); }
    },
  };
}
