// 豪華な街の高級店: 商人との会話で、yen・金・ドルを使って高い品を買う。
// 武器は段階 6（強い）まで。レベルが足りないと売ってもらえない（はじめから強い武器を持てないようにする決まりを守る）。段階 7（最強）は売らない
export const LUX = {
  starhill: [
    { id: 'w4', name: '目利きの武器', tier: 4, lv: 3, cur: 'gold', price: 4 }, { id: 'w5', name: '名匠の武器', tier: 5, lv: 8, cur: 'gold', price: 13 }, { id: 'w6', name: '家宝の武器', tier: 6, lv: 12, cur: 'gold', price: 42 },
    { id: 'dish', name: '晩餐の食材（6 つ）', food: [4, 6, 6], cur: 'yen', price: 9000 },
  ],
  bayside: [
    { id: 'w4', name: '輸入武器', tier: 4, lv: 3, cur: 'usd', price: 300 }, { id: 'w5', name: '特注の武器', tier: 5, lv: 8, cur: 'usd', price: 1000 }, { id: 'w6', name: '非売品の武器', tier: 6, lv: 12, cur: 'usd', price: 3300 },
    { id: 'feast', name: '船便の高級食材（8 つ）', food: [5, 7, 8], cur: 'yen', price: 25000 },
  ],
  lakeside: [
    { id: 'w4', name: '狩人の武器', tier: 4, lv: 3, cur: 'yen', price: 45000 }, { id: 'w5', name: '山の名工の武器', tier: 5, lv: 8, cur: 'yen', price: 150000 }, { id: 'w6', name: '主の武器', tier: 6, lv: 12, cur: 'yen', price: 500000 },
    { id: 'med', name: '主治医の薬箱（包帯 30・縄 10・全回復）', kit: 1, cur: 'yen', price: 6000 },
  ],
};
const UNIT = { yen: (n) => `¥${n.toLocaleString('en-US')}`, usd: (n) => `$${n.toLocaleString('en-US')}`, gold: (n) => `金 ${n} g` }, CURNAME = { yen: 'yen', usd: 'ドル', gold: '金' };
const MAX_WEAPONS = 20;
export function createLux({ G, X, yen = () => null, coin = () => null, kitchen, foods = () => [], rope = () => null, random = Math.random }) {
  const wallet = () => { const c = coin(); return c && c.wallet; }, have = (cur) => (cur === 'yen' ? (yen() ? yen().balance : 0) : wallet() ? wallet().have(cur) : 0), pay = (cur, n) => (cur === 'yen' ? !!yen() && yen().spend(n) : !!wallet() && wallet().spend(cur, n));
  const one = (a) => a[Math.min(a.length - 1, Math.floor(random() * a.length))], back = ['back', 'ほかの話をする'];
  function buy(g) {
    if (g.lv && G.level.lv < g.lv) return `それは、Lv ${g.lv} からのお客様だけにお出ししています。`; if (g.tier && G.gear.data().weapons.length >= MAX_WEAPONS) return `持ち物がいっぱいのようです（武器は ${MAX_WEAPONS} 本まで）。`;
    if (have(g.cur) < g.price || !pay(g.cur, g.price)) return `恐れ入ります、${CURNAME[g.cur]}が足りないようです。`;
    if (g.tier) { const type = one(X.tiers(g.tier)), d = G.gear.data(); d.weapons.push({ type, grade: 'std', mat: null, dur: X.dur(type, 'std') }); G.gear.load(d); G.toast(`「${X.wname(type)}」を買った（${X.tierName(g.tier)}）`); return `「${X.wname(type)}」でございます。お似合いですよ。`; }
    if (g.food) { const [lo, hi, n] = g.food, all = foods().filter((f) => !f.loot && f.grade >= lo && f.grade <= hi); for (let k = 0; k < n && all.length; k++) kitchen.get(one(all).name, 1, true); G.toast(`${g.name} を買った`); return '今朝届いたばかりです。どうぞ、お早めに。'; }
    const d = G.gear.data(); G.gear.load({ ...d, bandages: (d.bandages || 0) + 30 }); const r = rope(); if (r) r.add(10); G.hp = G.maxHp; G.toast(`${g.name} を買った`); return '傷はもう、ふさがっていますよ。';
  }
  return {
    has: (id) => id in LUX,
    /** lux = 品を見る / lux:w5 = 買う */
    step(cmd, id) {
      const list = LUX[id]; if (!list) return { text: '本日は、お売りできる品がございません。', buttons: [back] }; const g = list.find((x) => cmd === `lux:${x.id}`), text = g ? buy(g) : '武器は箱を開けるまで、どれかは秘密でございます。', curs = [...new Set(list.map((x) => x.cur))];
      return { text: `${text}（持っている: ${curs.map((c) => UNIT[c](have(c))).join('・')}）`, buttons: [...list.map((x) => [`lux:${x.id}`, `${x.name}　${UNIT[x.cur](x.price)}${x.lv && G.level.lv < x.lv ? `（Lv ${x.lv} から）` : ''}`]), back] };
    },
  };
}
