// スマホの規則（純ロジック）。「家に帰る」の可否・乗り物の名前・時刻の表示。DOM・ゲームに触らない。
export const COOLDOWN_MS = 2 * 60 * 1000;   // 「家に帰る」の待ち時間
export const PHONE_KEY = { last: 'nr-phone-last', home: 'nr-home' };
const GRADE = { poor: 0, std: 1, rich: 2 };

// 帰れるか。追われている間・地下・運転中・待ち時間・もう家にいる、は不可。夜は帰れる
export function homeCheck({ deep, driving, chased, atHome, last = 0, now = 0, free = false }) {
  if (free) return { ok: true };
  if (deep) return { ok: false, msg: '地下からは帰れません' };
  if (driving) return { ok: false, msg: '運転中は帰れません。降りてから' };
  if (chased) return { ok: false, msg: '追われている間は帰れません' };
  if (atHome) return { ok: false, msg: 'もう家にいます' };
  const wait = COOLDOWN_MS - (now - last);
  if (last > 0 && wait > 0) return { ok: false, msg: `あと ${Math.ceil(wait / 1000)} 秒で帰れます` };
  return { ok: true };
}
// 'car.std' → { type:'car', grade:'std', label:'乗用車' }。知らない物は null（呼べない）
export function rideLabel(key, types) {
  const [type, grade] = String(key).split('.'), t = types && Object.hasOwn(types, type) ? types[type] : null;
  if (!t || !Object.hasOwn(GRADE, grade)) return null;
  return { type, grade, label: (t.names && t.names[GRADE[grade]]) || t.label || type };
}
export const rideList = (keys, types) => [...(keys || [])].map((k) => rideLabel(k, types)).filter(Boolean);
export const isNight = (text) => String(text || '').trim().toUpperCase() === 'NIGHT';
// 家の方角と距離（北は -z）
export function toward(from, to) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz);
  const names = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
  return { dist: Math.round(d), dir: names[Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8] };
}
export const TABS = [['home', '帰る'], ['money', 'お金'], ['bank', '銀行'], ['pc', 'PC'], ['stock', '株'], ['ride', '乗り物'], ['life', 'おうち'], ['order', '注文'], ['map', '地図・時刻'], ['online', 'オンライン'], ['shop', 'ショップ']];
