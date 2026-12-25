// 早い移動の決まり（純ロジック）: 駅の一覧・電車の道すじ・運賃と時間・タクシーの値段
/** 駅まで歩いて行ける広さ（m）。これより遠いと、電車の画面から乗れない */
export const WALK = 1400;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** その国の駅 [{ x, z, name, line }]。駅の無い国は空 */
export const stopsOf = (land) => [...(land.stations || []).map(([x, z, name, on]) => ({ x, z, name, line: 0, on })), ...(land.lines || []).flatMap((l, i) => l.stations.map(([x, z, name]) => ({ x, z, name, line: i + 1 })))];
export function nearStop(stops, p) { let s = null, d = 1e9; for (const q of stops) { const e = flat(q, p); if (e < d) { d = e; s = q; } } return s && { s, d }; }
/** 駅 a から b まで { m 道のり, fare 円, min 分, change 乗りかえ } */
export function trip(a, b) { const m = flat(a, b) * 1.2, change = a.on && b.on ? !a.on.some((q) => b.on.includes(q)) : a.line !== b.line; return { m, change, fare: 180 + 30 * Math.max(0, Math.ceil(m / 1000 - 2)), min: Math.round(m / 750 + 3 + (change ? 7 : 0)) }; }
/** 歩く分（1 分に 80 m） */
export const walkMin = (d) => Math.ceil(d / 80);
export const taxi = (d) => ({ fare: Math.round((500 + d * 0.45) / 10) * 10, min: Math.max(3, Math.round(d / 550 + 3)) });
/** 今の場所 me から to まで、電車が役に立つ時だけ { a 乗る駅, b 降りる駅, fare, min（歩く分も入れる）, on, off 歩く m } */
export function byRail(stops, me, to) { const a = nearStop(stops, me), b = nearStop(stops, to); if (!a || a.s === b.s || a.d > WALK || b.d > WALK || a.d + b.d > flat(me, to) * 0.7) return null; const t = trip(a.s, b.s); return { ...t, a: a.s, b: b.s, on: a.d, off: b.d, min: t.min + walkMin(a.d) }; }
/** 走っている電車 t の、この先の駅 [{ i, name, m 先端までの道のり, min }]（近い順）。mid = 先頭からまん中の車両までの長さ */
export const ahead = (t, mid) => t.stops.map((q, i) => ({ i, name: q.name, m: t.L.open ? q.s + t.long / 2 - t.s : (((q.s - (t.s - t.way * mid)) * t.way) % t.L.len + t.L.len) % t.L.len })).filter((q) => q.m > 60).sort((a, b) => a.m - b.m).map((q) => ({ ...q, min: Math.max(1, Math.round(q.m / (t.top * 48))) }));
/** 駅の少し手前まで進める。同じ線路の電車は、全部同じだけ動かす（間がつまらないように） */
export function skip(trains, t, m, before = 130) { const d = Math.max(0, m - before); for (const o of trains) if (o.L === t.L && t.L.open) { if (o === t || o.s > t.s) { o.s += d; o.last = -1; o.wait = 0; } } else if (o.L === t.L) { o.s = ((o.s + o.way * d) % o.L.len + o.L.len) % o.L.len; o.last = -1; o.wait = 0; } t.v = Math.min(t.top, 14); return d; }
