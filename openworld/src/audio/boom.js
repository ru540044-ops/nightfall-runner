// 見せ物の音（その場で作る）: 花火の上がる音・開く音・人の歓声・UFO のうなり
export function createBoom() {
  let a = null, out = null, noise = null, hum = null;
  const hiss = (type, f, q, g, d, at = 0, end = f, up = 0.004) => { const s = a.createBufferSource(), b = a.createBiquadFilter(), k = a.createGain(), t = a.currentTime + at; s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + d); k.gain.setValueAtTime(0.0001, t); k.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + up); k.gain.exponentialRampToValueAtTime(0.0004, t + d); s.connect(b).connect(k).connect(out); s.start(t, Math.random() * 1.2, d + 0.05); };
  const tone = (f, e, g, d, at = 0, type = 'sine') => { const o = a.createOscillator(), k = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(e, t + d); k.gain.setValueAtTime(0.0001, t); k.gain.linearRampToValueAtTime(g, t + 0.02); k.gain.exponentialRampToValueAtTime(0.0004, t + d); o.connect(k).connect(out); o.start(t); o.stop(t + d + 0.05); };
  return {
    init(ctx, dest, buf) { a = ctx; out = dest; noise = buf; },
    /** 花火が開く。d = 距離 m（音は遅れて届く） */
    boom(d = 100, crackle = false) { if (!a) return; const at = Math.min(1.4, d / 340), g = Math.max(0.12, 1 - d / 420); tone(92, 34, 0.75 * g, 0.7, at); hiss('lowpass', 900, 0.6, 0.6 * g, 0.55, at, 120); hiss('lowpass', 260, 0.7, 0.3 * g, 1.7, at + 0.08, 70, 0.05); if (crackle) for (let i = 0; i < 16; i++) hiss('highpass', 2600 + Math.random() * 2600, 0.8, 0.1 * g * Math.random(), 0.04, at + 0.9 + Math.random() * 1.3); },
    whistle(d = 100) { if (!a) return; const g = 0.035 * Math.max(0.15, 1 - d / 420); tone(620, 1500, g, 1.1); }, pop() { if (!a) return; hiss('highpass', 1800, 0.7, 0.35, 0.09); tone(420, 120, 0.2, 0.08); },
    /** 歓声 */ cheer(g = 0.2) { if (!a) return; for (const [f, d] of [[900, 1.6], [1400, 1.9], [620, 1.4]]) hiss('bandpass', f, 1.6, g, d, Math.random() * 0.15, f * 1.15, 0.35); },
    /** UFO のうなり。k = 0..1 */ hum(k) { if (!a || (!hum && k <= 0)) return; if (!hum) { const o = a.createOscillator(), w = a.createOscillator(), m = a.createGain(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = 170; w.frequency.value = 6.5; m.gain.value = 26; g.gain.value = 0; w.connect(m).connect(o.frequency); o.connect(g).connect(out); o.start(); w.start(); hum = { o, w, g }; } hum.g.gain.setTargetAtTime(0.09 * k, a.currentTime, 0.15); if (k <= 0) { const h = hum; hum = null; h.o.stop(a.currentTime + 1.2); h.w.stop(a.currentTime + 1.2); } },
  };
}
