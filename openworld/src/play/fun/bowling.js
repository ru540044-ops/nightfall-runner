// ボウリング: 立つ所をスティックで決めて、揺れる矢印を見て投げる。曲げる向きも選べる。相手と勝負もできる
import { LANE, createLane, praise, score, turnOf } from './bowling-rules.js';

const PRICE = 600, BENDS = [['左に曲げる', -0.75], ['まっすぐ', 0], ['右に曲げる', 0.75]];
export function createBowling(F) {
  const { X, P, ui, toys } = F, { G, sound } = X, L = createLane(), S0 = Math.sin, up = 0.014; let who = [], turn = 0, frames = 5, stage = '', t = 0, x = 0, swing = 0, bend = 1, foe = null, moved = 0, hitAt = 0, camZ = 0, skip = false;
  const lane = () => F.plan.games.lane, Z = (z) => lane()[1] - z, face = () => { ui.table([['', ...Array.from({ length: frames }, (_, i) => [String(i + 1), '']), ['', '計']], ...who.map((w) => { const s = score(w.rolls, frames); return [w.name, ...s.rows.map((r) => [r.rolls.join(' '), r.sum ?? '']), ['', s.total]]; })], turn + 1); };
  const keys = () => ui.keys(who[turn].foe ? [{ t: '早送り', on: skip, f: () => { skip = !skip; keys(); } }] : BENDS.map(([n], i) => ({ t: n, on: bend === i, f: () => { bend = i; keys(); } }))), aim = () => S0(swing * 1.9) * 0.046;
  function next() {
    // 1 フレーム終わったら、相手と交代。2 人とも投げ終わったら、おしまい
    let me = turnOf(who[turn].rolls, frames); if (!me || (me.ball === 0 && moved)) { const other = who.findIndex((w, i) => i !== turn && turnOf(w.rolls, frames)); if (other >= 0) { turn = other; me = turnOf(who[turn].rolls, frames); } else if (!me) return finish(); } moved = 0; L.rack(me.fresh); stage = who[turn].foe ? 'foe' : 'aim'; t = 0; x = who[turn].foe ? 0 : x; camZ = 0; hitAt = 0; face(); keys(); const w = who[turn]; ui.info(`${w.name}　${me.frame + 1} フレーム・${me.ball + 1} 投目`); foe = w.foe;
  }
  function roll(o) { stage = 'roll'; t = 0; hitAt = 0; L.roll(o); sound.fun.roll(2.3); if (!foe) G.me.play('punch', 0.7); }
  function count() {
    const w = who[turn], T = turnOf(w.rolls, frames), up0 = T.fresh ? 10 : w.stand, now = L.standing(), n = up0 - now, spare = !T.fresh && now === 0, all = T.fresh && now === 0; w.rolls.push(n); w.stand = now; moved = 1; if (all) w.hot = (w.hot || 0) + 1; else if (T.fresh) w.hot = 0; ui.pop(all ? (w.hot > 2 ? 'ターキー！！！' : w.hot > 1 ? 'ダブル！！' : 'ストライク！！') : spare ? 'スペア！' : praise(n), 1.5, all ? '#ffe14a' : spare ? '#7fe0b0' : '#ffffff'); if (all || spare) sound.fun.cheer(); else sound.blip(n > 5 ? 1 : 0); if ((all || spare) && !w.foe) G.me.play('wave', 1.6); stage = 'count'; t = 0; face();
  }
  function finish() {
    stage = 'end'; const s = who.map((w) => score(w.rolls, frames).total), full = frames * 30, you = s[0], win = who.length > 1 ? Math.sign(you - s[1]) : 0; if (win > 0 && who[1].id) P.pals.up(who[1].id, 4);
    F.end({ key: 'bowl' + frames, score: you, shine: you / full, mood: 12 + (win > 0 ? 8 : 0), hours: frames * 0.09, again: S.ask, text: `${you} 点でした。${who.length > 1 ? `${who[1].name}は ${s[1]} 点。${win > 0 ? 'あなたの勝ちです！' : win < 0 ? 'おしい！ 次は勝ちましょう。' : '引き分けです。'}` : you > full * 0.6 ? 'すばらしい腕前です！' : 'またどうぞ。'}`, post: `ボウリング、${you} 点！${win > 0 ? ' 勝ちました✌' : ''} #スターボウル` });
  }
  const S = {
    get stage() { return stage; }, lane: L, get who() { return who; },
    ask() { const r = F.rival(), go = (n, f) => () => F.pay(PRICE * (f ? 2 : 1), () => { frames = n; who = [{ name: 'あなた', rolls: [] }, ...(f ? [{ ...r, rolls: [], foe: 1 }] : [])]; turn = 0; moved = 0; x = 0; bend = 1; skip = false; F.begin(S, 'ボウリング', () => F.stop()); next(); }); F.talk('スターボウル', '1 ゲーム、どうですか？ くつの貸し出しも入っています。', [{ t: `${r.name}と勝負（5 フレーム）`, note: P.$(PRICE * 2), f: go(5, 1) }, { t: '一人で 5 フレーム', note: P.$(PRICE), f: go(5, 0) }, { t: '一人で 10 フレーム', note: P.$(PRICE), f: go(10, 0) }, { t: 'やめる' }]); },
    near() { return stage === 'aim' ? { what: 'act', label: '投げる', f: () => roll({ x, aim: aim(), speed: 7.8, hook: BENDS[bend][1] }) } : null; },
    step(dt) {
      if (!stage || stage === 'end') return; t += dt; const [lx, lz] = lane(), I = X.I, B = L.ball, k = foe && skip ? 3 : 1; if (stage === 'aim') { x = Math.max(-0.45, Math.min(0.45, x + I.x * dt * 0.5)); swing += dt; if (I.take('jump') || I.take('hit')) S.near().f(); }
      if (stage === 'foe' && t > (skip ? 0.3 : 1.2)) { const e = (1 - foe_()) * 0.03; roll({ x: 0.08 + (Math.random() - 0.5) * e * 4, aim: (Math.random() - 0.5) * e, speed: 7.8, hook: 0 }); }
      if (stage === 'roll') { let v = 0; for (let i = 0; i < k; i++) v = Math.max(v, L.step(dt)); if (v > 1 && t - hitAt > 0.05) { hitAt = t; sound.fun.pins(Math.min(1, v / 7)); } if (!L.on) count(); } else if (stage === 'count' && t > 1.7 / k) next(); if (stage === 'end' || !F.game) return;
      // 見る所: 投げる前は後ろから。投げたら玉を追って、ピンの手前で止まる
      const go = stage === 'roll' || stage === 'count' ? Math.min(LANE.L - 4.4, Math.max(0, B.z - 1.6)) : 0; camZ += (go - camZ) * Math.min(1, dt * 6); const q = camZ / LANE.L, wide = innerHeight > innerWidth ? 1.2 : 0; F.cam(lx + x * 0.6 * (1 - q), 1.75 - q * 0.5, Z(camZ - 3.1 - wide), lx, 0.35 + q * 0.05, Z(LANE.L * (0.55 + q * 0.5)), 44); F.put(lx + (stage === 'aim' || stage === 'foe' || camZ < 2 ? x - 0.34 : -0.8), lz + (camZ < 2 ? 0.75 : 2.4), Math.PI);
      if (stage === 'aim') { const o = F.at(lx + x, up + 0.006, lz); toys.put('aim', 'aim', o[0], o[1], o[2], 0, Math.PI - aim(), 0); } if (stage === 'aim' || stage === 'foe') { const o = F.at(lx + x, 0.92, lz + 0.3); toys.put('ball', foe ? 'bball2' : 'bball', o[0], o[1], o[2]); } else if (B.y > -0.4) { const o = F.at(lx + B.x, up + B.y, Z(B.z)); toys.put('ball', foe ? 'bball2' : 'bball', o[0], o[1], o[2], -B.spin); }
      for (let i = 0; i < 10; i++) { const p = L.pins[i]; if (p.out && !p.down) continue; if (p.down && (p.t > 2.4 || p.z > LANE.L + 1.35 + (i % 3) * 0.1)) continue; const a = p.down ? Math.min(1.53, p.t * 7) : 0, hop = p.down ? Math.max(0, S0(Math.min(1, p.t * 2.4) * Math.PI)) * 0.13 : 0, o = F.at(lx + p.x, up + (a > 0 ? 0.058 * S0(a) : 0) + hop, Z(p.z)); toys.put('p' + i, 'pin', o[0], o[1], o[2], a, Math.PI - p.dir, 0); }
    }, stop() { stage = ''; },
  }, foe_ = () => who[turn].skill ?? 0.5; return S;
}
