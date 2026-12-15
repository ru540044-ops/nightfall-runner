import { bus } from '../core/events.js';
import { tone, noise, applySettings } from './synth.js';

// ゲームイベント → 効果音（すべて生成音）
export function bindSfx() {
  bus.on('settings:changed', () => applySettings());
  bus.on('radio', () => { noise({ dur: 0.18, vol: 0.12, type: 'bandpass', f: 1800, q: 2 }); tone({ f: 1250, dur: 0.07, type: 'square', vol: 0.06, delay: 0.16 }); tone({ f: 950, dur: 0.07, type: 'square', vol: 0.06, delay: 0.26 }); });
  bus.on('jump', () => noise({ dur: 0.12, vol: 0.06, f: 900, f2: 400 }));
  bus.on('land', ({ drop }) => { const v = Math.min(0.5, 0.1 + drop * 0.04); tone({ f: 90, f2: 40, dur: 0.25, vol: v, type: 'sine' }); noise({ dur: 0.15, vol: v * 0.6, f: 500, f2: 120 }); });
  bus.on('mantle', () => { noise({ dur: 0.35, vol: 0.1, f: 700, f2: 300 }); tone({ f: 140, f2: 90, dur: 0.2, vol: 0.12, type: 'triangle', delay: 0.25 }); });
  // 足音: 屋上(コンクリート=鈍い低音) / 路地(濡れたアスファルト=少し高く水っぽい)。ダッシュは強く、しゃがみは弱く、毎回わずかにピッチを変える
  bus.on('step', ({ dash, y = 0, crouch }) => {
    const v = (dash ? 0.09 : 0.05) * (crouch ? 0.5 : 1), j = 0.85 + Math.random() * 0.3;
    if (y > 2) noise({ dur: 0.07, vol: v, f: 320 * j, f2: 140 });
    else { noise({ dur: 0.05, vol: v * 0.8, type: 'bandpass', f: 1100 * j, f2: 600, q: 1.2 }); noise({ dur: 0.08, vol: v * 0.5, f: 260 * j, f2: 120 }); }
  });
  bus.on('attack', () => noise({ dur: 0.22, vol: 0.14, type: 'bandpass', f: 600, f2: 2200, q: 1.5 }));
  bus.on('kick', () => noise({ dur: 0.2, vol: 0.12, f: 500, f2: 200 }));
  bus.on('hit', () => { tone({ f: 160, f2: 60, dur: 0.18, vol: 0.24, type: 'square' }); noise({ dur: 0.12, vol: 0.16, f: 1200, f2: 300 }); });
  bus.on('player:hurt', () => { tone({ f: 120, f2: 50, dur: 0.3, vol: 0.24, type: 'sawtooth' }); });
  bus.on('pickup', () => { tone({ f: 880, dur: 0.1, vol: 0.15, type: 'triangle' }); tone({ f: 1320, dur: 0.18, vol: 0.15, type: 'triangle', delay: 0.08 }); });
  bus.on('lightToggle', () => tone({ f: 600, dur: 0.04, vol: 0.1, type: 'square' }));
  bus.on('safe:enter', () => [523, 659, 784].forEach((f, i) => tone({ f, dur: 0.5, vol: 0.1, delay: i * 0.1 })));
  bus.on('heartbeat', ({ k }) => { const v = 0.16 + 0.22 * k; tone({ f: 60, f2: 40, dur: 0.15, vol: v }); tone({ f: 55, f2: 38, dur: 0.15, vol: v * 0.8, delay: 0.17 }); });
  bus.on('phase', ({ phase }) => { if (phase === 'night') { tone({ f: 80, f2: 55, dur: 1.6, vol: 0.16, type: 'sawtooth' }); } else tone({ f: 330, f2: 440, dur: 1.2, vol: 0.08, type: 'triangle' }); });
  bus.on('scream', () => { tone({ f: 500, f2: 1500, dur: 0.9, vol: 0.17, type: 'sawtooth' }); tone({ f: 520, f2: 1100, dur: 0.9, vol: 0.11, type: 'square', delay: 0.05 }); });
  bus.on('chaseStart', () => { for (let i = 0; i < 4; i++) tone({ f: 620, f2: 980, dur: 0.38, vol: 0.12, type: 'sawtooth', delay: i * 0.42 }); });
  bus.on('chaseUp', () => { for (let i = 0; i < 2; i++) tone({ f: 620, f2: 980, dur: 0.3, vol: 0.12, type: 'sawtooth', delay: i * 0.34 }); });
  bus.on('dead', () => { tone({ f: 200, f2: 30, dur: 1.4, vol: 0.26, type: 'sawtooth' }); });
  // ボス/護衛: 低い警告音と、味方がやられた時の下降音
  bus.on('story:spawn', ({ kind }) => { if (kind === 'boss') { tone({ f: 70, f2: 38, dur: 1.8, vol: 0.22, type: 'sawtooth' }); tone({ f: 140, f2: 60, dur: 1.4, vol: 0.12, type: 'square', delay: 0.1 }); } });
  bus.on('story:checkpoint', () => { tone({ f: 740, dur: 0.12, vol: 0.07, type: 'triangle' }); tone({ f: 988, dur: 0.2, vol: 0.07, type: 'triangle', delay: 0.1 }); });
}
