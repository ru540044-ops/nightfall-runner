// 銀行（純ロジック）: 預金・利息・借りる・遅れ賃・借金取りの人数。全部ゲームの中の架空のお金で、端末の中だけに保存する（`nr-bank-v1`）。
// 1 日 = 380 秒。遊んでいる間だけ進む。預けたお金は、死んでも減らない。
export const BANK_KEY = 'nr-bank-v1', BANK_DAY = 380, MAX_BAL = 99999999999;
export const RATE = 0.002, INTEREST_MAX = 2000;                       // 利息: 1 日 0.2%、1 日 ¥2,000 まで
export const LOAN_PER_LV = 10000, LOAN_FEE = 0.05, DUE_DAYS = 3;           // 借りる: Lv × ¥10,000 まで、手数料 5%、3 日で返す
export const LATE = 0.02, LATE_CAP = 1.5;                             // 遅れ賃: 1 日ごとに借りた額の 2%。借りた額の 1.5 倍で止まる
export const CREW = { min: 3, max: 6 }, SEIZE = 0.1, SEIZE_MIN = 300; // 借金取り: 3 人から 6 人。1 回なぐられると、借金の 1 割（最低 ¥300）を取られる
const safeInt = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
const asked = (v, all) => { const n = v === 'all' ? all : Math.floor(Number(v)); return Number.isFinite(n) && n > 0 && n <= all ? n : 0; };

/** on(出来事, 値): change / interest 利息 / due 期限の日 / late 遅れ賃 / loan 借りた / crew 借金取りが来る / clear 返し終わった */
export function createBank({ storage, yen, lv = () => 1, on = () => {} }) {
  let d = {}; try { d = JSON.parse(storage.getItem(BANK_KEY)) || {}; } catch { /* 壊れた保存は、はじめからにする */ }
  const st = { bal: safeInt(d.bal, 0, MAX_BAL), debt: safeInt(d.debt, 0, MAX_BAL), base: safeInt(d.base, 0, MAX_BAL), left: safeInt(d.left, -999, DUE_DAYS), men: safeInt(d.men, CREW.min, CREW.max), next: safeInt(d.next, 0, 99), grace: d.grace ? 1 : 0, day: Math.min(BANK_DAY, Math.max(0, Number(d.day) || 0)), log: Array.isArray(d.log) ? d.log.filter((q) => q && typeof q.name === 'string' && Number.isFinite(q.n)).slice(0, 20) : [] };
  if (!st.debt || !st.base) st.debt = st.base = 0; let acc = 0;
  const save = () => { try { storage.setItem(BANK_KEY, JSON.stringify({ ...st, day: Math.round(st.day) })); } catch { /* 保存できなくても遊べる */ } }, note = (name, n) => { st.log.unshift({ name, n }); st.log.length = Math.min(20, st.log.length); }, done = (e = 'change', v = 0) => { save(); on(e, v); };
  const put = (n) => { const v = Math.min(n, MAX_BAL - st.bal); st.bal += v; return v; };
  const clear = () => { st.debt = st.base = 0; st.left = DUE_DAYS; st.men = CREW.min; st.next = 0; st.grace = 0; };
  function nextDay() {
    const i = Math.min(INTEREST_MAX, Math.floor(st.bal * RATE)); if (i > 0) { put(i); note('利息', i); on('interest', i); }
    if (!st.debt) return; st.left--; if (st.next > 0) st.next--;
    if (st.left === 0) on('due', st.debt); else if (st.left < 0) { const cap = Math.max(st.debt, Math.floor(st.base * LATE_CAP)), add = Math.min(cap - st.debt, Math.ceil(st.base * LATE)); if (add > 0) { st.debt += add; note('遅れ賃', -add); on('late', add); } if (api.crew()) on('crew', api.crew()); }
  }
  const api = {
    get balance() { return st.bal; }, get debt() { return st.debt; }, get dueIn() { return st.debt ? st.left : null; }, log: () => st.log.map((q) => ({ ...q })), limit: () => Math.max(1, Math.floor(lv())) * LOAN_PER_LV,
    /** n は数か 'all'。返り値は動いた額（0 = できなかった） */
    deposit(n) { const v = Math.min(asked(n, yen.balance), MAX_BAL - st.bal); if (v <= 0 || !yen.spend(v)) return 0; put(v); note('預けた', v); done(); return v; },
    withdraw(n) { const v = asked(n, st.bal); if (!v) return 0; const got = yen.add(v); st.bal -= got; note('引き出した', -got); done(); return got; },
    income(n, name) { const v = put(asked(n, MAX_BAL)); if (v) { note(name, v); done(); } return v; },
    borrow(n) { const v = asked(n, api.limit()); if (!v || st.debt) return 0; clear(); st.base = v; st.debt = Math.ceil(v * (1 + LOAN_FEE)); yen.add(v); note('借りた', v); done('loan', st.debt); return v; },
    /** 手持ちから返す。足りない分は預金から */
    repay(n) {
      const have = Math.min(st.debt, yen.balance + st.bal), v = asked(n, n === 'all' ? have : Math.min(st.debt, have)); if (!v) return 0; const hand = Math.min(v, yen.balance); if (hand && !yen.spend(hand)) return 0; st.bal -= v - hand; st.debt -= v; note('返した', -v); if (!st.debt) { clear(); done('clear'); } else done(); return v;
    },
    /** いま来る借金取りの人数（0 = 来ない）。期限の次の日から */
    crew: () => (st.debt && st.left < 0 && st.next <= 0 ? st.men : 0), get canWait() { return !st.grace; },
    /** 待ってもらう: 1 回の借金につき 1 度だけ、1 日 */
    wait() { if (st.grace || !api.crew()) return false; st.grace = 1; st.next = 1; done(); return true; },
    /** 今日は引き上げる（一部だけ返した・逃げきられた・プレイヤーを倒した）。人数は同じまま、次の日に来る */
    leave() { if (!st.debt) return; st.next = Math.max(1, st.next); done(); },
    /** 追い払った: 次の日に 1 人増えて来る */
    beaten() { st.next = 1; st.men = Math.min(CREW.max, st.men + 1); done(); },
    /** なぐられて取られる。その分、借金が減る */
    seize() { const v = Math.min(st.debt, yen.balance, Math.max(SEIZE_MIN, Math.ceil(st.debt * SEIZE))); if (v <= 0 || !yen.spend(v)) return 0; st.debt -= v; note('借金取り', -v); if (!st.debt) { clear(); done('clear'); } else done(); return v; },
    tick(dt) { st.day += dt; acc += dt; if (st.day >= BANK_DAY) { st.day -= BANK_DAY; nextDay(); save(); } else if (acc > 20) { acc = 0; save(); } },
    /** 命令: 1 日進める・借金を遅らせる */
    skip(n = 1) { for (let k = 0; k < n; k++) nextDay(); done(); }, owe(n) { clear(); st.base = st.debt = safeInt(n, 0, MAX_BAL); if (st.debt) st.left = -1; done(st.debt ? 'change' : 'clear'); return st.debt; }, set(n) { st.bal = safeInt(n, 0, MAX_BAL); done(); return st.bal; },
  };
  return api;
}
