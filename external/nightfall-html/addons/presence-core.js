// オンライン表示の計算（描画・通信に依存しない）。見えるだけの機能: 勝敗・報酬・ランキングには使わない
export const PHRASES = ['こんにちは！', '助けて！', 'ありがとう！', 'こっちに来て', '気をつけて', 'おつかれさま'];
export const TIER_LABEL = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
export const TIER_COLOR = { petit: 0x7be0ff, normal: 0x7dff9a, full: 0xffb347, head: 0xff4d6d, admin: 0xc07bff, super: 0x5fe8ff, grand: 0xff7bd5, over: 0xff8a3d, creator: 0xffe45e };
export const DEFAULT_COLOR = 0xcfd8e3;

const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
// 目標に向かってなめらかに近づく。大きく離れたら（ワープ・出入口）その場で合わせる
export function smooth(cur, target, dt, k = 8, snap = 40) {
  if (!cur) return { x: target.x, y: target.y, z: target.z, yaw: target.yaw };
  if (Math.hypot(target.x - cur.x, target.z - cur.z) > snap || Math.abs(target.y - cur.y) > snap) return { x: target.x, y: target.y, z: target.z, yaw: target.yaw };
  const f = 1 - Math.exp(-k * Math.max(0, dt));
  return { x: cur.x + (target.x - cur.x) * f, y: cur.y + (target.y - cur.y) * f, z: cur.z + (target.z - cur.z) * f, yaw: cur.yaw + wrap(target.yaw - cur.yaw) * f };
}
// 表示する人: 近い順に上限まで。いなくなった人は消す
export function visibleOthers(list, me, max = 20, range = 220) {
  return (Array.isArray(list) ? list : []).filter((o) => o && typeof o.id === 'string' && Number.isFinite(o.x) && Number.isFinite(o.z) && Math.hypot(o.x - me.x, o.z - me.z) <= range)
    .sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, max);
}
export const labelText = (o) => (o.tier && TIER_LABEL[o.tier] ? `【${TIER_LABEL[o.tier]}】${o.name}${o.duel ? ' ⚔' : ''}` : o.name);   // ⚔ は殴れる印
// 他の人の体: ID から姿と服の色を決める（同じ人は、いつも・誰の画面でも同じ姿）。階級を持つ人は、飾りが映える暗い服
export const BODY_KINDS = ['manA', 'ladyA', 'jacket', 'ladyB', 'worker', 'suit'], RANK_KINDS = ['suit', 'ladyB', 'jacket', 'ladyA'], BODY_TALL = 1.76;
const WEAR = [0x5a4636, 0x3f5068, 0x57604a, 0x6a3f38, 0x4d4a55, 0x7a6a48, 0x35505a, 0x6b6660], PANTS = [0x2f343d, 0x3a332c, 0x3b3d33, 0x26282d];
export function bodyOf(o, heights) {
  let h = 7; for (const c of String(o.id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const rank = !!o.tier && !!TIER_COLOR[o.tier] && o.tier !== 'petit', list = rank ? RANK_KINDS : BODY_KINDS, kind = list[h % list.length];
  return { kind, seed: h % 9973, scale: BODY_TALL / heights[kind].h, wear: { top: rank ? 0x23242b : WEAR[(h >>> 5) % WEAR.length], bot: rank ? 0x17181c : PANTS[(h >>> 9) % PANTS.length] } };
}
/** 歩いて見えるか: 前の場所からの速さ（毎秒 m）と、足の動き。乗り物の人は歩かない */
export function stride(E, dx, dz, dt, ride) { const v = Math.hypot(dx, dz) / Math.max(1e-3, dt); E.moving = !ride && v > (E.moving ? 0.25 : 0.6) && v < 30; if (E.moving) E.phase = (E.phase + Math.min(v, 6) * dt * 3.2) % 6283; return E; }
export const colorOf = (o) => TIER_COLOR[o.tier] || DEFAULT_COLOR;
// 送る間隔: 通常 2 秒。失敗が続いたら 10 秒まで延ばす。タブが隠れている間は送らない
export function nextDelay(fails, hidden, base = 2000) { if (hidden) return 10000; return Math.min(10000, base * (1 + Math.max(0, fails) * 2)); }
