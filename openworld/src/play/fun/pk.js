// スタジアムの PK（5 本）: 横 → 高さ の順に止めて、ける。キーパーは左右のどちらかへ飛ぶ
import { ALWAYS } from '../../world/always.js';
import { GOAL } from '../../world/fun/stadium.js';
import { BALL, FAR, SAY, SHOTS, SWING, after, aimAt, ballAt, guess, judge, kick, powerAt } from './pk-rules.js';

const PRICE = 500, OPEN = [9, 22], LAWN = 0.2;   // LAWN = 芝の高さ
export function createPk(F) {
  const { X, P, ui, toys } = F, { G, sound, hud, clock } = X, B = { x: 0, y: BALL, z: 0, vx: 0, vy: 0, vz: 0 }, O = [0, 0, 0], K = { kind: 'sporty', x: 0, y: 0, z: 0, yaw: 0, clip: 'idle', t: 0, from: null, fromT: 0, blend: 1, size: 1.04, skin: 1, top: [0.75, 0.55, 0.05], low: [0.04, 0.05, 0.08], hair: null, lean: 0 };
  let stage = '', t = 0, shot = 0, goals = 0, list = [], ax = 0, pw = 0, q = null, gx = 0, res = '', spin = 0, hum = 0;
  const near = (m) => G.land.id === 'jp' && Math.hypot(m.x - GOAL.x, m.z - GOAL.spot) < 7, face = () => ui.table([['PK', ...Array.from({ length: SHOTS }, (_, i) => String(i + 1)), '計'], ['あなた', ...Array.from({ length: SHOTS }, (_, i) => (list[i] === undefined ? '' : list[i] ? '○' : '×')), String(goals)]], 1);
  const pose = (clip) => F.play(K, clip), act = (label, f) => ({ what: 'act', label, f }), move = () => { const m = G.me; m.x = GOAL.x + 0.34; m.z = GOAL.spot + 2.2; m.y = LAWN; m.vx = m.vz = 0; m.speed = 0; m.yaw = Math.PI; m.act = null; };
  function ready() { stage = 'aim'; t = Math.random() * 3; q = null; res = ''; Object.assign(B, { x: 0, y: BALL, z: 0, vx: 0, vy: 0, vz: 0 }); K.x = GOAL.x; K.y = LAWN; K.z = GOAL.z + 0.35; K.yaw = 0; K.lean = 0; pose('idle'); move(); face(); ui.info(`${shot + 1} 本目`); ui.bar(-1); }
  function finish() { stage = 'end'; F.end({ who: 'みなとスタジアム', place: 'みなとスタジアム', mood: 10 + goals * 3, hours: 0.3, hungry: 5, shine: goals / SHOTS, again: A.ask, key: 'pk', unit: ' 本', score: goals, text: `${SHOTS} 本中 ${goals} 本、決めました。${goals === SHOTS ? '全部ゴール！ スタジアムが、わき上がっています！' : goals >= 3 ? 'お見事です！' : 'キーパーに、読まれていたようです。'}`, post: `みなとスタジアムで PK、${SHOTS} 本中 ${goals} 本ゴール⚽` }); }
  const A = {
    get stage() { return stage; }, get goals() { return goals; }, set aim(v) { ax = v; }, get ball() { return B; },
    door(m) { return !F.game && near(m) && m.y < 2 ? act('PK をする', A.ask) : null; },
    ask() { if (P.cops.level > 0) return hud.say('警察に追われている間は、できません。', 3); if (!ALWAYS.on && (clock.hour < OPEN[0] || clock.hour >= OPEN[1])) return hud.say('ピッチが使えるのは、9 時から 22 時までです。', 3.5); F.talk('みなとスタジアム', `PK を ${SHOTS} 本。左右の印と、高さの棒を、ボタンで止めます。強すぎると、上へ外れます。`, [{ t: 'ける', note: P.$(PRICE), f: () => F.pay(PRICE, () => { shot = goals = 0; list = []; F.begin(A, 'PK', () => { F.stop(); hud.say('PK を、途中で終わりました。', 2.5); }); ready(); }) }, { t: 'やめる' }]); },
    near() { return stage === 'aim' ? act('向きを決める', () => { ax = aimAt(t, shot); stage = 'power'; t = 0; }) : stage === 'power' ? act('ける！', () => { pw = powerAt(t, shot); stage = 'run'; t = 0; ui.bar(-1); G.me.play('kick', 0.7); }) : null; },
    step(dt) {
      if (!stage || stage === 'end') return; t += dt; K.t += dt; if (K.blend < 1) K.blend = Math.min(1, K.blend + dt * 8); const I = X.I; if (I.take('jump') || I.take('hit')) A.near()?.f(); const m = G.me, u = GOAL.x, v = GOAL.spot; if ((hum -= dt) < 0) { hum = 3; sound.fun.cheer?.(0.12); }
      if (stage === 'aim') ax = aimAt(t, shot); if (stage === 'power') ui.bar(powerAt(t, shot), 0.72);
      if (stage === 'aim' || stage === 'power') { K.x = u + Math.sin(K.t * 1.9) * 0.5; } if (stage === 'run') { m.z = v + 2.2 - Math.min(1, t / SWING) * 1.5; m.x = u + 0.34 - Math.min(1, t / SWING) * 0.1; m.vx = m.vz = 0; if (t >= SWING) { q = kick(ax, pw); gx = guess(q, shot); res = judge(q, gx); stage = 'fly'; t = 0; sound.fun.thud(); pose('hands'); } }
      if (stage === 'fly') {
        ballAt(q, t, O); B.x = O[0]; B.y = O[1]; B.z = -O[2]; spin += dt * 16; const k = Math.min(1, t / (q.T * 0.96)), s = Math.sign(gx); K.x = u + gx * k * (1 - 0.35 * Math.min(1, Math.abs(gx))) ; K.lean = Math.abs(gx) > 0.5 ? -s * Math.min(1.25, Math.abs(gx) * 0.62) * k : 0; K.y = LAWN + Math.sin(k * 2.6) * 0.32 * Math.min(1, Math.abs(gx));
        if (t >= q.T) { shot++; const win = res === 'goal'; list.push(win ? 1 : 0); if (win) goals++; face(); ui.pop(SAY[res], 1.7, win ? '#ffe14a' : '#ffffff'); if (win) { sound.fun.cheer(); m.play('wave', 1.6); } else sound.fun.thud(); const T = q.T; B.vx = q.x / T; B.vz = -FAR / T; B.vy = 0; if (res === 'save') { B.vx = Math.sign(q.x || 1) * 3.2; B.vz = 3.4; B.vy = 2.2; } if (res === 'post') { B.vx *= -0.35; B.vz *= -0.4; B.vy = 1; } stage = 'after'; t = 0; }
      } else if (stage === 'after') { after(B, res, dt); K.y = Math.max(LAWN + 0.05, K.y - dt * 1.4); if (t > 1.9) return shot >= SHOTS ? finish() : ready(); }
      const f = (G.cam.fix ||= {}), tall = innerHeight > innerWidth; f.x = u - 0.7; f.y = 1.95; f.z = v + (tall ? 6.6 : 5.2); f.tx = u; f.ty = 1.15; f.tz = v - FAR; f.fov = tall ? 62 : 44;
      toys.begin(); toys.put('ball', 'soccer', u + B.x, LAWN + B.y, v + B.z, -spin, 0, 0); if (stage === 'aim' || stage === 'power') toys.put('aim', 'aimring', u + ax, stage === 'power' ? 0.2 + Math.max(0, powerAt(t, shot) - 0.18) * 3 : 1.2, GOAL.z + 0.02); toys.end();
    },
    people(people, D) { if (stage) people.add(K, D(K), K.from); }, stop() { stage = ''; ui.bar(-1); },
  };
  return A;
}
export const PK_TOYS = {
  soccer: (K) => { K.l(0, -0.11, 0, [[0.0005, 0], [0.055, 0.015], [0.095, 0.055], [0.11, 0.11], [0.095, 0.165], [0.055, 0.205], [0.0005, 0.22]], 0xf6f6f2, 'gloss', 16); for (let k = 0; k < 6; k++) { const a = (k / 5) * 6.2832, y = k < 5 ? (k % 2 ? 0.05 : -0.05) : 0.1, r = k < 5 ? 0.098 : 0; K.b(Math.cos(a) * r, y - 0.022, Math.sin(a) * r, 0.05, 0.044, 0.05, 0x16181c, 'gloss', [0, -a, 0]); } },
  aimring: (K) => K.t(Array.from({ length: 25 }, (_, k) => [Math.cos((k / 24) * 6.2832) * 0.34, Math.sin((k / 24) * 6.2832) * 0.34, 0]), 0.035, 0xffe14a, 'glow', 6),
};
