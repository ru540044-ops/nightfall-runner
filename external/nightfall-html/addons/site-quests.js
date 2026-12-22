// 外側の集落の頼みごと（受ける・進む・報告する・覚える）。いくつでも同時に受けられる。ゲーム本体には依存せず、必要な物は引数で受ける
import { SITE_QUESTS } from './site-quest-data.js';
export const SQ_KEY = 'nr-site-quests-v1';

/** お礼のユーロ（yen のお礼の額で決まる） */
export const eurOf = (r) => Math.max(1, Math.round(r.yen / 300));
export function createSiteQuests({ G, kitchen, yen = () => null, coin = () => null, siteName = (id) => id, places = [], storage = localStorage }) {
  const by = new Map(SITE_QUESTS.map((q) => [q.site, q])), st = {};   // st[集落] = { p: 進み, done: 報告済み }
  try { const d = JSON.parse(storage.getItem(SQ_KEY)); for (const q of SITE_QUESTS) { const v = d && d[q.site]; if (v && typeof v === 'object') st[q.site] = { p: Math.min(q.goal.n || 1, Math.max(0, v.p | 0)), done: !!v.done }; } } catch { /* 壊れた保存は空として扱う */ }
  const save = () => { try { storage.setItem(SQ_KEY, JSON.stringify(st)); } catch { /* 保存できなくても遊べる */ } };
  const back = [['back', 'ほかの話をする']], active = () => SITE_QUESTS.filter((q) => st[q.site] && !st[q.site].done);
  const held = () => Object.values(kitchen.bag || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);
  const have = (q) => (q.goal.type === 'deliver' ? Math.min(held(), q.goal.n) : st[q.site].p), need = (q) => q.goal.n || 1, ready = (q) => have(q) >= need(q);
  const count = (q) => (q.goal.type === 'visit' ? (ready(q) ? '（見てきた）' : '') : `${have(q)} / ${need(q)}`);
  function add(q) { const s = st[q.site]; if (s.p >= need(q)) return; s.p++; save(); if (s.p === need(q)) G.toast(`頼みごと「${q.title}」達成！ ${siteName(q.site)}のまとめ役に話そう`); }
  function report(q) {
    if (q.goal.type === 'deliver') { let left = q.goal.n; for (const k of Object.keys(kitchen.bag)) { const t = Math.min(Math.max(0, kitchen.bag[k]), left); kitchen.bag[k] -= t; left -= t; if (!left) break; } }
    st[q.site].done = true; save(); const r = q.reward, y = yen(); G.reward(r.screws, r.exp); if (y) y.add(r.yen); const c = coin(), eur = c ? c.quest(eurOf(r)) : '';
    G.toast(`頼みごと達成！ ネジ +${r.screws}　¥${r.yen.toLocaleString('en-US')}${eur ? `　${eur}` : ''}`); if (SITE_QUESTS.every((x) => st[x.site] && st[x.site].done)) G.announce('全部の町の頼みごとを果たした！', '外側の街の恩人');
    return { text: q.done, buttons: back };
  }
  return {
    has: (id) => by.has(id), state: () => JSON.parse(JSON.stringify(st)),
    /** まとめ役との会話 1 回分。cmd: sq = 話を聞く / sq:yes = 引き受ける / sq:end = 報告する */
    step(cmd, id) {
      const q = by.get(id), s = st[id]; if (!q) return { text: '今は頼みたいことがない。', buttons: back };
      if (s && s.done) return { text: 'この前は本当に助かった。町のみんなが、あんたのことを話してるよ。', buttons: back };
      if (!s) {
        if (cmd !== 'sq:yes') return { text: `【頼みごと：${q.title}】${q.brief}（お礼: ネジ${q.reward.screws}・¥${q.reward.yen.toLocaleString('en-US')}・ユーロ${eurOf(q.reward)}）`, buttons: [['sq:yes', '引き受ける'], ...back] };
        st[id] = { p: 0, done: false }; save(); G.toast(`頼みごとを受けた：${q.title}`); return { text: `助かるよ。${q.todo}。頼んだよ。`, buttons: back };
      }
      if (!ready(q)) return { text: `【${q.title}】${q.todo}。${count(q)}`, buttons: back };
      return cmd === 'sq:end' ? report(q) : { text: `【${q.title}】やってくれたのか！${q.goal.type === 'deliver' ? `食材を${q.goal.n}つ、受け取るよ。` : ''}`, buttons: [['sq:end', '報告する'], ...back] };
    },
    kill(e) { for (const q of active()) if (q.goal.type === 'kill' && (!q.goal.types || q.goal.types.includes(e.type))) add(q); },
    visit(place) { for (const q of active()) if (q.goal.type === 'visit' && q.goal.place === place) add(q); },
    loot() { for (const q of active()) if (q.goal.type === 'loot') add(q); },
    /** 地図の印: 見に行く場所と、報告できる集落 */
    marks(sites = []) {
      return active().map((q) => { const t = ready(q) ? sites.find((s) => s.id === q.site) : q.goal.type === 'visit' ? places.find((p) => p.id === q.goal.place) : null; return t && { x: t.x, z: t.z, kind: 'tower', color: ready(q) ? '#7dffb0' : '#ffb340' }; }).filter(Boolean);
    },
    /** 画面上の 1 行: メインの依頼と、受けている頼みごとを 6 秒ごとに順番に出す */
    hud(main, now = Date.now()) { const list = active().map((q) => `頼みごと：${ready(q) ? `${siteName(q.site)}に報告する` : `${q.todo} ${count(q)}`}`.trim()); if (main) list.unshift(main); return list.length ? list[Math.floor(now / 6000) % list.length] : ''; },
  };
}
