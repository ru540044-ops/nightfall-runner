// 夜の忍び込み: 閉店した高級店と、カジノの裏の金庫（カードキー → 光の線 → 金庫）
import { BRANDS } from '../../world/shop/brands.js';
import { SHOPS } from '../../world/shop/plans.js';
import { BACKROOM, shopLasers, withLasers } from '../../world/raid/plans.js';
import { vaultTake } from './table.js';

const act = (label, f) => ({ what: 'act', label, f }), KEEPER = [23, 17.6], DOOR = [22.9, 15.6];
export function createNight(X, P) {
  const { G, save, hud, gauge, sound } = X; let card = false, open = false; const beat = (k) => sound.blip(k ? 1 : 0);
  const S = {
    get card() { return card; }, set card(v) { card = v; },
    /** 閉まっている高級店の前 */
    door(m) {
      const d = P.store.door(m); if (!d || BRANDS[d.id].rank !== 'lux' || P.store.open(d.id) || !save.heist.pick) return null; const n = BRANDS[d.id].name;
      return act(`${n}の裏口を開ける`, () => { const no = P.raids.no('sneak') || P.heist.shut(d); if (no) return hud.say(no, 4); P.raids.confirm(n, '赤い光の線にふれると、警報が鳴ります。消えた時に、通りぬけましょう。', () => S.shop(d)); });
    },
    shop(d) { const Q = { ...SHOPS[d.id], shop: 1 }, L = shopLasers(Q); P.raids.sneak.open({ kind: 'sneak', name: BRANDS[d.id].name, sub: '閉店後', plan: withLasers(Q, L), at: d, yaw: d.yaw, lit: 0.26, lasers: L, t: { kind: d.id, shop: 1 }, hi: '赤い光が消えている間に、進みましょう。', near: (m) => { const q = P.raids.sneak.pick(m, Q.sell); return q ? P.heist.grab(q[0], q[1] + q[2]) : null; } }); },
    /** カジノの中。O = 部屋の角 */
    casino(m, O) {
      const d = ([x, z]) => Math.hypot(O[0] + x - m.x, O[2] + z - m.z); if (d(DOOR) < 1.3) return act('関係者の扉', S.back); if (!card && d(KEEPER) < 1.7) return act('カードキーをすり取る', S.steal); return null;
    },
    steal() {
      const no = P.raids.no('vault'); if (no) return hud.say(no, 4); P.raids.confirm('カジノの警備員', '腰に、裏の金庫室のカードキーを下げています。気づかれないように、すり取りますか？', () => { const e = P.raids.edge('vault'); P.raids.use('vault'); gauge.start({ title: '気づかれないように…', times: 3, wide: 0.2 + e.wide, speed: 0.8, beat, done: (n) => { if (P.fun.id !== 'casino') return; if (n >= 2) { card = true; return hud.say('カードキーを手に入れました。奥の「関係者の扉」へ。', 4.5); } P.cops.report(1, 8); hud.say('「おい、何をしている！」 気づかれました。外へ逃げましょう！', 4); } }); });
    },
    back() {
      const no = P.raids.no('vault'); if (no) return hud.say(no, 4); if (!card) return hud.say('カードキーが必要です。近くの警備員が、持っているようです。', 4); card = false; open = false; const p = P.rooms.out, L = BACKROOM.lasers;
      P.raids.sneak.open({ kind: 'vault', name: 'カジノの裏の通路', sub: '関係者以外 立入禁止', plan: withLasers(BACKROOM, L), at: { x: p[0], z: p[2] }, stay: 1, lit: 0.42, lasers: L, guards: BACKROOM.guards, hi: '光の線をぬけて、奥の金庫へ。見回りが 1 人います。', near: (m) => (!open && P.raids.sneak.pick(m, [['', ...BACKROOM.safe]], 1.7) ? act('大きな金庫を開ける', S.vault) : null) });
    },
    vault() { const e = P.raids.edge('vault'); G.me.play('aim', 60); gauge.start({ title: '金庫の番号を合わせる', times: 6, wide: 0.18 + e.wide, speed: 0.75, beat, done: (n) => { G.me.act = null; const K = P.raids.sneak; if (!K.on) return; const v = vaultTake(n, 6); if (n < 6) K.trip('金庫の警報が鳴りました！ 急いで逃げましょう！', 10); if (!v) return n < 6 ? undefined : hud.say('開きませんでした。', 2); open = true; P.heist.cash(v); P.market.event('bank', -0.03, 'カジノの金庫破りで、警備に不安の声'); } }); },
  }; return S;
}
