// 持っている通貨と株（純ロジック）。買う・売る・もらう・配当。保存は localStorage `nr-wallet`（端末の中だけ。サーバーには送らない）。
// 売り買いには 1% の手数料がかかる（買ってすぐ売ると必ず損）。1 つの通貨・会社で持てるのは ¥5 億分まで。
import { ASSETS, COMPANIES, assetOf } from './market-data.js';
export const WALLET_KEY = 'nr-wallet', FEE = 0.01, CAP = 500000000;
const UNITS = 1e9, whole = (n) => Number.isInteger(n) && n > 0;
export const buyCost = (price, n) => Math.ceil(price * n * (1 + FEE) - 1e-6);
export const sellGain = (price, n) => Math.floor(price * n * (1 - FEE) + 1e-6);

export function createWallet({ storage, yen, price }) {
  const st = { v: 1, own: {}, pl: 0 };   // own[id] = { n: 数, c: かかった yen }、pl = 売って出た もうけの合計
  try { const d = JSON.parse(storage.getItem(WALLET_KEY)); if (d && d.v === 1 && d.own) for (const a of ASSETS) { const o = d.own[a.id]; if (o && whole(o.n) && o.n <= UNITS) st.own[a.id] = { n: o.n, c: Number.isFinite(o.c) && o.c >= 0 ? o.c : 0 }; } if (d && Number.isFinite(d.pl)) st.pl = Math.round(d.pl); } catch { /* 壊れた保存は空として扱う */ }
  const save = () => { try { storage.setItem(WALLET_KEY, JSON.stringify(st)); } catch { /* 保存できなくても遊べる */ } };
  const no = (msg) => ({ ok: false, msg }), have = (id) => (st.own[id] ? st.own[id].n : 0), unit = (a, n) => (a.kind === 'st' ? `${n.toLocaleString('en-US')} 株` : `${n.toLocaleString('en-US')} ${a.sym}`), y = (n) => '¥' + Math.round(n).toLocaleString('en-US');
  const put = (id, n, c) => { const o = st.own[id] || (st.own[id] = { n: 0, c: 0 }); o.n = Math.min(UNITS, o.n + n); o.c += c; save(); };
  const api = {
    have, cost: (id) => (st.own[id] ? st.own[id].c : 0), value: (id) => (have(id) ? Math.floor(price(id) * have(id)) : 0), get profit() { return st.pl; },
    total: () => ASSETS.reduce((t, a) => t + api.value(a.id), 0), stocks: () => COMPANIES.filter((c) => have(c.id) > 0),
    /** 今の yen と上限で、いくつまで買えるか */
    most(id) { const p = price(id); if (!(p > 0)) return 0; const room = Math.floor(CAP / p) - have(id); let n = Math.max(0, Math.min(room, Math.floor(yen.balance / (p * (1 + FEE))))); while (n > 0 && buyCost(p, n) > yen.balance) n--; return n; },
    buy(id, n) {
      const a = assetOf(id), p = price(id); if (!a) return no('それは売っていません'); if (n === 'max') n = api.most(id); if (!whole(n)) return no('yen が足りないか、上限まで持っています');
      if ((have(id) + n) * p > CAP) return no(`1 つに持てるのは ${y(CAP)} 分までです`); const c = buyCost(p, n);
      if (!yen.spend(c)) return no(`yen が足りません（${y(c)}）`); put(id, n, c); return { ok: true, msg: `${a.name} を ${unit(a, n)} 買った（${y(c)}）`, n, yen: c };
    },
    sell(id, n) {
      const a = assetOf(id), o = st.own[id]; if (!a || !o) return no('持っていません'); if (n === 'max') n = o.n; if (!whole(n)) return no('数がおかしいです'); if (n > o.n) return no('そんなに持っていません');
      const g = sellGain(price(id), n), c = (o.c * n) / o.n, won = Math.round(g - c); o.n -= n; o.c -= c; if (!o.n) delete st.own[id]; st.pl += won; save(); yen.add(g);
      return { ok: true, msg: `${a.name} を ${unit(a, n)} 売った（${y(g)}・${won >= 0 ? '＋' : '−'}${y(Math.abs(won))}）`, n, yen: g, won };
    },
    /** もらう（箱・頼みごと・敵・命令）。その時の値段を、かかった額として数える */
    give(id, n) { if (!assetOf(id) || !whole(n)) return 0; const b = have(id); put(id, n, 0); const got = have(id) - b; st.own[id].c += Math.round(price(id) * got); save(); return got; },
    /** 通貨のまま使う（町の品物） */
    spend(id, n) { const o = st.own[id]; if (!o || !whole(n) || o.n < n) return false; o.c -= (o.c * n) / o.n; o.n -= n; if (!o.n) delete st.own[id]; save(); return true; },
    /** 1 日ごとの配当（yen）。合計を返す */
    dividend() { let t = 0; for (const c of COMPANIES) if (c.div && have(c.id)) t += Math.floor(price(c.id) * have(c.id) * c.div); if (t > 0) yen.add(t); return t; },
    clear() { st.own = {}; st.pl = 0; save(); },
  };
  return api;
}
