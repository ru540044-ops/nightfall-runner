// 記録・日替わり目標・実績の計算（画面にも保存にも依存しない純ロジック）。強さは売らない・上げない: 報酬は「夜明けポイント」（見た目の交換用）だけ。
const lcg = (seed) => { let q = seed % 2147483647 || 1; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h; };

// 統計の項目（累計）。すべて数値。足し算だけで更新する。
export const STAT_KEYS = ['kills', 'bigKills', 'nights', 'deepEnters', 'deepSeconds', 'rootsLit', 'screws', 'levelUps', 'weapons', 'distance', 'plays', 'seconds', 'hits'];
export const emptyStats = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
export const addStats = (stats, delta) => { for (const k of STAT_KEYS) if (Number.isFinite(delta[k]) && delta[k] > 0) stats[k] += delta[k]; return stats; };

// 日替わり目標の材料。goal は「その日の最初から数えて」の量
export const DAILY_POOL = [
  { id: 'kill25', stat: 'kills', goal: 25, name: '感染者を 25 体倒す', pts: 20 }, { id: 'kill60', stat: 'kills', goal: 60, name: '感染者を 60 体倒す', pts: 40 },
  { id: 'big3', stat: 'bigKills', goal: 3, name: '大型の敵を 3 体倒す', pts: 40 }, { id: 'night1', stat: 'nights', goal: 1, name: '夜を 1 回生き延びる', pts: 30 },
  { id: 'deep1', stat: 'deepEnters', goal: 1, name: '地下へ降りる', pts: 20 }, { id: 'deep300', stat: 'deepSeconds', goal: 300, name: '地下に合計 5 分いる', pts: 40 },
  { id: 'root2', stat: 'rootsLit', goal: 2, name: 'UV の根を 2 つ点ける', pts: 40 }, { id: 'scr300', stat: 'screws', goal: 300, name: 'ネジを 300 集める', pts: 20 },
  { id: 'lv2', stat: 'levelUps', goal: 2, name: 'レベルを 2 つ上げる', pts: 30 }, { id: 'wep2', stat: 'weapons', goal: 2, name: '武器を 2 つ手に入れる', pts: 20 },
  { id: 'dist2k', stat: 'distance', goal: 2000, name: '合計 2000m 走る', pts: 20 }, { id: 'time10', stat: 'seconds', goal: 600, name: '10 分遊ぶ', pts: 10 },
];
// その日の 3 つ（日付が同じなら同じ。種類（stat）が重ならない）
export function dailyGoals(key = dayKey()) {
  const rnd = lcg(hash(key)), pool = [...DAILY_POOL], out = [], used = new Set();
  while (out.length < 3 && pool.length) {
    const g = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; if (used.has(g.stat)) continue; used.add(g.stat); out.push(g);
  }
  return out;
}
// 日替わりの進み具合。base はその日の開始時点の統計
export const dailyProgress = (goals, base, now) => goals.map((g) => ({ ...g, have: Math.max(0, Math.min(g.goal, (now[g.stat] || 0) - (base[g.stat] || 0))) }));

// 実績 30 個: stat の累計が goal 以上で解放。ポイントは 1 回だけ
const A = (id, name, stat, goal, pts) => ({ id, name, stat, goal, pts, desc: `${name}（${stat === 'seconds' ? Math.round(goal / 60) + ' 分' : goal}）` });
export const ACHIEVEMENTS = [
  A('k10', '最初の十体', 'kills', 10, 10), A('k100', '百体斬り', 'kills', 100, 30), A('k500', '五百体斬り', 'kills', 500, 60), A('k2000', '感染者の天敵', 'kills', 2000, 120), A('k10000', '夜明けの掃除屋', 'kills', 10000, 250),
  A('b1', '大物殺し', 'bigKills', 1, 20), A('b10', '大型ハンター', 'bigKills', 10, 60), A('b50', '巨人の悪夢', 'bigKills', 50, 150),
  A('n1', '最初の夜', 'nights', 1, 20), A('n5', '夜の住人', 'nights', 5, 50), A('n20', '夜明けを知る者', 'nights', 20, 120),
  A('d1', '闇への一歩', 'deepEnters', 1, 20), A('d10', '常連の探索者', 'deepEnters', 10, 60), A('ds600', '闇の中の十分', 'deepSeconds', 600, 50), A('ds3600', '地下の主', 'deepSeconds', 3600, 150),
  A('r1', '最初の灯', 'rootsLit', 1, 20), A('r12', '根の守り人', 'rootsLit', 12, 80), A('r50', '光を広げる者', 'rootsLit', 50, 160),
  A('s1k', '小銭持ち', 'screws', 1000, 20), A('s10k', '金持ち', 'screws', 10000, 70), A('s100k', '大富豪', 'screws', 100000, 160),
  A('l5', '成長中', 'levelUps', 5, 20), A('l20', '一人前', 'levelUps', 20, 60), A('l50', '熟練の走者', 'levelUps', 50, 150),
  A('w5', '武器庫の入口', 'weapons', 5, 20), A('w30', 'コレクター', 'weapons', 30, 80),
  A('m5k', '五キロの旅', 'distance', 5000, 30), A('m50k', '街を知り尽くす', 'distance', 50000, 100),
  A('t1h', '一時間の没入', 'seconds', 3600, 50), A('t10h', '十時間の生還者', 'seconds', 36000, 200),
];
export const newlyUnlocked = (stats, owned) => ACHIEVEMENTS.filter((a) => !owned.includes(a.id) && (stats[a.stat] || 0) >= a.goal);

// 保存形式（壊れた値でも落ちない）
export function loadProgress(raw, key = dayKey()) {
  let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { o = null; }
  const stats = emptyStats(); if (o && o.stats) addStats(stats, o.stats);
  const owned = Array.isArray(o && o.owned) ? o.owned.filter((x) => ACHIEVEMENTS.some((a) => a.id === x)) : [];
  const day = o && o.day && o.day.key === key ? o.day : { key, base: { ...stats }, claimed: [] };
  return { stats, owned, points: Math.max(0, Math.floor((o && o.points) || 0)), day: { key: day.key, base: { ...emptyStats(), ...day.base }, claimed: Array.isArray(day.claimed) ? day.claimed : [] }, best: (o && o.best) || {}, cos: o && o.cos };
}
// 日替わり: 達成して未受け取りのものを返す（受け取りは呼び出し側が points に足して claimed に積む）
export const claimable = (progress) => dailyProgress(dailyGoals(progress.day.key), progress.day.base, progress.stats).filter((g) => g.have >= g.goal && !progress.day.claimed.includes(g.id));
// 自己ベスト（大きいほど良い）
export function updateBest(best, run) { const out = { ...best }; for (const [k, v] of Object.entries(run)) if (Number.isFinite(v) && v > (out[k] || 0)) out[k] = v; return out; }
