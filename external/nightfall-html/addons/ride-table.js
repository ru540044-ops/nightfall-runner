// 新しい乗り物 3 台の数字と規則（純ロジック）。元のゲームの表（Bi）と同じ並びで、3 段階とも同じ値にする（段階は無く、鍵はいつも「種類.std」）。
// 速さは m/s（× 3.6 = 時速）。値段は yen。元の 18 台の数字は変えない。
const same = (v) => [v, v, v];
const row = (label, kind, name, o) => ({ label, kind, names: same(name), price: same(0), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, same(v)])) });
export const TABLE = {
  super: row('スーパーカー', 'ground', '赤いスーパーカー', { speed: 88.9, accel: 26, turn: 1.9, width: 2, len: 4.6, high: 1.25, hurt: 0.25, ram: 1.7, cam: 6 }),
  fort: row('移動要塞', 'ground', '移動要塞トラック', { speed: 50, accel: 8, turn: 1.25, width: 4, len: 9, high: 3.9, hurt: 0, ram: 6, cam: 13 }),
  jet: row('ジェット', 'plane', 'プライベートジェット', { speed: 111.1, accel: 22, turn: 1.2, climb: 20, lift: 30, width: 2.2, len: 14, high: 4.2, hurt: 0, ram: 3.2, cam: 17 }),
};
// 値段（yen）と、中でできること
export const INFO = {
  super: { yen: 800000, bed: 'seat', text: '停めてシートを倒して寝られる' },
  fort: { yen: 1500000, bed: 'room', slides: true, text: '停めて広げると幅 18 m。中に部屋があり、車中泊できる' },
  jet: { yen: 3000000, bed: 'room', text: '空を飛ぶ。停めて客室のベッドで寝られる' },
};
export const isNew = (type) => Object.hasOwn(TABLE, type);
export const keyOf = (type) => `${type}.std`;
export const kmh = (type) => Math.round(TABLE[type].speed[1] * 3.6);
export const GARAGE_MAX = 9.2;   // 車庫の 1 台分（長さ m）。ジェットは入らない
export const fitsGarage = (type) => !isNew(type) || TABLE[type].len[0] <= GARAGE_MAX;

/** 車の向き yaw の時の、前（-z）と右のむき */
export const axes = (yaw) => ({ fx: -Math.sin(yaw), fz: -Math.cos(yaw), rx: Math.cos(yaw), rz: -Math.sin(yaw) });
/** 車の座標（右 u・前 v）で見た、点 (x, z) の位置 */
export function local(v, x, z) { const a = axes(v.yaw), dx = x - v.p.x, dz = z - v.p.z; return { u: dx * a.rx + dz * a.rz, v: dx * a.fx + dz * a.fz }; }
/** 車のはしから (x, z) までの距離。中なら 0 */
export function gap(v, x, z) { const q = local(v, x, z), t = TABLE[v.type]; return Math.hypot(Math.max(0, Math.abs(q.u) - t.width[0] / 2), Math.max(0, Math.abs(q.v) - t.len[0] / 2)); }
/** 左右に何段まで広げられるか → [左, 右]（0〜3）。1 段 2.34 m。solids = 固い箱の一覧。部屋の奥行きと高さ 0.5〜3.6 m に何も無い所まで */
export const STEP = 2.34;
export function fit(v, solids, back = 3.9, front = 1.6) {
  const near = solids.filter((s) => !s.soft && s.X > v.p.x - 11 && s.x < v.p.x + 11 && s.Z > v.p.z - 11 && s.z < v.p.z + 11 && s.Y > v.p.y + 0.5 && s.y < v.p.y + 3.6), a = axes(v.yaw);
  const free = (u) => { for (let w = -back; w <= front; w += 0.4) { const x = v.p.x + a.rx * u + a.fx * w, z = v.p.z + a.rz * u + a.fz * w; if (near.some((s) => x > s.x && x < s.X && z > s.z && z < s.Z)) return false; } return true; };
  return [-1, 1].map((side) => { for (let i = 0; i < 3; i++) for (let u = i * STEP; u <= (i + 1) * STEP; u += 0.39) if (!free(side * (2 + u))) return i; return 3; });
}
export const widthOf = (f) => Math.round((4 + (f[0] + f[1]) * STEP) * 10) / 10;
/** 今できる事。s = { type, stopped, deep, atHome, open } → ボタンの一覧 */
export function actions({ type, stopped, deep, atHome, open }) {
  if (!isNew(type) || !stopped || deep) return []; const I = INFO[type], out = [];
  if (I.bed === 'room') out.push(['in', type === 'jet' ? '🛋 客室に入る' : '🚪 中に入る']); else out.push(['seat', '😴 シートで寝る']);
  if (I.slides && !atHome) out.push(['open', open ? '↔ たたむ' : '↔ 広げる']); return out;
}
