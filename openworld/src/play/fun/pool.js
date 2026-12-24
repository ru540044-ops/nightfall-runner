// ビリヤード: なぞって向きを決めて、強さを選んで打つ。一人の練習と、相手とのナインボール
import { TABLE, createTable, judge9, pickShot } from './pool-rules.js';

const PRICE = 500, POWER = [['弱く', 1.5], ['ふつう', 3], ['強く', 5.6]], Y = 0.79;
export function createPool(F) {
  const { X, P, ui, toys } = F, { G, sound } = X, T = createTable(); let who = [], turn = 0, stage = '', t = 0, ang = 0, pow = 1, shots = 0, solo = true, plan = null, high = false, cx = 0, cy = 0, cz = 0, low = 1;
  const C = () => F.plan.games.pool, w = () => who[turn], keys = () => ui.keys(w().foe ? [] : [...POWER.map(([n], i) => ({ t: n, on: pow === i, f: () => { pow = i; keys(); } })), { t: high ? '横から見る' : '上から見る', f: () => { high = !high; keys(); } }]);
  const face = (s = '') => { ui.table([['', '落とした玉'], ...who.map((q) => [q.name, q.got.join(' ') || '−'])], turn + 1); ui.info(s || (solo ? `${shots} 回目　残り ${T.left()} 個` : `${w().name}の番　ねらう玉: ${T.lowest()} 番`)); };
  /** いちばん小さい玉の方を向く */
  const look = () => { const c = T.balls[0], b = T.balls[T.lowest()]; if (b) ang = Math.atan2(b.x - c.x, -(b.z - c.z)); }, begin = () => { stage = w().foe ? 'foe' : 'aim'; t = 0; plan = null; look(); keys(); face(); };
  function fire(a, v) { ang = a; T.shoot(a, v); sound.fun.click(Math.min(1, v / 4)); stage = 'roll'; t = 0; shots++; if (!w().foe) G.me.play('punch', 0.5); }
  function rest() {
    const L = T.log; w().got.push(...L.in.filter((n) => n)); if (solo) { if (L.in.includes(0)) { T.spot(); ui.pop('白い玉が落ちました', 1.3, '#ff8a7a'); } else if (L.in.length) ui.pop(`${L.in.length} 個 入った！`, 1.2); if (!T.left()) return finish(1); return begin(); }
    const J = judge9(L, low); if (J.win) return finish(turn ? -1 : 1); if (J.back9) { T.back(9); w().got = w().got.filter((n) => n !== 9); } if (J.cue) T.spot(); if (J.foul) ui.pop(J.cue ? 'ファウル: 白い玉が落ちた' : 'ファウル: 順番ちがい', 1.6, '#ff8a7a'); else if (J.keep) { ui.pop('続けてどうぞ！', 1.1, '#7fe0b0'); return begin(); } turn = 1 - turn; begin();
  }
  function finish(r) { stage = 'end'; if (r > 0) sound.fun.cheer(); if (!solo && r > 0 && who[1].id) P.pals.up(who[1].id, 5); const pts = Math.max(5, Math.round(100 - (shots - 9) * 3)); F.end({ key: solo ? 'pool' : '', score: pts, shine: solo ? pts / 100 : r > 0 ? 0.9 : 0.3, mood: r > 0 ? 18 : 10, hours: 0.6, again: S.ask, text: solo ? `${shots} 回で、9 個ぜんぶ落としました！（${pts} 点）` : r > 0 ? `9 番を落として、${who[1].name}に勝ちました！` : `${who[1].name}が 9 番を落としました。また勝負しましょう。`, post: solo ? `ビリヤード、${shots} 回で全部落とした🎱 #スターボウル` : r > 0 ? `ナインボールで、${who[1].name}に勝ちました🎱 #スターボウル` : '' }); }
  const S = {
    table: T, get stage() { return stage; }, get ang() { return ang; }, set ang(v) { ang = v; }, get turn() { return turn; }, get solo() { return solo; },
    ask() { const r = F.rival(), go = (f) => () => F.pay(PRICE, () => { solo = !f; who = [{ name: 'あなた', got: [] }, ...(f ? [{ ...r, got: [], foe: 1 }] : [])]; turn = 0; shots = 0; pow = 2; high = false; T.rack(); F.begin(S, solo ? 'ビリヤード' : 'ナインボール', () => F.stop()); begin(); }); F.talk('ビリヤード', 'なぞって向きを決めて、強さを選びます。ナインボールは、番号の小さい玉から当てて、9 番を落とした人の勝ちです。', [{ t: `${r.name}と、ナインボール`, note: P.$(PRICE), f: go(1) }, { t: '一人で、全部落とす', note: P.$(PRICE), f: go(0) }, { t: 'やめる' }]); },
    near() { return stage === 'aim' ? { what: 'act', label: '打つ', f: () => { low = T.lowest(); fire(ang, POWER[pow][1] * (T.left() === 9 && pow === 2 ? 1.25 : 1)); } } : null; },
    step(dt) {
      if (!stage || stage === 'end') return; t += dt; const I = X.I, c = T.balls[0], [ox, oz] = C(); if (stage === 'aim') { ang += I.lookX * -0.35 + I.x * dt * 0.35; if (I.take('jump') || I.take('hit')) S.near().f(); }
      if (stage === 'foe') { if (!plan) { low = T.lowest(); plan = pickShot(T, w().skill); } const d = plan.ang - ang; ang += (d - Math.round(d / 6.28319) * 6.28319) * Math.min(1, dt * 3); if (t > 1.7) fire(plan.ang, plan.v); }
      if (stage === 'roll') { T.step(dt); for (const [k, v] of T.events()) if (k === 'hit') sound.fun.click(v); else if (k === 'rail') sound.fun.cushion(v); else sound.fun.pocket(); if (!T.live && t > 0.5) { stage = 'rest'; t = 0; } } else if (stage === 'rest' && t > 0.35) rest(); if (stage === 'end' || !F.game) return;
      const s = Math.sin(ang), k = -Math.cos(ang), low2 = stage === 'aim' || stage === 'foe', tall = innerHeight > innerWidth, gx = high || !low2 ? ox + 0.001 : ox + c.x - s * 1.15, gy = high || !low2 ? (tall ? 3.55 : 3.2) : 1.42, gz = high || !low2 ? oz + (tall ? 0.6 : 1.2) : oz + c.z - k * 1.15, q = Math.min(1, dt * (cx ? 7 : 999)); cx += (gx - cx) * q; cy += (gy - cy) * q; cz += (gz - cz) * q; S.tx = (S.tx ?? 0) + ((high || !low2 ? ox : ox + c.x + s * 0.7) - (S.tx ?? 0)) * q; S.tz = (S.tz ?? 0) + ((high || !low2 ? oz : oz + c.z + k * 0.7) - (S.tz ?? 0)) * q; F.cam(cx, cy, cz, S.tx, Y, S.tz, high || !low2 ? 47 : 50); F.put(ox + (high || !low2 ? 1.6 : c.x - s * 1.5), oz + (high || !low2 ? 1.2 : c.z - k * 1.5), Math.atan2(s, k));
      for (const b of T.balls) if (b.on) { const o = F.at(ox + b.x, Y + TABLE.R, oz + b.z); toys.put('b' + b.n, 'b' + b.n, o[0], o[1], o[2], b.a, b.dir, 0); }
      if (low2) { const pull = stage === 'foe' ? 0.05 + 0.1 * Math.max(0, Math.sin(t * 4)) : 0.05 + 0.02 * Math.sin(t * 3), o = F.at(ox + c.x - s * (TABLE.R + pull), Y + TABLE.R + 0.012, oz + c.z - k * (TABLE.R + pull)); toys.put('cue', 'cue', o[0], o[1], o[2], 0.055, Math.atan2(s, k), 0); }
      if (stage === 'aim') { const v = T.sight(ang), d = Math.hypot(v.x - c.x, v.z - c.z), o = F.at(ox + c.x, Y + TABLE.R, oz + c.z), g = F.at(ox + v.x, Y + TABLE.R, oz + v.z); toys.put('ln', 'line', o[0], o[1], o[2], 0, Math.atan2(s, k), 0, [1, 1, d]); toys.put('gh', 'ghost', g[0], g[1], g[2]); if (v.ball) { const e = F.at(ox + v.ball.x, Y + TABLE.R, oz + v.ball.z); toys.put('l2', 'line2', e[0], e[1], e[2], 0, Math.atan2(v.tx, v.tz), 0, [1, 1, 0.34]); } }
    }, stop() { stage = ''; cx = 0; S.tx = S.tz = undefined; },
  }; return S;
}
