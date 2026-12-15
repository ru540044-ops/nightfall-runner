import { game } from '../core/state.js';
import { audio } from './synth.js';

// 環境音（すべて生成音）: 風（ゆっくり揺れる）/ 夜の遠吠え / 昼の遠い金属音。チェイス中は環境音を下げて警報を目立たせる
export function createAmbience() {
  let wind = null, gust = 0, nextHowl = 10, nextClang = 14, duck = 1;
  function init(a) {
    const s = a.ctx.createBufferSource(), f = a.ctx.createBiquadFilter(), g = a.ctx.createGain();
    s.buffer = a.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(a.ambBus); s.start();
    return { f, g };
  }
  // 遠吠え: 揺れる(ビブラート付き)下降音。a.ambBus 経由なので環境音量で調整される
  function howl(a, far) {
    const t = a.ctx.currentTime, o = a.ctx.createOscillator(), lfo = a.ctx.createOscillator(), lg = a.ctx.createGain(), fl = a.ctx.createBiquadFilter(), g = a.ctx.createGain();
    const f0 = 170 + Math.random() * 90, dur = 2.2 + Math.random() * 1.6, vol = far ? 0.035 : 0.06;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.25, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + dur);
    lfo.frequency.value = 5.5; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency);
    fl.type = 'lowpass'; fl.frequency.value = far ? 500 : 800;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(a.ambBus); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function clang(a) {
    const t = a.ctx.currentTime, o = a.ctx.createOscillator(), g = a.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 520 + Math.random() * 380; g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g); g.connect(a.ambBus); o.start(t); o.stop(t + 1.5);
  }
  return {
    update(dt) {
      const a = audio(); if (!a) return;
      wind ||= init(a);
      const nf = game.nightFactor, tgt = game.chase > 0 ? 0.45 : 1; duck += (tgt - duck) * Math.min(1, dt * 2);
      gust += dt * (0.25 + Math.random() * 0.05); // ゆっくり揺れる風
      const k = 0.5 + 0.5 * Math.sin(gust) * Math.sin(gust * 0.37 + 1);
      wind.g.gain.value = (0.02 + 0.07 * nf) * (0.6 + 0.8 * k) * duck;
      wind.f.frequency.value = 200 + 220 * k + 120 * nf;
      if (game.status !== 'playing') return;
      nextHowl -= dt; nextClang -= dt;
      if (nextHowl <= 0) { nextHowl = 14 + Math.random() * 22; if (nf > 0.6) howl(a, Math.random() < 0.6); }
      if (nextClang <= 0) { nextClang = 18 + Math.random() * 30; if (nf < 0.3) clang(a); }
    },
  };
}
