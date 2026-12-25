// 配信を育てる決まり（純ロジック）: 機材・メンバー・週の順位・コラボ・ほかの配信者から人が来る「レイド」
export const GEAR = {
  mic: { n: '配信用のマイク', yen: 18_000, sub: '声がきれいに届く。投げ銭が 2 割ふえる', tip: 1.2 },
  power: { n: '大きな予備の電池', yen: 9_800, sub: '配信中の電池が、半分しか減らない', batt: 0.5 },
  light: { n: '顔を照らすライト', yen: 24_000, sub: '夜と自撮りで、見る人が 3 割ふえる', night: 1.3 },
  gimbal: { n: '手ぶれを止める棒', yen: 36_000, sub: '歩きながら・走りながらの時、見る人が 2 割ふえる', move: 1.2 },
  cam: { n: '配信用のカメラ', yen: 148_000, sub: '見る人が 3 割ふえる', view: 1.3 },
  crew: { n: '編集をする人をやとう', yen: 420_000, sub: '切り抜きの効き目が 2 倍。登録者が増えやすい', buzz: 2, sub2: 1.2 },
};
/** 今の効き目。c = { night, self, speed } */
export function boost(L, c = {}) { const g = L.gear || {}, on = (k) => !!g[k]; return { tip: on('mic') ? 1.2 : 1, batt: on('power') ? 0.5 : 1, view: (on('cam') ? 1.3 : 1) * (on('light') && (c.night || c.self) ? 1.3 : 1) * (on('gimbal') && c.speed > 1.2 ? 1.2 : 1) * (c.col ? 1.5 : 1), subs: on('crew') ? 1.2 : 1 }; }

/** メンバー（毎月の応援）: 登録者 1,000 人から */
export const MEMBER_AT = 1000, FEE = 120;
export const membersOf = (L) => (L.subs < MEMBER_AT ? 0 : Math.min(3000, Math.round(L.subs * 0.006)));
/** 1 日分の収入。炎上していると半分、配信停止中は 0 */
export const memberPay = (L, day) => (L.ban >= day ? 0 : Math.round(membersOf(L) * FEE * (L.heat >= 50 ? 0.5 : 1)));

/** 架空の配信者。[名前, 体の種類, 1 週間の強さ, ひとこと] */
export const RIVALS = [
  ['しずかな金魚', 'casual', 60, '水そうの前で、ずっと話しています'], ['バイト帰りのケン', 'tee', 160, '終電までの 20 分だけ配信'], ['おにぎり早食い部', 'sporty', 420, '毎日 1 個、記録に挑戦'], ['夜の散歩ちゃん', 'ladyB', 1000, '街の音だけの配信'],
  ['ガレージ・タロウ', 'worker', 2200, '車をばらして、もどします'], ['占いのミラ', 'ladyC', 4600, '明日の運勢、当たります'], ['KAGE', 'jacket', 9000, '顔は出しません'], ['双子のモカとラテ', 'ladyA', 17_000, 'どっちがどっちでしょう'],
  ['どっきり大将', 'manA', 32_000, 'びっくりさせるのが仕事'], ['ピアノおじさん', 'elder', 58_000, '駅のピアノで、毎晩 1 曲'], ['NOVA', 'office', 105_000, '世界中から見に来る人'], ['王様チャンネル', 'suit', 190_000, 'いちばん上は、ゆずらない'],
];
export const weekOf = (day) => Math.floor((day - 1) / 7);
const mix = (a, b) => { let h = (Math.imul(a + 91, 0x9e3779b1) ^ Math.imul(b + 17, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** 週のとちゅうの点。day は小数でもよい */
export const rivalPt = (i, day) => { const w = weekOf(day), t = Math.max(0, Math.min(1, (day - 1 - w * 7) / 7)); return Math.round(RIVALS[i][2] * (0.75 + mix(i, w) * 0.5) * (0.04 + 0.96 * t)); };
/** 順位の表 [{ name, pt, me, i }]（多い順） */
export function board(L, day) { const w = weekOf(day); return [...RIVALS.map((r, i) => ({ name: r[0], pt: rivalPt(i, day), i })), { name: 'あなた', pt: Math.round(L.week?.n === w ? L.week.pt : 0), me: 1 }].sort((a, b) => b.pt - a.pt); }
export const placeOf = (L, day) => board(L, day).findIndex((r) => r.me) + 1;
export const PRIZE = [300_000, 120_000, 120_000, 40_000, 40_000, 40_000, 10_000, 10_000, 10_000];
/** 配信した分の点（見た人 × 分）を足す */
export function score(L, R, day) { const w = weekOf(day); if (L.week?.n !== w) L.week = { n: w, pt: 0 }; const p = R.sum / 60; L.week.pt += p; return p; }
/** 週が変わったら、前の週の賞金。戻り値 { place, yen } か null */
export function closeWeek(L, day) { const w = weekOf(day); if (!L.week || L.week.n >= w) return null; const last = (L.week.n + 1) * 7 + 0.999, pt = L.week.pt, n = L.week.n; const place = pt > 0 ? board({ ...L, week: { n, pt } }, last).findIndex((r) => r.me) + 1 : 0; L.week = { n: w, pt: 0 }; return place ? { place, yen: PRIZE[place - 1] || 0 } : null; }

/** コラボのさそい: 自分の少し上の人から。1 日 1 回まで、来るとは限らない */
export function collabFor(L, day, rnd = Math.random) { if (L.subs < 150 || L.col || L.heat >= 60 || rnd() > 0.55) return null; const like = RIVALS.map((r, i) => [Math.abs(Math.log((L.subs + 50) / (r[2] * 0.35 + 50))), i]).sort((a, b) => a[0] - b[0]), dear = Object.keys(L.fav || {}).filter((k) => L.fav[k].n * 0.8 + L.fav[k].y / 2500 >= 9), i = dear.length && rnd() < 0.6 ? +dear[Math.floor(rnd() * dear.length)] : like[Math.floor(rnd() * 3)][1]; return { i, day, ok: 0 }; }
/** 人が流れてくる: 盛り上がっている時だけ。戻り値 { name, n } か null */
export function raidFor(L, R, dt, rnd = Math.random) { if (R.raids > 1 || R.t < 60 || R.hype < 0.55 || R.kills || rnd() > dt / 150) return null; R.raids = (R.raids || 0) + 1; const i = Math.min(RIVALS.length - 1, Math.floor(Math.log10(1 + L.subs) * 2 + rnd() * 3)); return { name: RIVALS[i][0], n: Math.round(12 + R.v * (0.5 + rnd() * 0.9) + rnd() * 20) }; }
/** 切り抜きをのせた: 次の配信に、見に来る人 */
export const buzzOf = (L, up, fans) => Math.min(6000, (8 + up * 30 + Math.sqrt(Math.max(0, fans)) * 2 + L.subs * 0.01) * (L.gear?.crew ? 2 : 1));
