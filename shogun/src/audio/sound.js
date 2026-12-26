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
export const drum = (n = 3, vol = 0.5) => { for (let i = 0; i < n; i++) { tone('sine', 120, 45, i * 0.32, 0.34, vol); hiss(i * 0.32, 0.06, 500, 0.8, vol * 0.4); } };
let grain = null;
/** ざらざらした音（息・風・ぶつかり）を、決まった高さだけ通す */
function hiss(at, len, freq, q, vol, to = freq) {
  if (!ctx) return;
  if (!grain) { grain = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = grain; n.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.12, len * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(f).connect(g).connect(ctx.destination); n.start(t, Math.random()); n.stop(t + len);
}
/** 刃のぶつかる音 */
export const clang = (vol = 0.06) => { const f = 1800 + Math.random() * 2600; tone('triangle', f, f * 0.96, 0, 0.12 + Math.random() * 0.12, vol); tone('sine', f * 1.51, f * 1.5, 0, 0.09, vol * 0.6); };
/** ときの声（大勢の「おー」） */
export const cry = (vol = 0.16) => { for (let i = 0; i < 4; i++) { hiss(i * 0.05, 1.1 + Math.random() * 0.5, 420 + i * 60, 5, vol * 1.6, 560 + i * 40); hiss(i * 0.05, 1.1, 860 + i * 70, 7, vol, 940); } };
export const horn = () => { tone('sawtooth', 160, 230, 0, 1.4, 0.12); tone('sawtooth', 240, 340, 0.1, 1.3, 0.07); };
export const tap = () => tone('triangle', 520, 380, 0, 0.08, 0.12);
export const chime = () => { tone('triangle', 660, 660, 0, 0.18, 0.14); tone('triangle', 990, 990, 0.12, 0.3, 0.12); };
export const sad = () => tone('sine', 220, 110, 0, 1.6, 0.2);
