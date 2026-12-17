// 動的オーディオ（外部音声ファイルなし）。昼/夜/追跡/UV 安全のステートに応じて、風・低音ドローン・心拍・安全地帯パッドをミックスする。
// 既存の効果音（ctx.destination 直結）もマスターを通すので、ミュートと音量は全体に効く。
import { mixTargets, heartPeriod } from './dyn-audio-mix.js';

export function createAudio({ tune, doc = document, ctor = globalThis.AudioContext || globalThis.webkitAudioContext }) {
  let ctx = null, master = null, L = null, beat = 0, hold = 0, last = null;

  function noiseBuffer(c) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function build(c) {
    const comp = c.createDynamicsCompressor(); master = c.createGain(); master.connect(comp); comp.connect(c.destination);
    const wind = c.createBufferSource(); wind.buffer = noiseBuffer(c); wind.loop = true;
    const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.Q.value = 0.7;
    const wg = c.createGain(); wg.gain.value = 0; wind.connect(wf); wf.connect(wg); wg.connect(master); wind.start();
    const df = c.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 150;
    const dg = c.createGain(); dg.gain.value = 0; df.connect(dg); dg.connect(master);
    const d1 = c.createOscillator(), d2 = c.createOscillator(); d1.type = 'sawtooth'; d2.type = 'triangle';
    d1.connect(df); d2.connect(df); d1.start(); d2.start();
    const pg = c.createGain(); pg.gain.value = 0; pg.connect(master);
    const pads = [261.63, 392, 523.25].map((f) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(pg); o.start(); return o; });
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.18; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(pg.gain); lfo.start();
    L = { wf, wg, d1, d2, dg, pg, pads };
  }
  const set = (p, v, tc = 0.6) => p.setTargetAtTime(v, ctx.currentTime, tc);
  function thump(vol) {   // 心拍: 低いサイン波の「ドクッ・ドクッ」
    for (const [off, f, g] of [[0, 56, 1], [0.16, 46, 0.7]]) {
      const t = ctx.currentTime + off, o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol * g, t + 0.015); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(a); a.connect(master); o.start(t); o.stop(t + 0.25);
    }
  }
  const applyMaster = () => { if (master) set(master.gain, tune.mute ? 0 : tune.vol, 0.05); };

  function init(c) {   // START 押下時に本体から呼ばれる（初回ユーザー操作の中）
    if (ctx || !c) return;
    ctx = c;
    build(c);
    const orig = AudioNode.prototype.connect;           // 既存の効果音もマスター経由にする
    AudioNode.prototype.connect = function (dest, ...r) { return orig.call(this, dest === ctx.destination && this.context === ctx && !this.__own ? master : dest, ...r); };
    master.__own = true;
    applyMaster();
    const wake = () => { if (ctx.state === 'suspended') ctx.resume(); };
    for (const ev of ['pointerdown', 'touchend', 'keydown']) doc.addEventListener(ev, wake, { passive: true });
  }
  return {
    init, applyMaster,
    get ready() { return !!ctx; }, get state() { return ctx ? ctx.state : 'none'; }, get level() { return master ? master.gain.value : 0; },
    last: () => last,
    tick(dt, st) {
      if (!ctx || !L) return;
      const m = last = mixTargets(st);
      set(L.wg.gain, m.wind); set(L.wf.frequency, m.windFreq, 1.2);
      set(L.dg.gain, m.drone); set(L.d1.frequency, m.droneFreq, 1); set(L.d2.frequency, m.droneFreq * 1.012, 1);
      set(L.pg.gain, m.pad, 1.2);
      if (ctx.state !== 'running' || tune.mute || !m.heart) { beat = 0; return; }
      if ((beat -= dt) <= 0) { beat = heartPeriod(m.heartBpm); thump(m.heart * 0.9); }
    },
  };
}
