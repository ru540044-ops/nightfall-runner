// AI を育てる（純ロジック）: 部品 6 種・段階 1〜5・データ・1 日のかせぎ。ゲームの中の決まった動きで、本物の AI サービスにはつながない。
// 6 つの部品が全部そろうと、段階が 1 つ上がる。保存は端末の中だけ（`nr-ai-v1`）。
export const AI_KEY = 'nr-ai-v1', AI_DAY = 380, MAX_STAGE = 5, DATA_MAX = 99999;
export const PARTS = [
  { id: 'power', icon: '🔌', name: '電源' }, { id: 'board', icon: '🧩', name: '基板' }, { id: 'cpu', icon: '🧠', name: '頭脳' },
  { id: 'gpu', icon: '🎞', name: '画像' }, { id: 'mem', icon: '💾', name: '記憶' }, { id: 'cool', icon: '❄️', name: '冷却' },
];
/** 部品 1 つを、その段階まで上げる値段 */
export const COST = [{ yen: 500, data: 2 }, { yen: 2000, data: 6 }, { yen: 8000, data: 15 }, { yen: 25000, data: 30 }, { yen: 80000, data: 60 }];
export const DATA = { kill: 1, big: 3, boss: 20, crate: 5, ruin: 40, held: 15 };
export const EARN = [0, 0, 0, 300, 800, 1500], BIO_SLOW = 0.85;   // 1 日のかせぎ（yen）・段階 5 の感染の減り方
export const SHOWS = ['many', 'few', 'off'];                       // 街の光: 多い / 少ない / なし
export const STAGES = ['まだ眠っている', '道に光の線', '立体の広告とドローン', 'ふちが光るビル', '空を走る車', '未来の街'];
const whole = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };

/** on(出来事, 値): stage 段階が上がった / earn かせいだ / part 部品 / set 命令 / look 街の光 */
export function createAi({ storage, yen, on = () => {} }) {
  let d = {}; try { d = JSON.parse(storage.getItem(AI_KEY)) || {}; } catch { /* 壊れた保存は、はじめからにする */ }
  const lv = {}; for (const p of PARTS) lv[p.id] = whole(d.p && d.p[p.id], 0, MAX_STAGE);
  const low = () => Math.min(...PARTS.map((p) => lv[p.id])); for (const p of PARTS) lv[p.id] = Math.min(lv[p.id], low() + 1);   // 1 つだけ先に進んだ、おかしな保存を直す
  let data = whole(d.data, 0, DATA_MAX), show = SHOWS.includes(d.show) ? d.show : 'many', day = Math.min(AI_DAY, Math.max(0, Number(d.day) || 0)), acc = 0;
  const save = () => { try { storage.setItem(AI_KEY, JSON.stringify({ p: lv, data, show, day: Math.round(day) })); } catch { /* 保存できなくても遊べる */ } };
  const api = {
    get stage() { return low(); }, get data() { return data; }, get show() { return show; }, get earn() { return EARN[low()]; }, get bio() { return low() >= MAX_STAGE ? BIO_SLOW : 1; }, level: (id) => lv[id] || 0,
    /** 次の値段。もう上げられない時は null */
    cost: (id) => COST[lv[id]] || null,
    /** 上げられない理由。上げられるなら '' */
    why(id) {
      if (!(id in lv)) return 'その部品はありません'; const c = COST[lv[id]]; if (!c) return 'いちばん強い'; if (lv[id] > low()) return 'ほかの部品がそろってから';
      if (data < c.data) return `データが ${c.data - data} 足りない`; return yen.balance < c.yen ? 'yen が足りない' : '';
    },
    upgrade(id) {
      const why = api.why(id); if (why) return { ok: false, why }; const c = COST[lv[id]], was = low(); if (!yen.spend(c.yen)) return { ok: false, why: 'yen が足りない' };
      data -= c.data; lv[id]++; save(); on('part', id); if (low() > was) on('stage', low()); return { ok: true, stage: low() };
    },
    gain(n) { data = Math.min(DATA_MAX, data + whole(n, 0, DATA_MAX)); save(); return data; }, earnFrom(kind) { return Object.hasOwn(DATA, kind) ? api.gain(DATA[kind]) : data; },
    look(v) { if (SHOWS.includes(v)) { show = v; save(); on('look', v); } return show; },
    /** 遊んでいる間だけ呼ぶ */
    tick(dt) { day += dt; acc += dt; if (day >= AI_DAY) { day -= AI_DAY; if (EARN[low()]) on('earn', EARN[low()]); save(); } else if (acc > 20) { acc = 0; save(); } },
    /** 命令: 段階を決める */
    set(n) { const v = whole(n, 0, MAX_STAGE); for (const p of PARTS) lv[p.id] = v; save(); on('set', v); return v; },
  };
  return api;
}
