import { ZONES, BUILDINGS } from './layout.js';

// ストーリー用の配置データ（単位 m）。id はデータ(src/story)から参照する
export const SPAWNS = { start: [12, 18, -30], sky: [-14, 20, 8], core: [34, 20, -24] };
export const GENERATORS = { uv_a: [-28, 0, -2], uv_b: [-36, 20, 14], uv_c: [-18, 20, -26], uv_d: [28, 0, -2] };
export const SUPPLIES = { sup_1: [-33, 20, -34], sup_2: [18, 18, -24], sup_3: [30, 20, -36], sup_4: [-30, 20, 6], sup_5: [20, 16, 6], sup_6: [44, 20, 16] };
export const DEVICES = { relay_tower: [38, 20, -38] };
export const TALKS = { npc_mira: [-8, 20, 16], npc_gen: [14, 0, -2], npc_jin: [-34, 0, -14], npc_saka: [38, 20, -24] };
export const POINTS = { bridge_mid: [-14, 20, -9], sky_gate: [-14, 20, 8], child_spot: [44, 0, -14], kana_spot: [34, 20, 10], alley_w: [-44, 0, -6], roof_ne: [46, 20, -38], roof_sw: [-46, 20, 20], depot: [22, 0, -3],
  esc_a: [-34, 0, -9], defend_pt: [-18, 20, -26], core_boss: [34, 20, -24] };
// 護衛ルート（地上の通り。直線で結ぶ。途中に UV ゾーン(10,0,-9)がある）
export const ROUTES = { alley_escort: [[-34, 0, -9], [-12, 0, -9], [10, 0, -9], [22, 0, -3]] };
export const BOSS_SPAWN = [28, 20, -36];
export const LABELS = { uv: 'UV発電機を復旧する', supply: '補給箱を開ける', device: '中継器を操作する', talk: '話す', terminal: '端末を調べる' };
export const NPC_COLORS = { npc_mira: 0x6ec6ff, npc_gen: 0xff9a3c, npc_jin: 0x7aff9a, npc_saka: 0xf0f0f0 };

// 環境ログ端末: 屋上 24（各ビル 3）+ 路地 16 = 40。[logId, x, y, z]
const ROOF_LOGS = ['dia_first', 'dia_night', 'dia_garden', 'dia_child', 'dia_drawing', 'dia_ration', 'dia_roofkid', 'dia_wall',
  'rad_army', 'rad_iron', 'rad_sky', 'rad_tower', 'res_saka_1', 'res_saka_2', 'res_saka_3', 'res_saka_4'];
const STREET_LOGS = ['dia_last', 'rad_mayday', 'rad_curfew', 'rad_static', 'res_saka_5', 'res_saka_6', 'res_saka_7', 'res_saka_8'];
const STREET_X = [-50, -40, -14, 2, 16, 40, 50, -6];
// 追加分（ログ増量）。屋上は各ビル中心からのオフセット [dx, dz]（他の配置物から最も離れる位置）
const ROOF_LOGS2 = ['dia_market', 'dia_stairs', 'dia_doctor', 'dia_pet', 'rad_ghost', 'rad_convoy', 'res_saka_9', 'res_saka_10'];
const ROOF_OFF2 = [[8, 7], [-8, -8], [-8, -8], [8, -8], [-5, -6], [-8, 8], [-5, -6], [-7, -8]];
const STREET_LOGS2 = ['dia_sky2', 'dia_iron2', 'rad_sakaki_call', 'rad_final', 'res_saka_11', 'res_saka_12', 'res_saka_13', 'res_saka_14'];
const STREET_X2 = [-48, -24, -6, 8, 24, 30, 42, 50];
export const TERMINALS = [
  ...ROOF_LOGS.map((id, i) => { const b = BUILDINGS[i >> 1], o = i % 2 ? [5, -2] : [-4, 3]; return [id, b.x + o[0], b.h, b.z + o[1]]; }),
  ...STREET_LOGS.map((id, i) => [id, STREET_X[i], 0, -1.5]),
  ...ROOF_LOGS2.map((id, i) => [id, BUILDINGS[i].x + ROOF_OFF2[i][0], BUILDINGS[i].h, BUILDINGS[i].z + ROOF_OFF2[i][1]]),
  ...STREET_LOGS2.map((id, i) => [id, STREET_X2[i], 0, -17.6]),
];

// 操作可能物の一覧（interactables.js が描画・近接判定に使う）
export function allInteractables() {
  const out = [];
  const add = (map, kind) => { for (const id in map) out.push({ id, kind, x: map[id][0], y: map[id][1], z: map[id][2] }); };
  add(GENERATORS, 'uv'); add(SUPPLIES, 'supply'); add(DEVICES, 'device'); add(TALKS, 'talk');
  for (const [log, x, y, z] of TERMINALS) out.push({ id: 'term_' + log, kind: 'terminal', log, x, y, z });
  return out;
}
// id → [x,y,z]（waypoint・reachPoint 用）。'zone:N' / 'log:ID' / 各 id
export function locate(id) {
  if (!id) return null;
  if (id.startsWith('zone:')) { const z = ZONES[+id.slice(5)]; return z ? [z.x, z.y, z.z] : null; }
  if (id.startsWith('log:')) { const t = TERMINALS.find((q) => q[0] === id.slice(4)); return t ? [t[1], t[2], t[3]] : null; }
  return GENERATORS[id] || SUPPLIES[id] || DEVICES[id] || TALKS[id] || POINTS[id] || null;
}
// 屋上小物の配置を避ける位置（build-world 用）
export const reservedXZ = () => [...allInteractables().map((i) => [i.x, i.z]), ...Object.values(POINTS).map((p) => [p[0], p[2]]), ...Object.values(SPAWNS).map((p) => [p[0], p[2]])];
