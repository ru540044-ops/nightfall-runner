// 時計と天気の移り変わり（純ロジック）。1 日 = 48 分。「現実の時計」にすると、今の時刻と同じになる
import { WEATHER } from '../render/daylight.js';

const ORDER = [['fair', 5], ['clear', 3], ['cloudy', 2.4], ['rain', 1.7], ['mist', 0.4]], KEYS = ['cloud', 'haze', 'rain', 'fog'];
export const DAY_SEC = 48 * 60;
export function createClock({ hour = 9, day = 1, weather = 'fair', rnd = Math.random, real = false } = {}) {
  let rate = 1, snow = false; const w = { ...WEATHER[weather], wet: weather === 'rain' ? 1 : 0, snow: 0 }; let id = weather, left = 260 + rnd() * 300;
  const pick = () => { let s = 0; const o = ORDER.filter(([k]) => k !== id && !(k === 'mist' && (hour > 9 && hour < 20))); for (const q of o) s += q[1]; let r = rnd() * s; for (const [k, v] of o) { r -= v; if (r <= 0) return k; } return 'fair'; };
  return {
    w, get hour() { return hour; }, set hour(v) { hour = ((v % 24) + 24) % 24; }, get day() { return day; }, addDays(n) { day += n; }, /** h 時間たったことにする（日付もまたぐ） */ pass(h) { if (real) return; hour += h; while (hour >= 24) { hour -= 24; day++; } }, get weather() { return id; }, get name() { return snow ? '雪' : WEATHER[id].name; }, /** 雪（管理者の /snow）。w.snow = 積もり具合 0..1 */ get snow() { return snow; }, set snow(v) { snow = !!v; if (snow) { this.set('cloudy'); snow = true; } }, /** 時間の進む速さ（倍。管理者の /time） */ get rate() { return rate; }, set rate(v) { rate = v; }, get real() { return real; }, set real(v) { real = v; },
    set(k, now = false) { if (!WEATHER[k]) return; id = k; snow = false; left = 300 + rnd() * 300; if (now) { for (const q of KEYS) w[q] = WEATHER[k][q]; w.wet = WEATHER[k].rain ? 1 : 0; } },
    step(dt) { if (real) { const d = new Date(); hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; } else { hour += ((dt * rate) / DAY_SEC) * 24; while (hour >= 24) { hour -= 24; day++; } } left -= dt; if (left <= 0) { if (snow) left = 300; else this.set(pick()); } w.snow = Math.max(0, Math.min(1, w.snow + (snow ? dt / 14 : -dt / 40))); const T = WEATHER[id]; for (const q of KEYS) w[q] += (T[q] - w[q]) * Math.min(1, dt * 0.045); w.wet += Math.max(-dt / 150, Math.min(dt / 26, (w.rain > 0.25 ? 1 : 0) - w.wet)); w.wet = Math.max(0, Math.min(1, w.wet)); },
    text() { const m = Math.floor(hour * 60 + 1e-6); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  };
}
/** 時刻と天気 → 街の人の多さ 0..1（深夜は少なく、昼と夕方は多い） */
export function bustle(hour, rain = 0) { const T = [[0, 0.3], [3, 0.12], [5, 0.16], [7.5, 0.8], [9, 0.9], [12, 1], [15, 0.88], [18, 1], [21, 0.8], [24, 0.3]]; let k = 0.3; for (let i = 1; i < T.length; i++) if (hour <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; k = p + ((q - p) * (hour - a)) / (b - a); break; } return k * (1 - 0.35 * rain); }
