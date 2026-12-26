// 生成音: 太鼓・法螺貝・合図。最初に触った時に鳴らせるようにする
let ctx = null;
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC();
  if (ctx.state !== 'running') ctx.resume();
}
function tone(type, from, to, at, len, vol) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + len);
}
export const drum = (n = 3) => { for (let i = 0; i < n; i++) tone('sine', 120, 45, i * 0.32, 0.3, 0.5); };
export const horn = () => { tone('sawtooth', 160, 230, 0, 1.4, 0.12); tone('sawtooth', 240, 340, 0.1, 1.3, 0.07); };
export const tap = () => tone('triangle', 520, 380, 0, 0.08, 0.12);
export const chime = () => { tone('triangle', 660, 660, 0, 0.18, 0.14); tone('triangle', 990, 990, 0.12, 0.3, 0.12); };
export const sad = () => tone('sine', 220, 110, 0, 1.6, 0.2);
