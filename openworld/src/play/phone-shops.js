// スマホのページ: ブランドの店（道案内）・自分の端末・持ち物
import { BRANDS } from '../world/shop/brands.js';
import { DEV, nameOf, phoneOf, specOf, toolOf } from './devices.js';
import { ARMS } from './fight-rules.js';
import { STOCK, chicOf } from './goods.js';
import { GOODS } from './shops.js';
import { hoursOf } from './store.js';
import { add, eat } from './wallet.js';

/** 持ち物の中の、食べられる物 */
const MEAL = { bento: { food: 46, mood: 14 }, bread: { food: 18 }, snack: { food: 10, mood: 6 }, fruit: { food: 22, mood: 8 }, donuts: { food: 34, mood: 14 } }, RANK = { tech: '電話・タブレット・パソコン', lux: '高級店', norm: 'ふつうの店', low: '手ごろな店' }, KIND = { phone: '電話', pad: 'タブレット', pc: 'パソコン' };
export function shopPages(X, P, { close, page }) {
  const { G, phone, save, hud } = X, T = (h) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;
  const shops = () => ({ title: 'お店', text: '押すと、道案内を始めます。', rows: (G.land.real ? [...P.store.doors].sort((a, b) => Math.hypot(a.x - G.me.x, a.z - G.me.z) - Math.hypot(b.x - G.me.x, b.z - G.me.z)) : P.store.doors).map((d) => { const B = BRANDS[d.id], [a, b] = hoursOf(B.rank), m = Math.hypot(d.x - G.me.x, d.z - G.me.z); return { t: d.name || B.name, sub: `${RANK[B.rank]}・${T(a)}〜${T(b)}${P.store.open(d.id) ? '' : '（今は閉店）'}`, note: m > 950 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m', f: () => { P.mark({ x: d.x, z: d.z }, d.name || B.name); close(); } }; }) });
  const dev = () => { const D = save.dev; return { title: '端末', text: `使っている電話: ${nameOf(D.phone)}\n電池 ${Math.round(D.batt)} %${toolOf(save, true) ? `\n仕事の道具: ${nameOf(toolOf(save, true))}` : ''}`, rows: D.have.map((k) => ({ t: nameOf(k), sub: `${KIND[DEV[k].type]}・${specOf(k).replace('\n', '・')}`, note: DEV[k].type !== 'phone' ? '' : D.phone === k ? '使用中' : '使う', on: D.phone === k, off: DEV[k].type !== 'phone' || D.phone === k, f: () => { D.batt = Math.min(D.batt * (phoneOf(save).batt / DEV[k].batt) + 20, 100); D.phone = k; phone.draw(); } })).concat([{ t: '新しい端末を見に行く', sub: BRANDS.orca.name, f: page(shops) }]) }; };
  const bag = () => {
    const L = Object.entries(save.bag), c = chicOf(save); return { title: '持ち物', text: (L.length ? '質屋や魚屋で売れます。友だちに贈ると、喜ばれます。' : '何も持っていません。') + (c ? `\nおしゃれ度 ${c} / 100` : ''), rows: [...save.arms.have.map((k) => ({ t: ARMS[k].n, sub: ARMS[k].gun ? `弾 ${(save.arms.in[k] || 0) + (save.arms.box[k] || 0)} 発` : ARMS[k].text, note: save.arms.now === k ? '手に持っている' : '持つ', f: () => { P.arms.take(k); close(); } })), ...(save.bags.length ? [{ t: '紙袋を片づける', sub: '中の物は、もう持ち物に入っています', f: () => P.store.putAway() }] : []), ...L.map(([k, n]) => {
      const B = STOCK[k]?.bag, held = save.hand === k; return { t: (GOODS[k]?.[0] || k), sub: MEAL[k] ? '押すと食べます' : B ? (held ? '手に持っています。押すと、しまいます' : '押すと、手に持ちます') : '', note: '× ' + n, ...(MEAL[k] ? { f: () => { add(save, k, -1); eat(save, MEAL[k]); hud.say(`${GOODS[k][0]}を食べました。`, 2.5); } } : B ? { f: () => { save.hand = held ? '' : k; } } : {}) };
    })] };
  };
  return { shops, dev, bag };
}
