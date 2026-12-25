// まいたお金の行き先（純ロジック）: 手から飛ぶ → 地面に落ちる → 拾われる・拾いなおす・風で飛ぶ。まいた額 = 拾われた額 + 拾いなおした額 + 飛んだ額 + 残り
import { LIFE, MOST } from './cash-rules.js';

const HEAVY = { wad: 1, pile: 1 };
export function createPile({ most = MOST, rnd = Math.random } = {}) {
  const pool = Array.from({ length: most }, () => ({ on: false, id: 0, gift: false, k: 'one', v: 0, x0: 0, y0: 0, z0: 0, x: 0, y: 0, z: 0, t: 0, sec: 1, hop: 0, yaw: 0, seed: 0, low: true, w: 0, still: false })), sum = { out: 0, taken: 0, back: 0, lost: 0 }; let at = 0, n = 0, id = 0;
  const S = {
    pool, sum, get count() { return n; }, get left() { let y = 0; for (const q of pool) if (q.on) y += q.v; return y; },
    /** まく。list = split() の答え、from = 手の場所、(dx, dz) = 向き（長さ 1）、far・wide = どこまで飛ぶか、w = 場所を調べる道具 { ray, ground }、gift = 管理者のタダの分 */
    throw(list, from, dx, dz, far, wide, w, gift = false) {
      for (const { k, v } of list) {
        const q = pool[at]; at = (at + 1) % most; if (q.on) { sum.lost += q.v; n--; } const a = rnd() * 6.28319, r = Math.sqrt(rnd()) * wide, tx = from.x + dx * far + Math.cos(a) * r, tz = from.z + dz * far + Math.sin(a) * r, h = Math.max(0, Math.min(1, w.ray(from.x, from.y, from.z, tx, from.y, tz))), f = h < 1 ? h * 0.9 : 1;
        q.on = true; q.id = ++id; q.gift = gift; q.k = k; q.v = v; q.x0 = from.x; q.y0 = from.y; q.z0 = from.z; q.x = from.x + (tx - from.x) * f; q.z = from.z + (tz - from.z) * f; q.y = w.ground(q.x, q.z, from.y); q.t = -rnd() * 0.16; const drop = Math.max(0, from.y - q.y); q.sec = HEAVY[k] ? 0.35 + Math.sqrt(drop / 4.9) : 0.75 + rnd() * 0.7 + drop / 2.8; q.hop = HEAVY[k] ? 0.5 + rnd() * 0.5 : 0.5 + rnd() * 1.1; q.yaw = rnd() * 6.28319; q.seed = rnd(); q.low = q.y < 1.1; q.w = 0; q.still = false; sum.out += v; n++;
      }
    },
    down: (q) => q.t >= q.sec,
    /** 取る。mine = 自分で拾いなおした */
    take(q, mine = false) { if (!q.on) return 0; q.on = false; n--; sum[mine ? 'back' : 'taken'] += q.v; return q.v; },
    /** いまの場所を o に入れる */
    at(q, o) { const k = Math.max(0, Math.min(1, q.t / q.sec)), e = 1 - (1 - k) * (1 - k), f = HEAVY[q.k] ? k : e; o.x = q.x0 + (q.x - q.x0) * f; o.z = q.z0 + (q.z - q.z0) * f; o.y = q.y0 + (q.y - q.y0) * (HEAVY[q.k] ? k * k : k ** 1.4) + 4 * q.hop * k * (1 - k); return o; },
    step(dt) { if (n) for (const q of pool) if (q.on && (q.t += dt) > q.sec + LIFE) { q.on = false; n--; sum.lost += q.v; } },
    clear() { for (const q of pool) if (q.on) { q.on = false; sum.lost += q.v; } n = 0; },
  }; return S;
}
