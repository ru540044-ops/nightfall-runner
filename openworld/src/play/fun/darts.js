// ダーツ: 指でなぞって（スティックでも）ねらい、手のゆれが小さい時に投げる。カウントアップと 301
import { aimFor, hitAt, spread, take301 } from './darts-rules.js';

const PRICE = 300, ROUNDS = { up: 5, 301: 10 };
export function createDarts(F) {
  const { X, P, ui, toys } = F, { G, sound } = X, aim = { u: 0, v: 0 }, sway = { u: 0, v: 0 }, fly = { u: 0, v: 0 }; let who = [], turn = 0, round = 0, mode = 'up', stage = '', t = 0, n = 0, clock = 0, stuck = [], sum = 0, from = 0, over = false;
  const B = () => F.plan.games.dart, me = () => who[turn], face = () => { ui.table([['', ...(mode === 'up' ? Array.from({ length: ROUNDS.up }, (_, i) => String(i + 1)) : ['3 投']), mode === 'up' ? '計' : '残り'], ...who.map((w) => [w.name, ...(mode === 'up' ? Array.from({ length: ROUNDS.up }, (_, i) => String(w.list[i] ?? '')) : [String(w.list[w.list.length - 1] ?? '')]), String(w.score)])], turn + 1); ui.info(`${me().name}　${round + 1} ラウンド・残り ${3 - n} 本`); };
  const begin = () => { stage = me().foe ? 'foe' : 'aim'; t = 0; n = 0; sum = 0; stuck = []; from = me().score; aim.u = aim.v = 0; face(); }, world = (u, v, d = 0) => { const [x, z] = B(); return F.at(x - d, 1.73 + v, z + u); };
  function fire(u, v) { fly.u = u; fly.v = v; stage = 'fly'; t = 0; if (!me().foe) G.me.play('punch', 0.5); }
  function land() {
    const w = me(), h = hitAt(fly.u, fly.v); sound.fun.thud(); stuck.push([fly.u, fly.v]); n++; let bust = false; if (mode === 'up') { sum += h.n; w.score += h.n; } else { const r = take301(w.score, h); w.score = r.left; sum += h.n; if (r.bust) { bust = true; w.score = from; } if (r.win) { over = true; } }
    ui.pop(over ? '上がり！！' : bust ? 'バースト…' : h.name, 1, h.mul > 2 || h.base === 25 ? '#ffe14a' : bust ? '#ff8a7a' : '#ffffff'); if (h.mul > 2 || h.base === 25) sound.blip(1); if (n >= 3 || bust || over) { w.list.push(sum); stage = 'pull'; t = 0; if (sum >= 100 && !bust) { sound.fun.cheer(0.7); ui.pop(`${sum} 点！！`, 1.4); } } else { stage = w.foe ? 'foe' : 'aim'; t = 0; } face();
  }
  function next() { if (over) return finish(); turn = (turn + 1) % who.length; if (turn === 0 && ++round >= ROUNDS[mode]) return finish(); begin(); }
  function finish() {
    stage = 'end'; const [a, b] = who, up = mode === 'up', win = !b ? 0 : up ? Math.sign(a.score - b.score) : Math.sign(b.score - a.score); if (win > 0 && b.id) P.pals.up(b.id, 4); const pts = up ? a.score : 301 - a.score;
    F.end({ key: up ? 'darts' : 'darts301', score: pts, shine: Math.min(1, pts / 400), mood: 10 + (win > 0 ? 6 : 0), again: S.ask, text: up ? `合計 ${a.score} 点。${b ? `${b.name}は ${b.score} 点。${win > 0 ? 'あなたの勝ちです！' : win < 0 ? 'おしい！' : '引き分けです。'}` : a.score > 250 ? 'すばらしい！' : ''}` : a.score === 0 ? '301 を、ちょうどで上がりました！' : `残り ${a.score}。${b ? `${b.name}は、残り ${b.score}。` : ''}${win > 0 ? 'あなたの勝ちです！' : ''}`, post: `ダーツ、${up ? `カウントアップ ${a.score} 点` : a.score ? `301 で残り ${a.score}` : '301 を上がり！'} 🎯 #スターボウル` });
  }
  const S = {
    get stage() { return stage; }, aim, get who() { return who; },
    ask() { const r = F.rival(), go = (m, f) => () => F.pay(PRICE, () => { mode = m; over = false; round = 0; turn = 0; const s = m === 'up' ? 0 : 301; who = [{ name: 'あなた', score: s, list: [] }, ...(f ? [{ ...r, score: s, list: [], foe: 1 }] : [])]; F.begin(S, m === 'up' ? 'カウントアップ' : '301', () => F.stop()); begin(); }); F.talk('ダーツ', 'なぞって、ねらいを動かします。輪が小さくなった時に投げると、よく当たります。', [{ t: `${r.name}と、カウントアップ`, note: P.$(PRICE), f: go('up', 1) }, { t: `${r.name}と、301`, note: P.$(PRICE), f: go('301', 1) }, { t: '一人で、カウントアップ', note: P.$(PRICE), f: go('up', 0) }, { t: 'やめる' }]); },
    near() { return stage === 'aim' ? { what: 'act', label: '投げる', f: () => fire(aim.u + sway.u, aim.v + sway.v) } : null; },
    step(dt) {
      if (!stage || stage === 'end') return; t += dt; clock += dt; const I = X.I, w = me(), k = 0.5 + 0.5 * Math.sin(clock * 2.1), r = 0.006 + k * 0.03; sway.u = Math.sin(clock * 3.3) * r; sway.v = Math.cos(clock * 2.57) * r;
      if (stage === 'aim') { aim.u = Math.max(-0.2, Math.min(0.2, aim.u + I.lookX * 0.12 + I.x * dt * 0.12)); aim.v = Math.max(-0.2, Math.min(0.2, aim.v - I.lookY * 0.12 + I.y * dt * 0.12)); if (I.take('jump') || I.take('hit')) S.near().f(); }
      if (stage === 'foe' && t > 0.9) { const [u, v] = aimFor(mode, w.score), [a, b] = spread(w.skill); fire(u + a, v + b); } if (stage === 'fly' && t > 0.3) land(); if (stage === 'pull' && t > 1.6) next(); if (stage === 'end' || !F.game) return;
      const [x, z] = B(); F.cam(x - 2.05, 1.76, z - 0.12, x, 1.71, z, [17.5, 17]); F.put(x - 2.5, z + 0.7, Math.PI / 2);
      stuck.forEach(([u, v], i) => { const o = world(u, v, 0.012); toys.put('s' + i, w.foe ? 'dart2' : 'dart', o[0], o[1], o[2], 0.12, Math.PI / 2, 0); }); if (stage === 'fly') { const q = Math.min(1, t / 0.3), o = world(fly.u * q, fly.v * q - 0.12 * (1 - q) + Math.sin(q * Math.PI) * 0.05, (1 - q) * 1.7 + 0.012); toys.put('fly', w.foe ? 'dart2' : 'dart', o[0], o[1], o[2], 0.12 - (1 - q) * 0.2, Math.PI / 2, 0); }
      if (stage === 'aim') { const o = world(aim.u + sway.u, aim.v + sway.v, 0.03); toys.put('ret', 'ret', o[0], o[1], o[2], 0, Math.PI / 2, 0, 0.55 + k * 1.2); toys.put('dot', 'dot', o[0], o[1], o[2]); }
    }, stop() { stage = ''; },
  }; return S;
}
