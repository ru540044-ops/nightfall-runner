// 跡地の進み具合（純ロジック）。倒した数・段階・住人・家賃・夜の襲撃・銀行の金庫。
// 段階: 0 跡地（巣） → 1 取り返した → 2 暮らし（1 日後） → 3 町（さらに 2 日後）。取り返した町は、二度と取られない。
// 保存は `nr-ruins-v1`。時間は、遊んでいる間だけ進む（1 日 = 380 秒）。
import { POP, RUINS, SIZE } from './ruin-list.js';
export const RUIN_KEY = 'nr-ruins-v1', DAY = 380;
export const RENT = [0, 100, 250, 500];      // 段階ごとの、1 日の家賃（yen）
export const GROW = [Infinity, 1, 3];        // 取り返してから何日で次の段階か
export const RAID_CHANCE = 0.3, HURT = 2;    // 1 晩に襲撃が来る割合 / 守れなかった時に減る住人
const int = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };

/** on(出来事, id, 値): taken 取り返した / grown 育った / rent 家賃 / raid 襲撃 / held 守った / lost 守れなかった / pop 住人が戻った / set 命令 */
export function createRuins({ storage, random = Math.random, on = () => {} }) {
  const st = {}, of = (id) => RUINS.find((r) => r.id === id), size = (id) => SIZE[of(id).rank]; let day = 0, raid = null, wasNight = null;
  const blank = () => ({ k: 0, s: 0, d: 0, hurt: 0, v: 0 });   // 倒した数・段階・取り返してからの日数・減った住人・金庫を開けたか
  const read = () => {
    let d = null; try { d = JSON.parse(storage.getItem(RUIN_KEY)); } catch { /* 壊れた保存は、はじめからにする */ }
    for (const r of RUINS) { const q = (d && d.r && d.r[r.id]) || {}; st[r.id] = { k: int(q.k, 0, SIZE[r.rank].need), s: int(q.s, 0, 3), d: int(q.d, 0, 999), hurt: int(q.hurt, 0, HURT), v: q.v ? 1 : 0 }; }
    day = Math.min(DAY, Math.max(0, Number(d && d.day) || 0));
  };
  const save = () => { try { storage.setItem(RUIN_KEY, JSON.stringify({ r: st, day: Math.round(day) })); } catch { /* 保存できなくても遊べる */ } };
  read(); let acc = 0;
  function nextDay() {
    let rent = 0; for (const r of RUINS) {
      const q = st[r.id]; if (!q.s) continue; rent += RENT[q.s]; q.d++; const back = q.hurt; q.hurt = 0;
      if (q.s < 3 && q.d >= GROW[q.s]) { q.s++; on('grown', r.id, q.s); } else if (back) on('pop', r.id, POP[q.s]);
    }
    if (rent) on('rent', null, rent);
  }
  const api = {
    stage: (id) => (st[id] ? st[id].s : 0), pop: (id) => (st[id] ? Math.max(0, POP[st[id].s] - st[id].hurt) : 0), size: (id) => size(id), get raid() { return raid; },
    left: (id) => (st[id] && !st[id].s ? size(id).need - st[id].k : 0), phase: (id) => (!st[id] || st[id].s ? 'town' : st[id].k < size(id).need ? 'nest' : 'big'),
    taken: () => RUINS.filter((r) => st[r.id].s).map((r) => r.id), total: RUINS.length,
    /** その場所で敵を倒した。big = 大きい敵か */
    kill(id, big) {
      const q = st[id]; if (!q) return false;
      if (q.s) { if (!raid || raid.id !== id) return false; if (--raid.left <= 0) { raid = null; on('held', id, size(id)); } return true; }
      if (q.k < size(id).need) { q.k++; save(); return true; } if (!big) return false;
      q.s = 1; q.d = 0; save(); on('taken', id, size(id)); return true;
    },
    /** 遊んでいる間だけ呼ぶ */
    tick(dt) { day += dt; acc += dt; if (day >= DAY) { day -= DAY; nextDay(); save(); } else if (acc > 20) { acc = 0; save(); } },
    /** 夜か昼か。夜になった時、たまに 1 か所へ群れが来る。near = いちばん近い町（あれば優先） */
    night(now, near = null) {
      const was = wasNight; wasNight = now; if (was === null || was === now) return;
      if (!now) { if (raid) { const { id } = raid; raid = null; st[id].hurt = HURT; save(); on('lost', id, HURT); } return; }
      const list = api.taken(); if (!list.length || random() >= RAID_CHANCE) return; api.startRaid(near && list.includes(near) ? near : list[Math.floor(random() * list.length)]);
    },
    startRaid(id) { if (!st[id] || !st[id].s) return false; raid = { id, left: size(id).raid }; on('raid', id, raid.left); return true; },
    /** 死んだ時など。住人は減らさずに終わらせる */
    calm() { raid = null; },
    takeVault(id) { const q = st[id]; if (!q || !q.s || q.v || !of(id).bank) return false; q.v = 1; save(); return true; }, vaultLeft: (id) => !!(st[id] && of(id).bank && !st[id].v),
    /** 命令: 段階を決める */
    set(id, s) { if (!st[id]) return null; const n = int(s, 0, 3); st[id] = { ...st[id], s: n, k: 0, d: GROW.filter((g) => g < Infinity)[n - 2] || 0, hurt: 0 }; if (raid && raid.id === id) raid = null; save(); on('set', id, n); return n; },
    wipe() { for (const r of RUINS) st[r.id] = blank(); day = 0; raid = null; save(); for (const r of RUINS) on('set', r.id, 0); },
  };
  return api;
}
