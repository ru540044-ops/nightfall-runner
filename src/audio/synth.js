// Web Audio 生成音の最小ヘルパ。最初のユーザー操作で initAudio() を呼ぶ（iOS 対応）
import { settings } from '../core/settings.js';
let ctx = null, master = null, sfxBus = null, ambBus = null, noiseBuf = null;
const MASTER = 0.55;
export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master); ambBus = ctx.createGain(); ambBus.connect(master); applySettings();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export const audioReady = () => !!ctx;
// 設定（音量・環境音量）を反映。master=全体 / ambBus=環境音（風・遠吠え）
export function applySettings() {
  if (!master) return;
  master.gain.value = MASTER * settings.get('volume'); ambBus.gain.value = settings.get('ambience');
}
export const audio = () => (ctx ? { ctx, noiseBuf, ambBus, sfxBus } : null);
export function tone({ f = 440, f2 = f, dur = 0.1, type = 'sine', vol = 0.2, delay = 0, a = 0.005 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
export function noise({ dur = 0.2, vol = 0.2, delay = 0, type = 'lowpass', f = 1000, f2 = f, q = 1 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t); flt.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(flt); flt.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
