// バッティングセンター: 球の速さを選んで 10 球。ベースの上に来た時に押す。早いと左、おそいと右へ飛ぶ
import { LAG, PITCH, RUN, flightOf, pointsOf, swing } from './batting-rules.js';

const PRICE = 400, BALLS = 10, G0 = 9.8;
export function createBatting(F) {
  const { X, P, ui, toys } = F, { G, sound } = X; let kmh = 110, n = 0, stage = '', t = 0, sum = 0, runs = 0, best = 0, list = [], sw = -1, res = null, wild = 0, ball = null, wait = 1.6;
  const B = () => F.plan.games.bat, face = () => { ui.table([['', ...Array.from({ length: BALLS }, (_, i) => String(i + 1))], ['点', ...Array.from({ length: BALLS }, (_, i) => String(list[i] ?? ''))]]); ui.info(`${kmh} キロ　${Math.min(BALLS, n + 1)} 球目　${sum} 点${best ? `　最長 ${Math.round(best)} m` : ''}`); };
  const pitch = () => { stage = 'wind'; t = 0; res = null; sw = -1; ball = null; wild = (Math.random() - 0.5) * 0.18; wait = 1.1 + Math.random() * 0.7; face(); };
  function finish() { stage = 'end'; F.end({ key: 'bat' + kmh, score: sum, shine: sum / 60, mood: 12 + runs * 2, hungry: 7, hours: 0.2, again: S.ask, text: `${kmh} キロで ${sum} 点。${runs ? `ホームラン ${runs} 本！` : best > 75 ? 'いい当たりがありました。' : '次は、もっと飛ばしましょう。'}${best ? ` いちばん飛んだのは ${Math.round(best)} m です。` : ''}`, post: `${kmh} キロで${runs ? `ホームラン ${runs} 本！` : `${sum} 点`}⚾ #かっとばしセンター` }); }
  const S = {
    arm: 'bat',
    get stage() { return stage; }, get kmh() { return kmh; }, get t() { return t; }, get wait() { return wait; },
    ask() { F.talk('かっとばしセンター', '10 球です。どの速さにする？', [...PITCH.map(([name, v, sub]) => ({ t: `${name}（${sub}）`, note: P.$(PRICE), f: () => F.pay(PRICE, () => { kmh = v; n = sum = runs = best = 0; list = []; F.begin(S, 'バッティング', () => F.stop()); pitch(); }) })), { t: 'やめる' }]); },
    swing() { if (sw < 0 && (stage === 'wind' || stage === 'fly')) { sw = 0; sound.fun.whoosh(); G.me.play('batswing', 0.75); } },
    near() { return stage === 'wind' || stage === 'fly' ? { what: 'act', label: 'ふる', f: S.swing } : null; },
    step(dt) {
      if (!stage || stage === 'end') return; const I = X.I, T = flightOf(kmh); if (I.take('jump') || I.take('hit')) S.swing(); t += dt; if (sw >= 0) sw += dt; if (stage === 'wind' && t > wait) { stage = 'fly'; t = 0; sound.fun.click(0.8); }
      if (stage === 'fly') {
        const need = sw >= 0 ? t - sw + LAG : null; if (!res && need !== null && sw >= LAG) { res = swing(need - T, kmh); if (!res.hit && t < T + 0.1) res.late = 1; } const z = RUN * (1 - t / T); ball = { x: wild * (t / T) + 0.42 * (1 - t / T), y: 1.5 - 0.6 * (t / T) - 0.28 * (t / T) ** 2 + 0.15, z };
        if (res?.hit && t >= T - 0.02) { stage = 'hit'; t = 0; const a = (res.deg * Math.PI) / 180, u = (res.up * Math.PI) / 180; ball = { x: 0, y: 1, z: 0.3, vx: Math.sin(a) * Math.cos(u) * res.v, vy: Math.sin(u) * res.v, vz: Math.cos(a) * Math.cos(u) * res.v }; sound.fun.bat(Math.min(1, res.dist / 100)); score(); } else if (t > T * 1.12) { stage = 'miss'; t = 0; sound.fun.net(); if (!res) res = { hit: false, name: '見のがし' }; score(); }
      } else if (stage === 'hit') { ball.vy -= G0 * dt; ball.x += ball.vx * dt; ball.y = Math.max(0.05, ball.y + ball.vy * dt); ball.z += ball.vz * dt; if (Math.abs(ball.x) > 4.1 || ball.z > 20.2 || ball.y > 6) { if (ball.vz) sound.fun.net(); ball.vx = ball.vz = 0; ball.x = Math.max(-4.1, Math.min(4.1, ball.x)); ball.z = Math.min(20.2, ball.z); ball.y = Math.min(6, ball.y); } if (t > 1.9) next(); } else if (stage === 'miss' && t > 1.3) next(); if (stage === 'end' || !F.game) return;
      const [bx, bz] = B(), tall = innerHeight > innerWidth ? 0.7 : 0, look = stage === 'hit' ? Math.min(1, t * 4) : 0; F.cam(bx + 0.62, 1.66, bz + 2.3 + tall, bx + 0.1 + (ball && look ? ball.x * 0.35 * look : 0), 1.25 + (ball && look ? Math.min(2.4, ball.y * 0.4) * look : 0), bz - 9, 52); F.put(bx - 0.72, bz + 0.35, Math.PI * 0.8); if (!G.me.act) G.me.play('batter', 1e6);
      if (ball && !(stage === 'miss' && t > 0.05)) { const o = F.at(bx + ball.x, ball.y, bz - ball.z); toys.put('ball', 'baseball', o[0], o[1], o[2], t * 20, 0, 0); }
    }, stop() { stage = ''; },
  };
  function score() { const p = pointsOf(res); list.push(p); sum += p; best = Math.max(best, res.dist || 0); const home = res.dist >= 105; if (home) { runs++; sound.fun.bell(); sound.fun.cheer(); G.me.play('wave', 1.6); } ui.pop(res.dist > 20 && !res.foul ? `${res.name} ${Math.round(res.dist)} m` : res.name, 1.3, home ? '#ffe14a' : res.hit && !res.foul ? '#ffffff' : '#ff8a7a'); face(); }
  function next() { n++; if (n >= BALLS) finish(); else pitch(); } return S;
}
