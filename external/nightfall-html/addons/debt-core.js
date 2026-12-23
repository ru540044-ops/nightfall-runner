// 借金取りの決まり（純ロジック）: 数値・台詞・来る流れ。人数と借金の計算は bank-core.js。
export const REPO = 'repo';   // 敵の表に足す種類の名前
export const TUNE = { first: 25, again: 120, minR: 20, maxR: 34, talk: 4.6, far: 110, lose: 25, bye: 7, dmg: 9 };
export const LINES = {
  first: ['よう。返す日は、とっくに過ぎてるぜ。', '銀行に頼まれて来た。金の話をしようか。', '逃げなかったのは、ほめてやる。で、金は？'], again: ['また会ったな。今日こそ返してもらうぞ。', 'この前は世話になったな。人数を増やしてきた。'],
  paid: 'きっちり受け取った。……まいど。', part: '足りねえが、今日はこれで帰ってやる。残りは明日だ。', none: '一円も無いのか。話にならねえな。', wait: '一日だけだ。次は待たねえぞ。', noWait: 'もう待った。二度は無い。', no: 'そうかい。じゃあ、力ずくだ。',
};
/** 敵の表に借金取りを足す（走るゾンビを元に、体力を増やし、攻撃を弱くする）。レベルの倍率は、ほかの敵と同じにかかる */
export function defineRepo(Ne) { const r = Ne.runner || Ne.walker; Ne[REPO] = { ...r, name: '借金取り', hp: Math.round((r.hp || 2) * 1.6 * 10) / 10, speed: 1.16, size: 1, dmg: TUNE.dmg, exp: 20, push: 0.8, __nrHard: true }; return Ne[REPO]; }
export const lineOf = (men, rand = Math.random) => { const a = men > 3 ? LINES.again : LINES.first; return a[Math.min(a.length - 1, Math.floor(rand() * a.length))]; };

/** 借りてよい敵の枠（いちばん遠い、何もしていない敵）。跡地の敵・ボス・追跡中の敵は使わない */
export function farAgent(agents, p) { let best = null, bd = -1; for (const a of agents || []) { if (a.roam == null || a.boss || a.night || a.hunt || a.mutant || a.dead || a.ruin || a.type === REPO || String(a.type).startsWith('adm_') || a.type === 'lynel') continue; const d = Math.hypot(a.p.x - p.x, a.p.z - p.z); if (d > bd) { bd = d; best = a; } } return best; }
/** 現れる所。地面なら地面、屋上なら同じ高さの屋上。無ければ null */
export function spotNear(p, { solids, solid, safe, ground = -18, minR = TUNE.minR, maxR = TUNE.maxR, rand = Math.random, tries = 300 }) {
  const roof = p.y > ground + 3; for (let k = 0; k < tries; k++) { const a = rand() * Math.PI * 2, r = minR + rand() * (maxR - minR), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = roof ? p.y : ground; if ((!roof || solids.some((s) => !s.soft && x > s.x && x < s.X && z > s.z && z < s.Z && Math.abs(s.Y - p.y) < 0.6)) && !solid(x, y, z) && !safe(x, y, z)) return { x, y, z }; } return null;
}

/** 来るまでの待ち時間。can = 来てよい所にいるか。step が true を返したら来る */
export function createTimer({ first = TUNE.first, again = TUNE.again } = {}) {
  let left = first; return { get left() { return left; }, reset(v = first) { left = v; }, retry() { left = again; }, step(dt, crew, can) { if (!crew) { left = Math.max(left, first); return false; } if (!can) return false; left -= dt; return left <= 0; } };
}
