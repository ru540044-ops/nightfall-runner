// 旅館の間取り（純データを作る純ロジック）。手前（z = d）が通り。左 = 自分の部屋、まん中 = 食事の間、右 = 湯上がりどころ。決まりは home/plans.js・corner/plans.js と同じ
const S = 0, E = Math.PI / 2, N = Math.PI, W = -Math.PI / 2;
const T = (o) => ({ a: 0x3f5a4a, b: 0x8a3a30, wood: 0xa87a4a, wall: 0xe0d2ac, cab: 0x5a3a24, top: 0x3a3a3c, tile: 0x8a8378, rug: 0x7a2a24, curtain: 0xe6e0d2, dark: 0x4a2f1e, ceil: 0xc8a878, floor: 0x9a6a40, bath: 0x8a8378, wl: 'shikkui', cl: 'ita', metal: 0x3a2618, ...o });
/** 3 種類の宿。stay = 1 泊 2 食（1 人）、day = 日帰り入浴、mood = 食事の良さ。gw 部屋の幅・gd 奥行き・dw 食事の間・nw 湯上がりどころ */
export const INNS = [
  { name: '松風荘', stay: 18_000, day: 900, good: 1, gw: 7.6, gd: 6.4, dw: 6.4, nw: 5, tone: T({}), say: '木のぬくもりの、昔ながらの宿です。', yu: 0x24406a },
  { name: '月あかり', stay: 48_000, day: 1_800, good: 1.4, gw: 9.6, gd: 7.4, dw: 7.4, nw: 5.6, tone: T({ a: 0x4a4a6a, b: 0x8a6a2a, wall: 0xd6c49a, wood: 0x7a5232, dark: 0x2e1d14, ceil: 0x9a7448, floor: 0x6a4428, metal: 0x20140e }), say: '離れのような広いお部屋と、月の見える露天風呂が自慢です。', yu: 0x3a2450 },
  { name: '湯宿 こもれび', stay: 9_800, day: 600, good: 0.8, gw: 6.4, gd: 5.8, dw: 5.4, nw: 4.6, tone: T({ a: 0x7a5a34, b: 0x4a6a4a, wall: 0xeae2c8, wood: 0xc09a64, dark: 0x6a4a30, ceil: 0xd8bc8c, floor: 0xb48a58, metal: 0x5a3e28 }), say: '小さいけれど、湯が自慢の宿です。', yu: 0x2f5a3a },
];
const HALL = 1.8, LOB = 6.2;
/** k = 宿の番号。mode = 部屋の様子: '' 泊まっていない（ふすまが閉まる）/ 'day' 座卓 / 'night' ふとん。two = 友だちも一緒 */
export function innPlan(k, mode = '', two = false) {
  const I = INNS[k], { gw, gd, dw, nw } = I, w = gw + dw + nw, h = 2.8, c1 = gd + HALL, d = c1 + LOB, lw = Math.min(12, gw + dw - 1), dx = lw * 0.5, ez = 1.5, tx = gw * 0.46, tz = ez + (gd - ez) * 0.5, gd2 = gw + 1.5, nx = gw + dw + nw / 2, night = mode === 'night', open = !!mode;
  const items = [
    // 玄関と帳場
    ['agari', dx, d - 2.1, S, { w: 3.6 }], ['getabako', dx - 3, d - 0.75, S, { w: 1.9 }], ['choba', lw - 1.95, c1 + 2.6, W, { w: 3 }], ['miyage', 0.5, c1 + 1.75, E, { w: 2.4 }], ['irori', 2.5, c1 + 3.9, S], ['zabuton', 2.5, c1 + 2.9, S, { c: I.tone.b }], ['zabuton', 2.5, c1 + 4.9, S, { c: I.tone.b }], ['zabuton', 1.5, c1 + 3.9, S, { c: I.tone.b }], ['zabuton', 3.5, c1 + 3.9, S, { c: I.tone.b }], ['andon', dx + 2.7, d - 0.6, S, { h: 0.75, w: 0.3 }], ['plant', lw - 0.5, d - 0.6, S, { h: 1.5 }], ['picture', 0.12, d - 1.6, E, { w: 0.9, h: 0.65, k: 0 }, 1.45],
    ['washi', dx, c1 + 2.2, S, { top: h, y: 2, r: 0.28 }], ['washi', 2.5, c1 + 3.9, S, { top: h, y: 2.02, r: 0.24 }], ['washi', lw - 2.7, c1 + 2.6, S, { top: h, y: 2.05, r: 0.2 }],
    ['beam', lw / 2, c1 + 2.1, S, { w: lw, y: 2.58, t: 0.2 }], ['beam', lw / 2, c1 + 4.6, S, { w: lw, y: 2.58, t: 0.2 }], ['post', dx - 2, c1 + 0.12, S, { h, t: 0.2 }], ['post', dx + 2, c1 + 0.12, S, { h, t: 0.2 }],
    // 廊下
    ['andon', gw - 0.35, gd + 0.3, S], ['andon', gw + dw - 0.4, gd + 0.3, S], ['picture', w - 2.2, c1 - 0.12, N, { w: 1, h: 0.7, k: 1 }, 1.4], ['picture', lw + 0.9, c1 - 0.12, N, { w: 0.8, h: 0.6, k: 2 }, 1.4], ['plant', w - 0.5, c1 - 0.55, S, { h: 1.2 }],
    // 自分の部屋
    ['tokonoma', 0.45, gd - 1.75, E, { w: 2.6, h: 2.5, k }], ['fusuma', gw - 0.12, tz - 0.1, W, { w: 2, k }], ['shoji', 1.05, ez, S, { w: 1.9 }], ['shoji', gw - 1.05, ez, S, { w: 1.9 }], ['tou', tx - 0.85, 0.82, E], ['tou', tx + 0.85, 0.82, W], ['low', tx, 0.82, S, { w: 0.62, d: 0.62, h: 0.5 }], ['andon', gw - 0.5, gd - 0.5, S, { h: 0.7 }], ['washi', tx, tz, S, { top: h, y: 2.05, r: 0.3 }],
    ...(night ? [['futon', tx - (two ? 0.75 : 0), tz + 0.1, N, { c: I.tone.a }], ...(two ? [['futon', tx + 0.75, tz + 0.1, N, { c: I.tone.b }]] : []), ['zataku', 0.95, ez + 0.8, E, { w: 1.3, d: 0.8, tea: 0 }]] : [['zataku', tx, tz, S, { w: 1.6, tea: 1 }], ['zaisu', tx, tz + 0.92, N, { c: I.tone.a }], ['zaisu', tx, tz - 0.92, S, { c: I.tone.a }]]),
    // 食事の間
    ['fusuma', gw + 0.12, 2.2, E, { w: 2.2, k: k + 1 }], ['tokonoma', gw + dw * 0.5, 0.45, S, { w: 2.4, h: 2.5, k: k + 1 }], ['zataku', gw + dw * 0.3, 3.1, S, { w: 1.5, tea: 0 }], ['zataku', gw + dw * 0.76, 3.1, S, { w: 1.5, tea: 0 }], ...[0.3, 0.76].flatMap((q, i) => [['zen', gw + dw * q - 0.36, 3.36, S, { k: i }, 0.34], ['zen', gw + dw * q + 0.36, 2.86, N, { k: i + 1 }, 0.34], ...[[-0.36, 0.86], [0.36, 0.86], [-0.36, -0.86], [0.36, -0.86]].map(([a, b]) => ['zabuton', gw + dw * q + a, 3.1 + b, S, { c: I.tone.b }])]), ['washi', gw + dw * 0.52, 3.1, S, { top: h, y: 2.05, r: 0.3 }], ['andon', gw + dw - 0.45, gd - 0.45, S, { h: 0.7 }],
    // 湯上がりどころ
    ['milk', w - 0.5, gd - 1.7, W], ['endai', gw + dw + 0.6, gd - 1.9, E, { w: 1.7 }], ['fan', w - 0.5, gd - 3, W], ['yunoren', nx, 2.34, S, { w: 1.8, c: I.yu }], ['fusuma', nx, 2.16, S, { w: 1.5, h: 2.02, k: 1 }], ['andon', nx - 1.25, 2.6, S, { h: 0.75 }], ['andon', nx + 1.25, 2.6, S, { h: 0.75 }], ['washi', nx, gd - 1.6, S, { top: h, y: 2.05, r: 0.24 }],
    ...(open ? [] : [['fusuma', gd2 - 3, gd, S, { w: 1.6, k }]]),
  ];
  return {
    k, w, d, h, shop: 1, tone: I.tone, view: 5, door: [dx, d - 0.6, N], items,
    walls: [[0, 0, w, 0, ['w', tx, gw - 1.3, 0.35, 2.5]], [0, 0, 0, d], [w, 0, w, d], [0, d, w, d, ['d', dx, 2], ['w', dx - 3, 2, 1.2, 2.2], ['w', dx + 3, 2, 0.5, 2.2]], [gw, 0, gw, gd], [gw + dw, 0, gw + dw, gd], [0, gd, w, gd, ['d', gd2 - 3, 1.6], ['d', gw + dw * 0.5, 2], ['d', nx, 2.4, 0, 2.3]], [gw + dw, 2.1, w, 2.1, ['d', nw / 2, 1.5]], [0, c1, w, c1, ['d', dx, 3.9, 0, 2.45]], [lw, c1, lw, d]],
    floors: [[0, gw, 0, ez, 'floor'], [0, gw, ez, gd, 'tatami', 0xbfb884], [gw, gw + dw, 0, gd, 'tatami', 0xbfb884], [gw + dw, w, 2.1, gd, 'floor'], [0, w, gd, c1, 'floor'], [0, lw, c1, d - 2.1, 'floor'], [0, lw, d - 2.1, d, 'ishidatami', 0x8a8780]],
    bulbs: [[dx, 2.2, c1 + 2.2, 1.7], [2.5, 0.9, c1 + 3.9, 0.7, 1], [lw - 2.7, 2.2, c1 + 2.6, 1.3], [gw, 2.3, gd + 0.9, 1.1], [gw + dw + 1, 2.3, gd + 0.9, 1], [tx, 2.2, tz, night ? 0.7 : 1.7], [gw + dw * 0.52, 2.2, 3.1, 1.7], [nx, 2.2, gd - 1.6, 1.4]],
    spots: [['desk', lw - 2.95, c1 + 2.6, '帳場で話す'], ['gift', 1.5, c1 + 1.75, 'みやげ物を見る'], ['milk', w - 1.35, gd - 1.7, '牛乳を飲む（150 円）'], ['bath', nx, 3.1, 'お風呂へ（貸し切り）'], ['rest', gw + dw + 1.35, gd - 1.9, '長いすで休む'], ...(open ? [['veranda', tx, 1.35, '縁側でくつろぐ'], ...(night ? [['futon', tx, tz + 1.55, 'ふとんに入る']] : [['table', tx + 0.05, tz + 1.35, '座卓につく']]), ['wear', gw - 0.9, tz - 0.1, '着替える']] : [])],
    /** 座卓の席 [x, z, 向き, 料理 x, z, 高さ]、向かいの席、縁側の席、おかみさんの場所、廊下の戻り口 */
    seat: [tx, tz + 0.9, N, tx, tz + 0.2, 0.34], mate: [tx, tz - 0.9, S], host: [tx + 1.45, tz + 0.55, W], porch: [tx - 0.85, 0.82, E], porch2: [tx + 0.85, 0.82, W], fromBath: [nx, 3.3, S], inRoom: [tx + 0.2, gd - 0.9, N],
    folk: [['okami', 'ladyA', lw - 1.18, c1 + 2.4, W, 'idle'], ['staff', 'ladyC', dx + 1.6, d - 3, W, 'idle'], ['yuA', 'elder', 1.5, c1 + 3.9, E, 'seiza'], ['yuD', 'ladyB', 3.5, c1 + 3.9, W, 'seiza'], ['yuC', 'suit', gw + dw * 0.3 - 0.36, 3.98, N, 'seiza'], ['yuB', 'ladyC', gw + dw * 0.3 + 0.36, 2.22, S, 'seiza'], ['yuA', 'jacket', gw + dw * 0.76 - 0.36, 3.98, N, 'seiza'], ['yuD', 'office', gw + dw * 0.76 + 0.36, 2.22, S, 'seiza'], ['yuB', 'casual', gw + dw + 1.2, gd + 0.95, W, 'stroll', gw * 0.5 + 1]],
  };
}
