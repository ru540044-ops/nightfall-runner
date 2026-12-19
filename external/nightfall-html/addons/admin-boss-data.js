// 管理者ボス 4 体の数値と、出現・報酬の決め方（純ロジック。ゲームには触らない）
// 強さの目安: プチ < ライネル（体力 500・攻撃 90）、ヘッドadmin は体力がライネルの 3 倍。レベル・ライブ設定の倍率は level-scale.js が敵の表にかける
export const SPAWN = Object.freeze({
  nightBelow: 0.35,      // 昼の明るさ（1=昼 0=夜）がこれ未満で「夜」
  dayAbove: 0.6,        // この明るさを超えたら朝。出ている管理者は自分で元に戻す
  firstSec: 25,          // 夜になってから最初に出るまで
  gapSec: 70,            // 前の管理者が消えてから次が出るまで
  minR: 30, maxR: 46,    // 出現位置はプレイヤーからこの距離
  farDespawn: 200,       // これ以上離れたら引っ込める
  retrySec: 4,           // 出現位置が見つからないときの再試行
});
export const WEAPON_KEY = 'adminblade';
export const TIERS = Object.freeze([
  { id: 'petit', name: 'プチ管理者', title: 'プチ管理者を倒した者', hp: 300, dmg: 60, exp: 300, size: 1.25, speed: 1.05, push: 0.2, reach: 0.4, girth: 0.8,
    skin: 0x3fa7c8, cloth: 0x10202a, eye: [2, 8, 12], color: 0x5fe8ff, stunCap: 0.6, respawnSec: 420, weight: 4,
    reward: { screws: 150, tier: 5, upTier: 6, upChance: 0.2, extra: null } },
  { id: 'normal', name: '普通管理者', title: '普通管理者を倒した者', hp: 600, dmg: 90, exp: 600, size: 1.4, speed: 1.12, push: 0.12, reach: 0.6, girth: 0.9,
    skin: 0xd9a441, cloth: 0x2a2008, eye: [12, 8, 1.5], color: 0xffc94a, stunCap: 0.45, respawnSec: 540, weight: 3,
    reward: { screws: 320, tier: 6, upTier: 7, upChance: 0.05, extra: { tier: 5, upTier: 6, upChance: 0.3 } } },
  { id: 'full', name: '完全管理者', title: '完全管理者を倒した者', hp: 1000, dmg: 130, exp: 1200, size: 1.6, speed: 1.18, push: 0.06, reach: 0.8, girth: 0.95,
    skin: 0xc24a9a, cloth: 0x240a1c, eye: [14, 2, 10], color: 0xff5fd0, stunCap: 0.35, respawnSec: 720, weight: 2,
    reward: { screws: 700, tier: 6, upTier: 7, upChance: 0.12, extra: { tier: 6, upTier: 7, upChance: 0.3 } } },
  { id: 'head', name: 'ヘッドadmin', title: 'ヘッドadminを倒した者', hp: 1500, dmg: 180, exp: 3000, size: 1.9, speed: 1.25, push: 0.03, reach: 1.0, girth: 1.0,
    skin: 0xf2f2ff, cloth: 0x080818, eye: [16, 14, 14], color: 0xffffff, stunCap: 0.25, respawnSec: 900, weight: 1,
    reward: { screws: 1800, tier: 7, upTier: 7, upChance: 0, extra: { tier: 7, upTier: 7, upChance: 0 }, unique: WEAPON_KEY, uniqueRepeat: 0.2 } },
]);
export const typeOf = (t) => 'adm_' + t.id;
export const tierOfType = (type) => TIERS.find((t) => typeOf(t) === type) || null;
export const indexOfId = (id) => TIERS.findIndex((t) => t.id === id);

// 敵の表 Ne に 4 体を登録する（難易度補正のあと・レベル倍率の最初の同期より前に呼ぶ）
export function defineTiers(Ne) {
  for (const t of TIERS) {
    Ne[typeOf(t)] = { name: t.name, hp: t.hp, speed: t.speed, size: t.size, dmg: t.dmg, exp: t.exp, push: t.push, reach: t.reach, girth: t.girth,
      loot: 'ripper', skin: t.skin, cloth: t.cloth, eye: t.eye.slice(), night: 1.15, __nrHard: true, __nrAdmin: true };
  }
  return Ne;
}

// 前の階級を倒すと次が出る（プチは最初から）
export const isUnlocked = (i, killed) => i === 0 || ((killed && killed[TIERS[i - 1].id]) | 0) > 0;
// 次に出す階級（なければ -1）。まだ倒していない階級のうち最も低いものを優先し、全部倒したあとは重みつきの抽選
export function pickTier(killed, coolAt, now, rnd = Math.random) {
  const open = TIERS.map((t, i) => i).filter((i) => isUnlocked(i, killed) && (coolAt[TIERS[i].id] || 0) <= now);
  if (!open.length) return -1;
  const fresh = open.find((i) => !(((killed && killed[TIERS[i].id]) | 0) > 0));
  if (fresh !== undefined) return fresh;
  const total = open.reduce((s, i) => s + TIERS[i].weight, 0); let r = rnd() * total;
  for (const i of open) { r -= TIERS[i].weight; if (r < 0) return i; }
  return open[open.length - 1];
}

// 出現位置: プレイヤーと同じ高さの足場の上で、壁に埋まらず、安全地帯でもない点
export function pickSpawnPoint({ solids, player, minR = SPAWN.minR, maxR = SPAWN.maxR, solid, safeAt = () => false, rnd = Math.random, tries = 400 }) {
  for (let n = 0; n < tries; n++) {
    const a = rnd() * Math.PI * 2, r = minR + rnd() * (maxR - minR), x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r;
    const floor = solids.some((s) => !s.soft && x > s.x && x < s.X && z > s.z && z < s.Z && Math.abs(s.Y - player.y) < 0.6);
    if (floor && !solid(x, player.y, z) && !safeAt(x, player.y, z)) return { x, y: player.y, z };
  }
  return null;
}
// 変身させる敵: 歩き回っていて、まだ何にもなっていない敵のうち、プレイヤーから遠いもの（元ゲームの夜の敵の選び方と同じ）
export function pickAgent(agents, player) {
  const ok = (a) => a.roam != null && !a.boss && !a.night && !a.hunt && !a.mutant && !a.dead && !String(a.type).startsWith('adm_');
  let best = null, bd = -1;
  for (const a of agents || []) { if (!ok(a)) continue; const d = Math.hypot(a.p.x - player.x, a.p.z - player.z); if (d > bd) { bd = d; best = a; } }
  return best;
}

// 倒したときの報酬。pools = { 階級: [武器キー] }。first = 初めて倒した（ヘッドは固有武器を必ず渡す）
export function planBossReward(tier, pools, { first = false, rnd = Math.random } = {}) {
  const R = tier.reward, pick = (t) => { const l = pools[t] || []; return l.length ? l[Math.floor(rnd() * l.length)] : null; };
  const w = [], one = (base, up, chance) => { const t = rnd() < chance ? up : base; const type = pick(t); if (type) w.push({ tier: t, type }); };
  one(R.tier, R.upTier, R.upChance);
  if (R.extra) one(R.extra.tier, R.extra.upTier, R.extra.upChance);
  if (R.unique && (first || rnd() < R.uniqueRepeat)) w.push({ tier: 8, type: R.unique });
  return { screws: R.screws, weapons: w };
}

// 保存データ（壊れた値でも落ちない）
export function normalizeSave(raw) {
  let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { o = null; }
  const killed = {}; for (const t of TIERS) killed[t.id] = Math.max(0, Math.floor((o && o.killed && Number(o.killed[t.id])) || 0));
  const titles = Array.isArray(o && o.titles) ? o.titles.filter((id) => TIERS.some((t) => t.id === id)) : [];
  for (const t of TIERS) if (killed[t.id] > 0 && !titles.includes(t.id)) titles.push(t.id);
  return { killed, titles };
}
export const hpPercent = (hp, full) => (full > 0 ? Math.max(0, Math.min(100, Math.round((hp / full) * 100))) : 0);
