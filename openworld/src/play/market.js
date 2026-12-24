// 株を街とつなぐ: 時間の流れ・配当・ニュースの知らせ・街の出来事。値動きは端末の中だけに保存する
import { TICK, TICKS_HOUR, buy, dawn, happen, mend, newMarket, payday, priceOf, revive, sell, shock, step, worthOf } from '../market/core.js';
import { companyOf } from '../market/data.js';
import { createMarketUi } from '../ui/market.js';

export const KEY = 'ow-market-v1';
export function createMarket(X, P) {
  const { save, hud, sound, clock } = X; let s = null, ui = null, acc = 0, keepIn = 60, quiet = 90, rain = 0; const B = (save.stock = mend(save.stock));
  try { s = revive(JSON.parse(localStorage.getItem(KEY))); } catch { s = null; } s ||= newMarket((Math.random() * 4294967296) >>> 0);
  const store = () => { keepIn = 60; try { localStorage.setItem(KEY, JSON.stringify({ ...s, p: round(s.p), f: round(s.f) })); } catch { /* 保存できない端末でも、遊べる */ } }, round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 1e5) / 1e5]));
  const news = (n) => { if (!n || !B.own[n.id] || quiet > 0 || M.open || save.dev.batt <= 0) return; quiet = 75; hud.say(`［株］${companyOf(n.id).name}「${n.text}」${n.rumor ? '（うわさ）' : ''}`, 4.5); sound.blip(1); };
  const M = {
    get s() { return s; }, get book() { return B; }, open: false, $: (y) => P.$(y), yen: () => save.yen, worth: () => worthOf(s, B),
    buy(id, n) { const y = buy(s, B, id, n, save.yen); if (!y) return hud.say('お金が足りません。', 2); save.yen -= y; sound.cash(); store(); },
    sell(id, n) { const y = sell(s, B, id, n); if (y) { save.yen += y; sound.cash(); store(); } },
    /** 街で起きた事 */
    event(tag, j, text = '') { news(happen(s, tag, j, text)); }, shock(j, id) { shock(s, j, id); store(); },
    page() { ui ||= createMarketUi(M); M.open = true; ui.draw(); return { el: ui.el, back: () => ui.back(), stop: () => { M.open = false; } }; },
    /** 新しい日 */
    day() { const y = payday(s, B); dawn(s); if (y > 0) { save.yen += y; hud.say(`株の配当 ${P.$(y)} を受け取りました。`, 4); } store(); },
    step(dt, hours = 0) {
      acc += dt; quiet -= dt; let n = 0; while (acc >= TICK) { acc -= TICK; n++; } if (hours > 0.05) n += Math.min(24 * TICKS_HOUR, Math.round(hours * TICKS_HOUR)); let last = null; for (let i = 0; i < n; i++) last = step(s) || last;
      if (n) { news(last); if (M.open) ui.tick(); } const w = clock.w.rain > 0.4 ? 1 : 0; if (w !== rain) { rain = w; if (w) { happen(s, 'rainy', 0.01); happen(s, 'wet', -0.012); } } if ((keepIn -= dt) < 0) store();
    }, price: (id) => priceOf(s, id),
  }; addEventListener('pagehide', store); return M;
}
