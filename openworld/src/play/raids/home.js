// 豪邸の空き巣: その日だけ留守の家へ。家の人が帰る前に、部屋を探して金庫を開ける。走ると音がして、早く帰ってくる
import { TONES } from '../../world/home/plans.js';
import { planOf } from '../../world/home/build.js';
import { SEARCH } from '../../world/raid/plans.js';
import { emptyHomes } from '../../world/raid/sites.js';
import { bagRoom, goodOf, hotCount } from '../heist-rules.js';
import { HOME_SEC, NOISE, lootOf, safeTake } from './table.js';

const act = (label, f) => ({ what: 'act', label, f });
export function createBurglary(X, P) {
  const { G, save, hud, gauge, sound, clock } = X; let L = [], key = '', left = 0, loot = [], seen = new Set(), code = false, warn = 0;
  const S = {
    get spots() { S.lay(); return L; }, get left() { return left; }, lay() { const k = G.land.id + clock.day; if (k !== key) { key = k; L = emptyHomes(G.land, clock.day); } },
    near(m) { if (m.y > 3) return null; S.lay(); const q = L.find((s) => Math.hypot(s.x - m.x, s.z - m.z) < 2.6); return q ? act('留守の家に忍びこむ', () => { const no = P.raids.no('home'); if (no) return hud.say(no, 4); P.raids.confirm('留守の豪邸', `家の人が帰るまで、約 ${HOME_SEC} 秒です。走ると音がして、早く帰ってきます。`, () => S.enter(q)); }) : null; },
    enter(q) {
      const Q = planOf(q.plan), F = SEARCH[q.plan]; loot = lootOf(F.find.length); seen = new Set(); code = false; warn = 0; left = HOME_SEC;
      P.raids.sneak.open({ kind: 'home', name: '留守の豪邸', sub: '静かに…', plan: Q, tone: { ...Q.tone, ...TONES[q.tone][1] }, at: q, yaw: q.yaw, lit: 0.34, note: 1, hi: '引き出しや棚を探しましょう。どこかに、金庫の番号のメモがあります。', step: S.step, near: (m) => S.search(m, F) });
    },
    search(m, F) {
      if (gauge.open) return null; const K = P.raids.sneak, i = F.find.findIndex((f, k) => !seen.has(k) && K.pick(m, [f], 1.15)); if (i >= 0) return act(`${F.find[i][0]}を探す`, () => { G.me.play('aim', 1.4); gauge.start({ title: `${F.find[i][0]}を探す`, times: 1, wide: 0.42, speed: 0.9, rest: 0.15, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => { if (!K.on) return; if (!n) { left -= 4; return hud.say('ガタッ…！ 音を立ててしまいました。', 2); } seen.add(i); S.found(loot[i]); } }); });
      if (!seen.has('safe') && K.pick(m, [F.safe], 1.2)) return act(code ? '金庫を開ける（番号のメモあり）' : '金庫を開ける', () => { const e = P.raids.edge('home'); G.me.play('aim', 60); gauge.start({ title: '金庫の番号を合わせる', times: 3, wide: (code ? 0.36 : 0.14) + e.wide, speed: 0.75, beat: (k) => sound.blip(k ? 1 : 0), done: (n) => { G.me.act = null; if (!K.on) return; const v = safeTake(n, 3); if (!v) return hud.say(code ? '番号が合いませんでした。もう一度！' : '開きません。部屋のどこかに、番号のメモがあるはずです。', 3); seen.add('safe'); hud.say(`金庫から ${P.$(P.heist.take('home', v))}！ 帰ってくる前に出ましょう。`, 4); } }); }); return null;
    },
    found([k, v]) { const h = save.heist; if (k === 'code') { code = true; sound.blip(1); return hud.say('金庫の番号のメモを見つけました！', 3.5); } if (k === 'cash') return hud.say(`現金 ${P.$(P.heist.take('home', v))} を見つけました。`, 3); if (k === 'none') return hud.say('何もありませんでした。', 2); if (hotCount(h) >= bagRoom(h)) return hud.say('かばんが、いっぱいです。', 2.5); h.hot[v] = (h.hot[v] || 0) + 1; P.heist.take('home', 0); hud.say(`${goodOf(v).n}を見つけました！（${hotCount(h)} / ${bagRoom(h)}）`, 3.5); },
    step(dt) {
      if (P.raids.sneak.loud) return; left -= dt * ((G.me.speed || 0) > 3 ? NOISE : 1); P.heist.note(`家の人が帰るまで あと ${Math.max(0, Math.ceil(left))} 秒`); if (left < 22 && !warn) { warn = 1; sound.horn?.(); hud.say('外で、車の音がします…。もうすぐ帰ってきます！', 3.5); }
      if (left <= 0) P.raids.sneak.trip('「どろぼうだ！ 警察を呼ぶぞ！」 家の人が帰ってきました！', 6);
    },
  }; return S;
}
