// ラジオ: 曲の設計図（tunes.js）を、少し先まで順に鳴らす
import { STATIONS, barOf, hz, stationOf } from './tunes.js';

export function createRadio() {
  let a = null, out = null, noise = null, bus = null, low = null, st = null, bar = 0, next = 0, seed = 1, vol = 0.6, inCar = 1; const live = new Set();
  const env = (g, t, pk, atk, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + atk); g.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(atk + 0.03, d)); }, keep = (n) => { live.add(n); n.onended = () => live.delete(n); };
  const osc = (type, f, t, d, pk, { atk = 0.006, cut = 0, det = 0, end = 0, q = 0.7 } = {}) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + d); o.detune.value = det; env(g, t, pk, atk, d); if (cut) { const b = a.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + d); o.connect(b).connect(g); } else o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.05); keep(o); };
  const hiss = (t, d, pk, type, f, q = 0.8) => { const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, pk, 0.002, d); s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * 1.5, d + 0.05); keep(s); }, each = (n, f) => { for (const q of Array.isArray(n) ? n : [n]) f(hz(q)); };
  const PLAY = {
    kick: (t, n, d, g) => osc('sine', 128, t, 0.3, 0.8 * g, { end: 42, atk: 0.002 }), snare(t, n, d, g) { hiss(t, 0.17, 0.32 * g, 'highpass', 1500); osc('triangle', 190, t, 0.1, 0.2 * g, { end: 130, atk: 0.002 }); }, hat: (t, n, d, g) => hiss(t, 0.05, 0.16 * g, 'highpass', 7200),
    bass: (t, n, d, g) => { osc('triangle', hz(n), t, d, 0.36 * g); osc('sawtooth', hz(n), t, d, 0.1 * g, { cut: 520 }); }, epiano: (t, n, d, g) => each(n, (f) => { osc('sine', f, t, d * 1.2, 0.085 * g, { atk: 0.008 }); osc('sine', f * 2, t, d * 0.6, 0.026 * g); osc('triangle', f, t, d, 0.03 * g, { det: 6 }); }), piano: (t, n, d, g) => each(n, (f) => { osc('triangle', f, t, d * 1.5, 0.11 * g, { atk: 0.004 }); osc('sine', f * 2, t, d * 0.7, 0.034 * g); osc('sine', f * 3.01, t, d * 0.35, 0.014 * g); }),
    guitar: (t, n, d, g) => each(n, (f) => { osc('sawtooth', f, t, d, 0.07 * g, { cut: 1900, det: -7 }); osc('square', f, t, d, 0.034 * g, { cut: 1500, det: 8 }); }), saw: (t, n, d, g) => each(n, (f) => { osc('sawtooth', f, t, d, 0.036 * g, { cut: 2600, det: -9, atk: 0.012 }); osc('sawtooth', f, t, d, 0.036 * g, { cut: 2600, det: 9, atk: 0.012 }); }),
    bell: (t, n, d, g) => { osc('sine', hz(n), t, d + 0.5, 0.14 * g); osc('sine', hz(n) * 3, t, 0.18, 0.045 * g); }, soft: (t, n, d, g) => osc('triangle', hz(n), t, d + 0.35, 0.12 * g, { atk: 0.03, cut: 1500 }), lead: (t, n, d, g) => { osc('sawtooth', hz(n), t, d + 0.12, 0.1 * g, { cut: 3000, atk: 0.012, det: -5 }); osc('sawtooth', hz(n), t, d + 0.12, 0.07 * g, { cut: 2400, det: 7 }); }, pluck: (t, n, d, g) => osc('square', hz(n + 12), t, 0.22, 0.07 * g, { cut: 3600, q: 4 }),
  };
  const hush = () => { for (const n of live) try { n.stop(); } catch { /* もう止まっている */ } live.clear(); };
  const R = {
    get on() { return st; }, get list() { return STATIONS; },
    init(ctx, dest, buf) { a = ctx; noise = buf; bus = a.createGain(); low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 14000; out = a.createGain(); out.gain.value = 0; bus.connect(low).connect(out).connect(dest); },
    volume(v) { vol = v; }, tune(id) { const s = stationOf(id); if (s === st) return st; hush(); st = s; if (st && a) { seed = Math.floor(Math.random() * 9000); bar = 4 + Math.floor(Math.random() * 3) * 8; next = a.currentTime + 0.25; hiss(a.currentTime, 0.22, 0.14, 'bandpass', 2400); } return st; },
    /** 遊びの曲: lead 秒後に頭から鳴らす。返り値は「曲の頭からの秒」を返す関数 */
    stage(id, lead = 2.2) { const back = st?.id || ''; hush(); st = stationOf(id); seed = 1; bar = 4; const on = a && a.state === 'running', t0 = on ? a.currentTime + lead : 0, p0 = performance.now() / 1000 + lead; next = t0; return { back, now: on ? () => a.currentTime - t0 : () => performance.now() / 1000 - p0 }; },
    /** 次の局（最後の次は、切る） */
    skip() { const i = st ? STATIONS.indexOf(st) + 1 : 0; return R.tune(STATIONS[i]?.id || ''); },
    /** car = 車の中（1）・イヤホン（0）。duck = 話している間は小さく */
    step(car, duck = 1) { if (!a || a.state !== 'running') return; inCar = car; out.gain.setTargetAtTime(st ? 0.58 * vol * duck : 0, a.currentTime, 0.12); low.frequency.setTargetAtTime(inCar ? 7500 : 15000, a.currentTime, 0.2); if (!st) return; const len = 240 / st.bpm; if (next < a.currentTime - 1) next = a.currentTime + 0.1; while (next < a.currentTime + 0.45) { for (const e of barOf(st, bar, seed)) PLAY[e.k]?.(next + e.at * len, e.n, (e.d * len) / 4, e.g); if (st.dust) for (let i = 0; i < 5; i++) hiss(next + Math.random() * len, 0.012, 0.05, 'highpass', 3000); next += len; if (++bar >= 52) { bar = 0; seed++; next += len * 0.5; } } },
  }; return R;
}
