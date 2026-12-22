// お金と株の本体（ゲームとの配線）: 10 秒ごとに値段を動かし、保存し、ゲームの出来事（夜・ボス・拠点・箱・頼みごと）をつなぐ。
// 値段は、ゲームを開いている間だけ動く（スマホで止まっている間も動く。閉じている間・画面を隠している間は止まる）。すべて端末の中だけ。
import { CURRENCIES, GOODS, assetOf } from './market-data.js';
import { TICK_MS, addNews, gameEvent, newMarket, rateOf, reviveMarket, shock, step } from './market-core.js';
import { createWallet } from './wallet-core.js';
import { isBig, isBoss } from './yen-core.js';
export const MARKET_KEY = 'nr-market';
// もらえる量: 物資箱（2 = 軍の箱、3 = 宝箱）・ボス・大きな敵・夜の敵（NC_CHANCE の割合で 1 NC）
export const FIND = { crate: { 2: { usd: 5 }, 3: { usd: 10, gold: 1 } }, boss: { usd: 20 }, big: { usd: 2 }, night: { nc: 1 } }, NC_CHANCE = 0.03;
const NIGHT_LS = 0.35, seed = () => Math.floor(Math.random() * 4294967296);

export function createMoney({ G, X, home, storage, doc, win, random = Math.random }) {
  let mk = null; try { mk = reviveMarket(JSON.parse(storage.getItem(MARKET_KEY))); } catch { /* 壊れた保存は作り直す */ } if (!mk) mk = newMarket(seed());
  const price = (id) => rateOf(mk, id), wallet = createWallet({ storage, yen: home.yen, price }), subs = new Set(), toast = (m) => { try { G.toast(m); } catch { /* 無視 */ } };
  const save = () => { try { storage.setItem(MARKET_KEY, JSON.stringify(mk)); } catch { /* 保存できなくても遊べる */ } }, tell = () => { for (const f of subs) f(); };
  let acc = 0, last = win.performance.now(), night = null, t = 0;
  function advance() {
    const o = step(mk); if (o.day) { const v = wallet.dividend(); if (v) toast(`📈 配当 +${home.fmt(v)}`); }
    if (o.news && wallet.have(o.news.id)) toast(`📰 ${assetOf(o.news.id).name}: ${o.news.text}`); save(); tell();
  }
  const timer = win.setInterval(() => { const n = win.performance.now(), d = Math.min(2000, n - last); last = n; if (doc.hidden) return; acc += d; if (acc >= TICK_MS) { acc -= TICK_MS; advance(); } }, 1000);
  /** 通貨をもらう。返り値は「$5」のような文字 */
  const give = (g) => Object.entries(g || {}).map(([id, n]) => { const k = wallet.give(id, n), a = assetOf(id); return k ? `${a.name} +${k}` : ''; }).filter(Boolean).join('　');
  home.onKill((a) => {
    const type = String(a.type || ''); let got = ''; if (isBoss(type)) { got = give(FIND.boss); gameEvent(mk, 'boss', 0.015); } else if (isBig(type)) got = give(FIND.big); if (night && random() < NC_CHANCE) got = [got, give(FIND.night)].filter(Boolean).join('　'); if (got) toast(got);
  });
  const api = {
    wallet, price, get market() { return mk; }, onTick(f) { subs.add(f); return () => subs.delete(f); },
    hist: (id, long) => { const h = long ? mk.H[id] : mk.h[id]; return long ? [...h, price(id)] : h; }, news: () => mk.news.map((n) => ({ ...n, age: (mk.t - n.t) * (TICK_MS / 1000) })),
    siteName: (id) => (X.sites().find((s) => s.id === id) || {}).name || id,
    /** いま中にいる町の id（通貨で買える町だけを見る） */
    site() { if (X.deepOn()) return null; const p = G.player.p; for (const s of X.sites()) if (GOODS.some((g) => g.at === s.id) && p.x > s.x0 - 4 && p.x < s.x1 + 4 && p.z > s.z0 - 4 && p.z < s.z1 + 4) return s.id; return null; },
    buyGood(id) {
      const g = GOODS.find((x) => x.id === id), no = (msg) => ({ ok: false, msg }); if (!g) return no('その品物はありません'); if (api.site() !== g.at) return no(`${api.siteName(g.at)}の中で買えます`); if (!wallet.spend(g.cur, g.price)) return no(`${assetOf(g.cur).name}が足りません`);
      const o = g.give; if (o.scrap) G.gear.gain(o.scrap); if (o.bandages) { const d = G.gear.data(); G.gear.load({ ...d, bandages: (d.bandages || 0) + o.bandages }); } if (o.rope && win.__nrRope && win.__nrRope.add) win.__nrRope.add(o.rope); if (o.heal) G.hp = G.maxHp;
      if (o.food && win.__nrKitchen) { const all = (win.__nrFoodList || []).filter((f) => !f.loot && f.grade >= 2 && f.grade <= 4); for (let i = 0; i < o.food && all.length; i++) win.__nrKitchen.get(all[Math.floor(random() * all.length)].name, 1, true); }
      if (o.chest) G.chest(); return { ok: true, msg: `${g.name} を買った`, close: !!o.chest };
    },
    crate: (rank) => give(FIND.crate[rank]), quest: (eur) => give({ eur }), pad() { gameEvent(mk, 'power', 0.01); },
    /** 管理者の命令（自分のゲームだけ） */
    admin: { give(id, n) { if (!CURRENCIES.some((c) => c.id === id)) return null; const k = wallet.give(id, n); tell(); return `${assetOf(id).name} +${k.toLocaleString('en-US')}`; }, move(op) {
      if (op === 'up') shock(mk, Math.log(1.5)); else if (op === 'down') shock(mk, -Math.log(1.5)); else if (op === 'news') addNews(mk); else if (op === 'reset') mk = newMarket(seed()); else return null; save(); tell(); return { up: '全部の株が上がり始めた', down: '全部の株が下がり始めた', news: 'ニュースを出した', reset: '株と通貨の値段を元に戻した' }[op]; } },
    run(n = 1) { for (let i = 0; i < n; i++) advance(); }, tick(dt) { if ((t += dt) < 0.5) return; t = 0; const n = X.ls() < NIGHT_LS; if (night !== null && n !== night) gameEvent(mk, 'night', n ? 0.012 : -0.012); night = n; }, dispose() { win.clearInterval(timer); subs.clear(); },
  };
  return api;
}
