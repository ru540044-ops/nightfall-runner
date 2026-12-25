// 駅の音（その場で作る）: 発車のメロディ・案内のチャイム・ドア・改札・非常ベル・警笛・急ブレーキ
const TUNES = [[[784, 0], [988, 0.16], [1175, 0.32], [1568, 0.5], [1319, 0.74], [1175, 0.92], [1568, 1.14]], [[880, 0], [1109, 0.2], [1319, 0.4], [1109, 0.6], [1480, 0.8], [1760, 1.05]], [[659, 0], [784, 0.14], [1047, 0.28], [784, 0.46], [1047, 0.6], [1319, 0.78], [1568, 1]], [[1047, 0], [988, 0.18], [784, 0.36], [880, 0.6], [1175, 0.84]]];
export function createStationSound() {
  let a = null, out = null, noise = null;
  const tone = (f, e, g, d, type = 'sine', at = 0) => { if (!a) return; const o = a.createOscillator(), k = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); k.gain.setValueAtTime(0.0001, t); k.gain.linearRampToValueAtTime(g, t + 0.01); k.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(k).connect(out); o.start(t); o.stop(t + d + 0.02); };
  const hiss = (type, f, q, g, d, at = 0, end = f) => { if (!a) return; const s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(), t = a.currentTime + at; s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(end, t + d); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0006, t + d); s.connect(b).connect(k).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05); };
  return {
    init(ctx, dest, buf) { a = ctx; out = dest; noise = buf; },
    /** 案内の前のチャイム。k = 近さ 0..1 */ chime(k = 1, us = false) { if (us) { tone(740, 738, 0.1 * k, 0.5); tone(587, 585, 0.1 * k, 0.8, 'sine', 0.42); } else for (const [f, t] of [[659, 0], [523, 0.28], [587, 0.56], [392, 0.84]]) tone(f, f, 0.09 * k, 0.7, 'sine', t); },
    /** 発車のメロディ（自作）。n = 駅ごとの番号 */ melody(n = 0, k = 1) { for (const [f, t] of TUNES[n % TUNES.length]) { tone(f, f, 0.075 * k, 0.5, 'triangle', t); tone(f * 2, f * 2, 0.02 * k, 0.3, 'sine', t); } },
    /** ドアの開け閉め */ doors(k = 1, us = false) { if (us) { tone(698, 697, 0.1 * k, 0.4); tone(554, 553, 0.1 * k, 0.6, 'sine', 0.36); } else for (const t of [0, 0.3, 0.6]) tone(1760, 1758, 0.06 * k, 0.2, 'triangle', t); hiss('bandpass', 1500, 0.8, 0.12 * k, 0.5, 0.9, 700); hiss('lowpass', 240, 1, 0.4 * k, 0.14, 1.35); },
    gate() { tone(2093, 2090, 0.09, 0.12, 'sine'); hiss('bandpass', 2600, 2, 0.08, 0.05, 0.12); }, /** 非常ベル */ alarm(k = 1) { for (let i = 0; i < 8; i++) tone(i % 2 ? 1480 : 1870, i % 2 ? 1478 : 1868, 0.07 * k, 0.12, 'square', i * 0.13); },
    /** 電車の警笛 */ horn(k = 1) { for (const f of [311, 370, 466]) tone(f, f * 0.995, 0.13 * k, 1.5, 'sawtooth'); }, /** 急ブレーキ */ brake(k = 1) { hiss('bandpass', 3100, 9, 0.5 * k, 3.4, 0, 1700); hiss('bandpass', 2200, 6, 0.26 * k, 3, 0.1, 1200); hiss('lowpass', 210, 1, 0.5 * k, 2.6); }, /** 電車がぶつかる */ thump(k = 1) { tone(120, 42, 0.5 * k, 0.22, 'sine'); hiss('lowpass', 520, 0.8, 0.6 * k, 0.2); },
  };
}
