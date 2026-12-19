// 階級つきプレイヤーとの対戦（端末側の純ロジック）。当たりの判定・称号・報酬はサーバーが決める。ここは「誰を狙うか」と表示用の文だけ
// 届く距離は backend/shared/duel.js の REACH と同じ値（テストで一致を確かめる）
export const REACH = Object.freeze({ melee: 4.5, sweep: 5.5, saw: 4.5, gun: 60, bow: 50, throw: 20, rocket: 40, spray: 10 });
export const SLACK = 3, MAX_DY = 3, GAP_MS = 350;
export const CLOSE_KINDS = new Set(['melee', 'sweep', 'saw']);
export const TIER_ORDER = ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator'];
const BASE = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
export const titleName = (tier, stage = 1) => (BASE[tier] ? `${BASE[tier]}を${stage >= 3 ? '50回' : stage === 2 ? '10回' : ''}倒した者` : '');
export const TITLE_NAME = Object.freeze(Object.fromEntries(Object.keys(BASE).map((t) => [t, titleName(t, 1)])));
export const reachOf = (kind) => REACH[kind] || REACH.melee;

// 狙う相手: 殴れる印（duel=1）がついた人のうち、届く距離と向きに入る最も近い人。近接は前方の扇形、遠距離は細い正面
export function pickTarget(others, me, yaw, kind) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), reach = reachOf(kind) + SLACK, minDot = CLOSE_KINDS.has(kind) ? 0.43 : 0.9;
  let best = null, bd = Infinity;
  for (const o of Array.isArray(others) ? others : []) {
    if (!o || !o.duel || typeof o.id !== 'string' || !Number.isFinite(o.x) || !Number.isFinite(o.z)) continue;
    const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz);
    if (d > reach || Math.abs((o.y || 0) - (me.y || 0)) > MAX_DY) continue;
    if (d > 0.01 && (dx * fx + dz * fz) / d < minDot) continue;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
// 攻撃の始まり（偽→真に変わった瞬間）だけを数える
export const risingEdge = (prev, cur) => !prev && !!cur;
export const canFire = (now, last) => now - last >= GAP_MS;
// 保存した称号の読み込み（壊れた値でも落ちない）
export function loadTitles(raw) {
  let a = null; try { a = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { a = null; }
  return Array.isArray(a) ? TIER_ORDER.filter((t) => a.includes(t)) : [];
}
export const TITLE_STAGES = [1, 10, 50];   // backend/shared/duel.js と同じ（テストで一致を確かめる）
export const titleStage = (kills) => TITLE_STAGES.reduce((st, n, i) => (kills >= n ? i + 1 : st), 0);
export function loadKills(raw) {
  let o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { o = null; }
  const out = {}; if (o && typeof o === 'object') for (const t of TIER_ORDER) { const n = Number(o[t]); if (Number.isFinite(n) && n > 0) out[t] = Math.min(1e6, Math.floor(n)); }
  return out;
}
export const nextStage = (kills) => { const st = titleStage(kills); return st >= TITLE_STAGES.length ? null : TITLE_STAGES[st] - kills; };   // 次の段階まで あと何回
export const hitText = (r) => `「${r.target}」にヒット！ 残り ${Math.max(0, Math.round(r.hpPct))}%`;
export function killLines(r) {
  const out = []; if (r.prize) out.push(`報酬: 【${r.prize.tierName}】${r.prize.name}`); else if (r.title && r.title.stageUp) out.push(r.title.first ? '称号を獲得' : '称号が上がった');
  if (r.repeat) out.push('（同じ相手を続けて倒したので、称号・報酬はありません）'); return out;
}
