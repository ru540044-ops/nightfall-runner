// グループの会話と、友だちの誘い（純ロジック）。S.dm['g:…'] に会話をためる。w = { now(), land(), hour(), friends(), rnd }
import { GROUPS, INVITES } from './lines-more.js';

export const isGroup = (id) => id.startsWith('g:');
export const groupOf = (id) => { const k = id.slice(2); for (const land of ['jp', 'us']) if (GROUPS[land][k]) return { ...GROUPS[land][k], id, land }; return null; };
export const groupsIn = (land) => Object.keys(GROUPS[land]).map((k) => 'g:' + k);
export function createCircle(S, w) {
  const rnd = w.rnd || Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], later = []; let wait = 1.5; const used = {};
  const put = (id, m) => { const L = (S.dm[id] ||= []); L.push({ me: 0, t: w.now(), ...m }); if (L.length > 40) L.splice(0, L.length - 40); }, split = (l) => (Array.isArray(l) ? { text: l[0], ja: l[1] } : { text: l });
  const C = {
    /** 1 つの会話が、少しずつ流れる */
    chatter(id) { const g = groupOf(id); if (!g) return; const U = (used[id] ||= []), fresh = g.talks.map((_, i) => i).filter((i) => !U.includes(i)), i = pick(fresh.length ? fresh : g.talks.map((_, k) => k)); U.push(i); if (U.length >= g.talks.length) U.splice(0, U.length - 1); g.talks[i].forEach(([n, text, ja], k) => later.push({ t: w.now() + 0.01 + k * (0.05 + rnd() * 0.08), f: () => put(id, { who: g.who[n], text, ja }) })); },
    send(id, text) { text = text.trim().slice(0, 120); const g = groupOf(id); if (!text || !g) return; put(id, { me: 1, text }); const first = Math.floor(rnd() * g.who.length); for (let k = 0; k < 1 + Math.round(rnd()); k++) { const l = split(pick(g.ans)); later.push({ t: w.now() + 0.02 + k * 0.05 + rnd() * 0.05, f: () => put(id, { who: g.who[(first + k) % g.who.length], ...l }) }); } },
    /** 誘い: 1 日に 1 回くらい、昼から夜。S.inv = { id 友だち, k, t, until, ok, day } */
    maybe(day, busy, chance = 0.16) { const h = w.hour(); if (S.inv || busy || S.invDay === day || h < 9 || h > 20.5) return null; const ids = Object.entries(w.friends()).filter(([, f]) => f.land === w.land()).map(([id]) => id); if (!ids.length || rnd() > chance) return null; const id = pick(ids), k = pick(Object.keys(INVITES)); S.invDay = day; S.inv = { id, k, t: w.now(), until: w.now() + 3, ok: 0 }; put('f:' + id, { text: INVITES[k].t, inv: 1 }); return S.inv; },
    /** 返事。引き受けたら、着くまで 5 時間 */
    reply(ok) { const v = S.inv; if (!v) return null; (S.dm['f:' + v.id] ||= []).push({ me: 1, text: ok ? '行く！ 待ってて。' : 'ごめん、今日は行けない。', t: w.now() }); if (ok) { v.ok = 1; v.until = w.now() + 5; } else { S.inv = null; later.push({ t: w.now() + 0.05, f: () => put('f:' + v.id, { text: 'そっか、また今度ね！' }) }); } return v; },
    /** 時間がたった → 'gone' 返事をしなかった・'late' 約束に来なかった・'' */
    step(dh) { const t = w.now(); for (let i = 0; i < later.length; i++) if (later[i].t <= t) later.splice(i--, 1)[0].f(); wait -= dh; if (wait <= 0) { wait = 3 + rnd() * 4; C.chatter(pick(groupsIn(w.land()))); } const v = S.inv; if (v && t > v.until) { S.inv = null; put('f:' + v.id, { text: v.ok ? 'ずっと待ってたのに…。' : 'また今度、さそうね。' }); return { how: v.ok ? 'late' : 'gone', id: v.id }; } return null; },
  }; return C;
}
