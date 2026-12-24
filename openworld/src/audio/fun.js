// 遊び場の音（その場で作る）: ボウリング・ダーツ・玉つき・バット・歓声・スロット・水
export function createFunSound() {
  let a = null, out = null, noise = null;
  const hiss = (type, f, q, g, d, at = 0, end = f) => { if (!a) return; const s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(), t = a.currentTime + at; s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(end, t + d); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0006, t + d); s.connect(b).connect(k).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05); };
  const tone = (f, e, g, d, type = 'sine', at = 0) => { if (!a) return; const o = a.createOscillator(), k = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(k).connect(out); o.start(t); o.stop(t + d + 0.02); };
  return {
    init(ctx, dest, buf) { a = ctx; out = dest; noise = buf; },
    /** 玉が転がる（2.4 秒） */ roll(d = 2.4) { hiss('lowpass', 260, 1.4, 0.34, d, 0, 180); tone(120, 60, 0.4, 0.1); },
    /** ピンが倒れる。k = 強さ 0..1 */ pins(k = 1) { for (let i = 0; i < 2 + k * 5; i++) { const t = i * 0.035 + Math.random() * 0.05; tone(900 + Math.random() * 900, 600, 0.13 * k, 0.1, 'triangle', t); hiss('bandpass', 1500 + Math.random() * 900, 2.5, 0.24 * k, 0.07, t); } hiss('lowpass', 700, 0.8, 0.4 * k, 0.25); },
    thud() { tone(210, 90, 0.4, 0.07); hiss('bandpass', 1100, 2, 0.3, 0.04); }, click(k = 1) { tone(2100, 1500, 0.22 * k, 0.035, 'triangle'); hiss('bandpass', 3200, 2.5, 0.2 * k, 0.025); }, cushion(k = 1) { tone(180, 110, 0.24 * k, 0.09); }, pocket() { tone(190, 70, 0.4, 0.14); hiss('lowpass', 420, 1, 0.3, 0.28, 0.06); },
    /** バットに当たる。k = 芯に近いほど 1 */ bat(k = 1) { tone(1250 + 500 * k, 900, 0.34 * (0.4 + 0.6 * k), 0.09, 'triangle'); hiss('bandpass', 1700, 1.2, 0.5 * (0.4 + 0.6 * k), 0.06); tone(240, 90, 0.4, 0.08); }, net() { hiss('bandpass', 900, 1.2, 0.2, 0.25); }, whoosh() { hiss('bandpass', 600, 1, 0.24, 0.2, 0, 1800); },
    /** 歓声と拍手 */ cheer(k = 1) { hiss('bandpass', 1000, 0.7, 0.3 * k, 1.5, 0, 1300); for (let i = 0; i < 22; i++) hiss('highpass', 1800, 0.7, 0.1 * k, 0.03, 0.05 + Math.random() * 1.3); for (const [f, t] of [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]]) tone(f, f, 0.13 * k, 0.24, 'triangle', t); },
    tick() { tone(1700, 1500, 0.07, 0.02, 'square'); }, stop() { tone(420, 300, 0.2, 0.07, 'square'); hiss('lowpass', 900, 1, 0.2, 0.05); }, card() { hiss('highpass', 2400, 0.8, 0.2, 0.07, 0, 4200); }, coins(n = 8) { for (let i = 0; i < n; i++) tone(2400 + Math.random() * 1200, 2200, 0.1, 0.12, 'triangle', i * 0.06); }, bell() { for (let i = 0; i < 6; i++) tone(1320, 1318, 0.14, 0.12, 'square', i * 0.11); },
    bubble() { for (let i = 0; i < 4; i++) tone(300 + Math.random() * 300, 900, 0.07, 0.1, 'sine', i * 0.08 + Math.random() * 0.05); },
  };
}
