// けんかと銃の音（その場で作る）: 空ぶり・なぐる・ける・バット・銃声・弾こめ・倒れる
export function createBlows() {
  let a = null, out = null, noise = null;
  const hiss = (type, f, q, g, d, at = 0, end = f) => { if (!a) return; const s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(), t = a.currentTime + at; s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(end, t + d); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0006, t + d); s.connect(b).connect(k).connect(out); s.start(t, Math.random() * 1.5, d + 0.05); };
  const tone = (f, e, g, d, type = 'sine', at = 0) => { if (!a) return; const o = a.createOscillator(), k = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(k).connect(out); o.start(t); o.stop(t + d + 0.02); };
  return {
    init(ctx, dest, buf) { a = ctx; out = dest; noise = buf; },
    miss(k = 1) { hiss('bandpass', 700, 1.2, 0.16 * k, 0.16, 0, 2200); }, hit(k = 1) { hiss('lowpass', 900, 0.8, 0.5 * k, 0.09); hiss('bandpass', 1900, 1.2, 0.22 * k, 0.05); tone(150, 58, 0.5 * k, 0.12); },
    club(k = 1) { tone(1450, 1380, 0.11 * k, 0.32, 'triangle'); tone(2310, 2260, 0.05 * k, 0.24); hiss('lowpass', 1200, 0.8, 0.45 * k, 0.09); tone(170, 60, 0.5 * k, 0.14); }, wood(k = 1) { tone(520, 420, 0.24 * k, 0.09, 'triangle'); hiss('lowpass', 1100, 0.9, 0.4 * k, 0.08); tone(160, 60, 0.42 * k, 0.12); },
    fall() { hiss('lowpass', 420, 0.7, 0.4, 0.2, 0.1); tone(95, 48, 0.3, 0.18, 'sine', 0.1); }, ouch() { hiss('lowpass', 600, 0.7, 0.55, 0.12); tone(120, 50, 0.6, 0.16); },
    /** far 0..1 = 遠いほど小さい */
    shot(id, far = 0) { const g = 1 - far * 0.8, w = { pistol: [2600, 0.75, 0.28, 130], shotgun: [1500, 1, 0.5, 82], ak: [2100, 0.7, 0.24, 105] }[id]; hiss('highpass', w[0], 0.4, w[1] * 0.4 * g * (1 - far * 0.6), 0.05); hiss('lowpass', w[0], 0.6, w[1] * g, w[2] * 0.5, 0, 260); hiss('lowpass', 620, 0.5, w[1] * 0.4 * g, w[2] * 2.4, 0.03, 160); tone(w[3], 38, w[1] * 0.75 * g, w[2] * 0.7); if (id === 'shotgun' && !far) { hiss('bandpass', 1700, 3, 0.3, 0.05, 0.36); hiss('bandpass', 2300, 3, 0.3, 0.05, 0.52); } },
    empty() { tone(1900, 1500, 0.09, 0.03, 'square'); }, load() { hiss('bandpass', 1500, 4, 0.3, 0.05); hiss('bandpass', 900, 3, 0.34, 0.06, 0.55); tone(1200, 900, 0.07, 0.04, 'square', 0.56); }, draw() { hiss('bandpass', 2600, 3, 0.2, 0.06); hiss('bandpass', 1500, 4, 0.22, 0.05, 0.09); },
    flesh() { hiss('lowpass', 520, 1.1, 0.42, 0.07); hiss('bandpass', 1300, 2.2, 0.2, 0.09, 0.015, 500); tone(110, 52, 0.3, 0.1); },
    /** 大声の歌（へたなカラオケ） */ sing(sec = 5) { const N = [294, 330, 392, 440, 392, 330, 370, 294]; for (let t = 0, i = 0; t < sec; i++) { const d = 0.28 + (i % 3) * 0.14, f = N[(i * 5 + 1) % 8] * (0.98 + Math.random() * 0.04); tone(f * 0.97, f * 1.02, 0.13, d, 'sawtooth', t); tone(f * 2, f * 1.98, 0.05, d, 'triangle', t + 0.02); t += d * 0.95; } },
    /** ほかの配信者の歌・ピアノ: n 番目の 4 つの音だけを鳴らして、次までの秒を返す（途中で閉じても、すぐ止まるように） */
    hum(n) { const N = [392, 440, 523, 494, 440, 392, 349, 392]; let t = 0; for (let i = n * 4; i < n * 4 + 4; i++) { const d = 0.36 + (i % 4 === 3 ? 0.4 : 0), f = N[(i * 3) % 8]; tone(f, f * 1.004, 0.07, d, 'triangle', t); tone(f * 2, f * 2, 0.018, d, 'sine', t); t += d * 0.96; } return t; },
    piano(n) { const C = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], M = [659, 784, 880, 784, 659, 587, 523, 587], c = C[n % 4]; for (let k = 0; k < 4; k++) { const i = n * 4 + k, t = k * 0.42; tone(c[i % 3], c[i % 3], 0.075, 1.1, 'triangle', t); if (!k) tone(c[0] / 2, c[0] / 2, 0.1, 1.7, 'sine', t); if (k !== 1) { const f = M[(i * 3 + (i >> 3)) % 8]; tone(f, f, 0.085, 0.95, 'triangle', t); tone(f * 2, f * 2, 0.018, 0.4, 'sine', t); } } return 1.68; },
    /** お札が舞う */ bills(k = 1) { const g = Math.min(1.8, k); for (let i = 0; i < 5; i++) hiss('bandpass', 2600 + Math.random() * 1800, 1.6, 0.1 * g, 0.05 + Math.random() * 0.05, i * 0.045 + Math.random() * 0.02, 1500); hiss('highpass', 4200, 0.6, 0.05 * g, 0.4, 0.06); },
    spark() { tone(3200, 1700, 0.05, 0.09, 'triangle'); hiss('highpass', 3600, 0.7, 0.14, 0.06); },
  };
}
