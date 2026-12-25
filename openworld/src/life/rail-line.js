// 本物の線路を走る電車（純ロジック）。1 本の線路を決まった向きに走り、駅で止まる。はしまで行くと、始まりから出てくる
import { servedStations } from '../world/real/rail-stops.js';
import { GAP } from './rail.js';

/** 路線の名前 → [両数, 速さ m/s, 電車の間 m] */
const SORT = [[/新幹線/, [12, 33, 5200]], [/荒川線/, [2, 9, 1300]], [/Light Rail/, [3, 13, 2400]], [/ゆりかもめ|舎人/, [5, 14, 2300]], [/モノレール/, [6, 17, 2600]], [/池上|目黒|井の頭/, [5, 17, 2000]], [/Line$|Local/, [8, 15, 2300]], [/Branch|Corridor/, [8, 24, 4200]]], NORMAL = [10, 20, 2600], TOP = 0.36;
/** 線路 1 本 [路線, 点の差…] → 道のりから場所を出す道具 */
export function trackLine([route, flat]) {
  const n = flat.length / 3, X = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n), S = new Float32Array(n); let x = 0, z = 0, h = 0; for (let i = 0; i < n; i++) { X[i] = (x += flat[i * 3]) / 4; Z[i] = (z += flat[i * 3 + 1]) / 4; H[i] = (h += flat[i * 3 + 2]) / 10; S[i] = i ? S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]) : 0; }
  return { route, stops: null, len: S[n - 1], open: true, /** s m の所 → [x, z, 向き x, 向き z, 海からの高さ] */ pose(s, o) { s = Math.max(0, Math.min(S[n - 1] - 0.01, s)); let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const w = S[b] - S[a] || 1, t = (s - S[a]) / w, soft = (k) => { const p = Math.max(0, k - 1), q = Math.min(n - 1, k + 1), l = Math.hypot(X[q] - X[p], Z[q] - Z[p]) || 1; return [(X[q] - X[p]) / l, (Z[q] - Z[p]) / l]; }, u = soft(a), v = soft(b); o[0] = X[a] + (X[b] - X[a]) * t; o[1] = Z[a] + (Z[b] - Z[a]) * t; const i = u[0] + (v[0] - u[0]) * t, j = u[1] + (v[1] - u[1]) * t, l = Math.hypot(i, j) || 1; o[2] = i / l; o[3] = j / l; o[4] = H[a] + (H[b] - H[a]) * t; return o; } };
  }
/** data = rail.bin の中身、high(x, z) = 地面の高さ、plats = 駅のホームの表（platform-list.js）。ホームがある駅では、ホームのある線路の電車だけが止まる */
export function createRailLines(data, { high = () => 0, plats = [] } = {}) {
  const trains = [], loops = [], P = [0, 0, 0, 0, 0], served = servedStations(data), held = new Map(); let now = 0;
  data.tracks.forEach((t, i) => {
    const L = trackLine(t), [name, color] = data.routes[t[0]], [cars, top, each] = (SORT.find(([q]) => q.test(name)) || [0, NORMAL])[1], stops = []; loops.push(L); for (const [who, x, z, on] of served) for (const [k, s] of on) if (k === i) stops.push({ s, name: who, x, z }); stops.sort((a, b) => a.s - b.s); const off = (q) => { L.pose(q.s, P); return Math.hypot(P[0] - q.x, P[1] - q.z); }; /* 同じ名前が続く時は、駅に近い方だけ */ for (let k = stops.length - 1; k > 0; k--) if (stops[k].s - stops[k - 1].s < (stops[k].name === stops[k - 1].name ? 900 : 260)) stops.splice(off(stops[k]) < off(stops[k - 1]) && stops[k].name === stops[k - 1].name ? k - 1 : k, 1); for (let k = stops.length - 1; k >= 0; k--) { const q = stops[k], w = plats.find((p) => p[0] === i && p[3] === q.name && Math.abs(p[1] + p[4].length * 4 - q.s) < 200); if (w) { q.s = w[1] + (w[4].length - 1) * 4; q.plat = plats.indexOf(w); } else if (plats.some((p) => p[3] === q.name)) stops.splice(k, 1); } L.stops = stops; L.long = cars * GAP; const m = Math.max(1, Math.round(L.len / each));
    for (let k = 0; k < m; k++) trains.push({ id: trains.length, route: t[0], halt: 0, name, way: 1, L, stops, top, s: ((k + 0.37) / m) * L.len, v: top * 0.7, wait: 0, last: -1, long: cars * GAP, near: false, cars: Array.from({ length: cars }, (_, q) => ({ kind: q === 0 || q === cars - 1 ? 'train' : 'coach', x: 0, y: 0, z: 0, yaw: 0, color, lights: 0, brake: 0, turn: 0, roll: 0, steer: 0, pitch: 0 })) });
  });
  const lay = (t) => { const C = t.cars, n = C.length; for (let i = 0; i < n; i++) { const c = C[i], q = t.s - i * GAP - GAP / 2, e = i === n - 1; t.L.pose(q, P); c.x = P[0]; c.z = P[1]; c.up = P[4]; c.y = P[4] - high(P[0], P[1]) + TOP; c.yaw = Math.atan2(P[2], P[3]) + (e ? Math.PI : 0); c.deck = true; const u = P[4]; t.L.pose(q - 8, P); c.pitch = Math.atan((P[4] - u) / 8) * (e ? -1 : 1); c.lights = i === 0 ? 1 : 0; c.brake = e ? 1 : 0; c.v = t.v; c.hide = q < GAP * 0.5 || q > t.L.len - GAP * 0.5; } };
  function step(dt, px = 0, pz = 0, ride = null) {
    now += dt; for (const t of trains) {
      const shut = held.get(t.route) > now; if (t.halt > 0) { /* 急ブレーキ → しばらく、その場で止まる */ if (t.v > 0) { t.v = Math.max(0, t.v - 2.9 * dt); t.s += t.v * dt; } else t.halt -= dt; } else if (t.wait > 0) { if (!shut) t.wait -= dt; t.v = 0; } else {
        const mid = t.long / 2; let gap = 1e9, who = -1; for (let i = 0; i < t.stops.length; i++) { const d = t.stops[i].s + mid - t.s; if (i === t.last || d < -1) continue; if (d < gap) { gap = d; who = i; } } for (const o of trains) if (o !== t && o.L === t.L && o.s > t.s) { const d = o.s - o.long - t.s - 35; if (d < gap) { gap = Math.max(0, d); who = -1; } }
        const lim = Math.min(t.top, Math.sqrt(Math.max(0, 1.7 * gap)) + 0.12); t.v += Math.max(-1.5 * dt, Math.min(0.85 * dt, lim - t.v)); t.s += t.v * dt; if (gap < 0.5 && who >= 0) { t.wait = 20; t.last = who; t.v = 0; } if (t.s - t.long > t.L.len) { t.s = 0; t.last = -1; t.v = t.top * 0.8; }
      }
      const q = Math.max(0, Math.min(t.L.len, t.s - t.long / 2)); t.L.pose(q, P); t.near = Math.hypot(P[0] - px, P[1] - pz) < 620 + t.long / 2 || t === ride; if (t.near) lay(t);
    }
  }
  step(0); return {
    real: true, trains, loops, step, y: 0,
    /** 歩いて乗れる電車（ホームの形が無い駅だけ）: 駅に止まっていて、その駅か車両の近くにいる。ホームがある駅は play/rail/station.js */
    atStop: (x, z) => trains.find((t) => t.near && t.wait > 2 && t.last >= 0 && t.stops[t.last].plat === undefined && (Math.hypot(t.stops[t.last].x - x, t.stops[t.last].z - z) < 75 || t.cars.some((c) => !c.hide && Math.hypot(c.x - x, c.z - z) < 14))) || null,
    /** 電車 t から降りる所 [x, z]（駅） */
    platform(t) { const q = t.stops[t.last] || t.stops.reduce((a, b) => (Math.abs(b.s - t.s) < Math.abs(a.s - t.s) ? b : a), t.stops[0]); return q ? [q.x, q.z] : [t.cars[0].x, t.cars[0].z]; },
    /** 運転見合わせ: 路線 route の電車は、sec 秒、次の駅で止まって待つ */ hold(route, sec) { held.set(route, now + sec); }, held: (route) => Math.max(0, (held.get(route) || 0) - now), open(route) { held.delete(route); for (const t of trains) if (t.route === route) t.halt = 0; },
    /** ホーム i（platform-list の番号）に、次に来る電車 → { t, m 残りの道のり, sec 約何秒, here 止まっている, name } か null */
    next(i) { let b = null; for (const t of trains) for (let k = 0; k < t.stops.length; k++) { const q = t.stops[k]; if (q.plat !== i) continue; if (t.wait > 0 && t.last === k) return { t, m: 0, sec: 0, here: true }; const far = q.s + t.long / 2 - t.s, over = far < 0, m = over ? far + t.L.len + t.long : far; /* 通りすぎた電車は、はしまで行って、始まりから出てくる */ if (!b || m < b.m) { let n = 0; for (const o of t.stops) if (over ? o.s < q.s - 1 || o.s + t.long / 2 > t.s + 1 : o.s + t.long / 2 > t.s + 1 && o.s < q.s - 1) n++; b = { t, m, sec: m / (t.top * 0.86) + 6 + n * 32 + (t.wait > 0 ? t.wait : 0) + (t.halt > 0 ? t.halt : 0), here: false }; } } return b; },
    /** 乗っている電車が、線路のはしに来たか */ over: (t) => t.s > t.L.len - 40,
  };
}
