// 管理者の階級（肩書き）とオンライン表示の規則（純ロジック）。表示は見えるだけ。対戦の判定と報酬は duel.js（サーバーだけが決める）
import { clean, ok, bad, asInt } from './text.js';

export const TIERS = ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator'];   // 弱い順。倒した相手の階級が称号になる
export const TIER_NAMES = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
// 定型文（自由入力は付けない）
export const PHRASES = ['こんにちは！', '助けて！', 'ありがとう！', 'こっちに来て', '気をつけて', 'おつかれさま'];
// coordMax: 今の街は ±2 km、日本の街は東の 2.3〜5.7 km にある（external/nightfall-html/addons/world-list.js）
export const PRESENCE = { maxOthers: 20, freshMs: 8000, range: 300, pollMs: 2000, sayMs: 6000, coordMax: 9000, yMax: 400 };

export function validateTier(b) {
  if (b == null || typeof b !== 'object') return bad('bad_body');
  if (b.tier === null || b.tier === '' || b.tier === 'none') return ok({ tier: null });
  return TIERS.includes(b.tier) ? ok({ tier: b.tier }) : bad('bad_tier');
}
const num = (v, lim) => (Number.isFinite(Number(v)) && typeof v !== 'boolean' && v !== null && Math.abs(Number(v)) <= lim ? Number(v) : null);
export function validatePresence(b) {
  if (b == null || typeof b !== 'object') return bad('bad_body');
  const x = num(b.x, PRESENCE.coordMax), y = num(b.y, PRESENCE.yMax), z = num(b.z, PRESENCE.coordMax), yaw = num(b.yaw, 100);
  if (x === null || y === null || z === null || yaw === null) return bad('bad_position');
  const say = b.say === undefined || b.say === null ? null : asInt(b.say, 0, PHRASES.length - 1);
  if (b.say !== undefined && b.say !== null && say === null) return bad('bad_say');
  return ok({ x, y, z, yaw, ride: b.ride ? 1 : 0, deep: b.deep ? 1 : 0, say });
}
// 近くの人だけ・新しいものだけ・自分は除く・同じ場所（地上か地下か）だけ・近い順・上限つき
export function pickNearby(rows, me, now, opt = PRESENCE) {
  const out = [];
  for (const r of rows) {
    if (r.player_id === me.id || now - r.updated_at > opt.freshMs || !!r.deep !== !!me.deep) continue;
    const d = Math.hypot(r.x - me.x, r.z - me.z); if (d > opt.range) continue;
    out.push({ r, d });
  }
  out.sort((a, b) => a.d - b.d);
  return out.slice(0, opt.maxOthers).map(({ r }) => ({
    id: r.player_id.slice(0, 8), name: clean(r.name, 24) || '名無し', tier: TIERS.includes(r.tier) ? r.tier : null,
    x: r.x, y: r.y, z: r.z, yaw: r.yaw, ride: r.ride ? 1 : 0,
    say: r.say !== null && r.say !== undefined && now - (r.say_at || 0) <= opt.sayMs && PHRASES[r.say] ? PHRASES[r.say] : null,
    duel: r.duel && TIERS.includes(r.tier) && !(r.down_until > now) ? 1 : 0,   // 殴れる相手か（階級あり・対戦オン・倒れていない）
  }));
}
