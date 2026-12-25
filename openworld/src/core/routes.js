// 国際線の表（純ロジック）: 4 つの街から、海の向こうの街へ飛ぶ便。時間と時差は、本物に近い
export const CITY = { jp: '日本・星渡市', us: 'アメリカ・サンタルナ', tokyo: '日本・東京', newyork: 'アメリカ・ニューヨーク' };
const OVER = { jp: ['us', 'newyork'], tokyo: ['newyork', 'us'], us: ['jp', 'tokyo'], newyork: ['tokyo', 'jp'] }, EAST = new Set(['jp', 'tokyo']);
/** 飛んでいる時間 [行き, 帰り]（日本から見て）と、アメリカ側の時差 */
const AIR = { us: { h: [10, 12], shift: [-7, 5], fly: [107, 108] }, newyork: { h: [13, 14], shift: [-1, 4], fly: [109, 110] } };
/** from から to へ飛ぶ便 { to, name, fly 便名, h 時間, hours 言葉, shift 時計の進み, days 日付の進み } */
export function routeOf(from, to) { const out = EAST.has(from), A = AIR[out ? to : from], i = out ? 0 : 1; return { from, to, name: CITY[to], fly: `KMW ${A.fly[i] + (from === 'tokyo' || to === 'tokyo' ? 100 : 0)} 便`, h: A.h[i], hours: `約 ${A.h[i]} 時間`, shift: A.shift[i], days: i }; }
/** その街から出る便。はじめの 1 つが、いつもの行き先 */
export const routesOf = (from) => OVER[from].map((to) => routeOf(from, to));
