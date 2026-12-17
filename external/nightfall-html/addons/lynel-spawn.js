// ライネルの出現場所・報酬の決め方（純ロジック）
const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
// 最も多い高さ（= 地上の路地の高さ）。屋上や地下の出現点を除くために使う
export function modeY(homes) {
  const c = new Map(); for (const h of homes) { const k = Math.round(h.y); c.set(k, (c.get(k) || 0) + 1); }
  let best = 0, n = -1; for (const [k, v] of c) if (v > n) { n = v; best = k; }
  return best;
}
// 集落のおおよその半径（セルは 24 × 26m）
export function siteRadius(s) { return 0.5 * Math.hypot(((s.i1 ?? 0) - (s.i0 ?? 0) + 1) * 24, ((s.j1 ?? 0) - (s.j0 ?? 0) + 1) * 26); }
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// homes: [{x,y,z}]。集落から離れ、プレイヤーから far〜maxFar m の地上の出現点を、gap 以上あけて n 個選ぶ
export function pickSpots(homes, { sites = [], player, n = 3, gap = 70, far = 70, maxFar = 400, margin = 25, rnd = Math.random, ok = () => true }) {
  const y0 = modeY(homes);
  const cand = homes.filter((h) => Math.abs(h.y - y0) < 1 && (!player || (d2(h, player) >= far && d2(h, player) <= maxFar)) && ok(h)
    && sites.every((s) => d2(h, s) >= siteRadius(s) + margin));
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const out = [];
  for (const h of cand) { if (out.length >= n) break; if (out.every((o) => d2(o, h) >= gap)) out.push(h); }
  return out;
}
// 倒したときの報酬: ネジ + 武器（「強い」を必ず 1 つ。3%で「最強」に格上げ。もう 1 つは「ちょい強い」か「強い」）
export function planReward(cfg, tiers, rnd = Math.random) {
  const pick = (t) => { const l = tiers[t] || []; return l.length ? l[Math.floor(rnd() * l.length)] : null; };
  const w = [];
  const best = rnd() < cfg.reward.bestChance;
  w.push({ tier: best ? 7 : 6, type: pick(best ? 7 : 6) });
  for (let i = 0; i < cfg.reward.extra; i++) { const t = rnd() < 0.5 ? 5 : 6; w.push({ tier: t, type: pick(t) }); }
  return { screws: cfg.reward.screws, weapons: w.filter((x) => x.type) };
}
// 持ち物の上限（20）に収まる分だけ入れ、入らない分はネジに換える
export function fitWeapons(weapons, have, limit, perScrew) {
  const room = Math.max(0, limit - have), put = weapons.slice(0, room), lost = weapons.length - put.length;
  return { put, screws: lost * perScrew, lost };
}
export const avgSpacing = (spots) => (spots.length < 2 ? 0 : mean(spots.slice(1).map((s, i) => d2(s, spots[i]))));
