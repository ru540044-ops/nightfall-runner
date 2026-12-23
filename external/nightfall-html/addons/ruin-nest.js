// 跡地のゾンビの巣: 遠くにいる敵を呼び寄せて置く（敵の総数は増えない）。敵を置ける場所は、建物とがれきを避けて選ぶ。
const GROUND = -18;
/** 南の門から歩いて行ける所を調べる関数 (x, z, 余白) → 行けるか。0.5 m のマスで広げる */
export function reach(boxes, hw, hd) {
  const W = Math.round(hw * 4), H = Math.round(hd * 4), full = new Uint8Array(W * H), seen = new Uint8Array(W * H), at = (x, z) => Math.round((z + hd) * 2) * W + Math.round((x + hw) * 2), lo = (v) => Math.max(0, Math.ceil(v * 2)), hi = (v, m) => Math.min(m - 1, Math.floor(v * 2));
  for (const q of boxes) if (q[7] && q[1] < 1.7 && q[1] + q[4] > 0.6) for (let j = lo(q[2] - q[5] / 2 - 0.34 + hd); j <= hi(q[2] + q[5] / 2 + 0.34 + hd, H); j++) for (let i = lo(q[0] - q[3] / 2 - 0.34 + hw); i <= hi(q[0] + q[3] / 2 + 0.34 + hw, W); i++) full[j * W + i] = 1;
  const l = [at(0, hd - 3)]; seen[l[0]] = 1; for (let h = 0; h < l.length; h++) { const c = l[h], i = c % W; for (const [d, ok] of [[1, i < W - 1], [-1, i > 0], [W, c < W * (H - 1)], [-W, c >= W]]) if (ok && !seen[c + d] && !full[c + d]) { seen[c + d] = 1; l.push(c + d); } }
  return (x, z, m = 0.5) => { for (let a = -m; a <= m; a += 0.5) for (let e = -m; e <= m; e += 0.5) if (seen[at(x + a, z + e)]) return true; return false; };
}
/** 敵を置ける所 [x, z]（跡地の中心から）。壁や大きな物から 0.9 m、外の壁から 5 m あける。閉じた金庫室などは除く */
export function openSpots(boxes, hw, hd, step = 3.4) {
  const solid = boxes.filter((q) => q[7] && q[1] < 1.6 && q[1] + q[4] > 0.5), ok = reach(boxes, hw, hd), out = [];
  for (let x = -hw + 5; x <= hw - 5; x += step) for (let z = -hd + 5; z <= hd - 5; z += step) if (ok(x, z) && !solid.some((q) => Math.abs(x - q[0]) < q[3] / 2 + 0.9 && Math.abs(z - q[2]) < q[5] / 2 + 0.9)) out.push([x, z]);
  return out;
}
/** 門の外で、群れが集まる所 */
export const gateSpots = (hw, hd) => { const out = []; for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { out.push([k * 1.6, s * (hd + 13 + Math.abs(k))]); out.push([s * (hw + 12 + Math.abs(k)), k * 1.6]); } return out; };

const BIG = ['giant', 'king'], SKIP = ['hunter'];
export const isBigOne = (a) => !!a.ruinBig || BIG.includes(a.type);
export function createNest({ X, random = Math.random }) {
  const idle = (a, p) => !a.hunt && !a.boss && !a.night && !a.mutant && !a.ruin && a.type !== 'repo' && (a.dead ? a.gone || a.p.distanceTo(p) > 26 : a.p.distanceTo(p) > 45);
  const wipe = (a) => { a.ruin = null; a.ruinBig = false; };
  return {
    of: (id) => (X.agents() || []).filter((a) => a.ruin === id && !a.dead), wipe,
    /** (x, z) に 1 体。big = 大きい敵（いなければ、いちばん体力のある敵）。呼べなければ null */
    call(id, x, z, p, { big = null, hunt = false } = {}) {
      const pool = (X.agents() || []).filter((a) => idle(a, p)); let l = big ? pool.filter((a) => a.type === big) : pool.filter((a) => a.roam != null && !BIG.includes(a.type) && !SKIP.includes(a.type));
      if (big && !l.length) l = pool.filter((a) => BIG.includes(a.type)); if (big && !l.length) l = [...pool].sort((a, b) => (b.full || 0) - (a.full || 0)).slice(0, 1); if (!l.length) return null;
      const a = l[Math.min(l.length - 1, Math.floor(random() * l.length))]; a.dead = a.gone = false; a.lost = null; a.hp = a.full ?? a.hp; a.hunt = hunt; a.stun = a.rage = a.leap = a.lift = a.rest = 0; if (a.kick && a.kick.setScalar) a.kick.setScalar(0);
      a.home.set(x, GROUND, z); a.p.copy(a.home); a.x = x; a.min = z - 6; a.max = z + 6; a.ruin = id; a.ruinBig = !!big; a.ruinT = 0; return a;
    },
    /** 残った敵を、町の外へ帰す */
    leave(id, x, z) { let k = 0; for (const a of X.agents() || []) if (a.ruin === id) { wipe(a); a.hunt = false; a.home.set(x, GROUND, z + (k++ % 5) * 2); a.p.copy(a.home); a.x = x; a.min = z - 8; a.max = z + 12; } return k; },
  };
}
