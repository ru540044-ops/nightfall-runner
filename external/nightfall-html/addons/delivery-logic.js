// デリバリー（純ロジック）。チェーンはすべて架空の名前（実在の店名・ロゴは使わない）。値段は yen。夜は 1.5 倍で、届くのも遅い。
// 回復は割合（hp = 最大 HP の何割・en = スタミナの何割）。注文 → 数十秒後に玄関の前へ届く（箱）→ 家で受け取る → 食料庫 → 食べる
export const MAX_OPEN = 3;       // 同時に頼める数
export const NIGHT_MUL = 1.5;
export const CHAINS = [
  { id: 'bigb', name: 'ビッグバーガー', icon: '🍔', wait: 30, items: [{ id: 'single', name: 'シングルバーガー', price: 350, hp: 0.12, en: 0.1 }, { id: 'double', name: 'ダブルバーガーセット', price: 900, hp: 0.3, en: 0.25 }, { id: 'family', name: 'ファミリーパック', price: 2400, hp: 0.65, en: 0.5 }] },
  { id: 'chick', name: 'チキンハウス', icon: '🍗', wait: 35, items: [{ id: 'nugget', name: 'ナゲット', price: 300, hp: 0.1, en: 0.12 }, { id: 'bucket', name: 'フライドチキンバケツ', price: 1200, hp: 0.4, en: 0.3 }, { id: 'feast', name: 'チキン大宴会', price: 3000, hp: 0.8, en: 0.6 }] },
  { id: 'porto', name: 'ピザ・ポルト', icon: '🍕', wait: 45, items: [{ id: 'slice', name: 'ピザ 1 切れ', price: 400, hp: 0.14, en: 0.08 }, { id: 'large', name: 'Lサイズのピザ', price: 1600, hp: 0.5, en: 0.35 }, { id: 'party', name: 'パーティーセット', price: 3800, hp: 1, en: 0.7 }] },
  { id: 'cafe', name: 'カフェ・ノクターン', icon: '☕', wait: 25, items: [{ id: 'coffee', name: 'ブラックコーヒー', price: 250, hp: 0.04, en: 0.45 }, { id: 'latte', name: 'ラテとサンド', price: 700, hp: 0.2, en: 0.6 }, { id: 'night', name: '夜更かしセット', price: 1500, hp: 0.3, en: 1 }] },
  { id: 'ramen', name: '麺屋 夜明け', icon: '🍜', wait: 40, items: [{ id: 'shoyu', name: '醤油ラーメン', price: 600, hp: 0.28, en: 0.2 }, { id: 'miso', name: '味噌ラーメン大盛り', price: 1100, hp: 0.5, en: 0.3 }, { id: 'zen', name: '全部のせ', price: 2000, hp: 0.75, en: 0.5 }] },
];
export const mealKey = (chain, item) => `${chain}.${item}`;
export function mealOf(key) {
  const [c, i] = String(key).split('.'), ch = CHAINS.find((x) => x.id === c), it = ch && ch.items.find((x) => x.id === i);
  return it ? { key, chain: ch, ...it } : null;
}
export const priceOf = (meal, night) => Math.round(meal.price * (night ? NIGHT_MUL : 1));
// 待ち時間（秒）。家から遠いほど少し長い。夜は 1.4 倍。20〜120 秒
export const waitOf = (meal, dist, night) => Math.round(Math.min(120, Math.max(20, meal.chain.wait + (Number.isFinite(dist) ? dist : 0) * 0.05)) * (night ? 1.4 : 1));
export const pantryCount = (life) => Object.values(life.pantry).reduce((a, n) => a + n, 0);
const dfail = (msg) => ({ ok: false, msg });
const dcopy = (l) => ({ ...l, pantry: { ...l.pantry }, orders: l.orders.map((o) => ({ ...o })), boxes: l.boxes.map((o) => ({ ...o })), follow: [...l.follow] });

// 注文する。yen が足りない・同時に頼みすぎ、は断る。life は変えず、新しい life を返す
export function placeOrder(life, { key, balance, now, dist = 0, night = false }) {
  const meal = mealOf(key); if (!meal) return dfail('その品物はありません');
  if (life.orders.length + life.boxes.length >= MAX_OPEN) return dfail(`同時に頼めるのは ${MAX_OPEN} つまでです（届いた箱を受け取ってください）`);
  const cost = priceOf(meal, night); if (!(balance >= cost)) return dfail(`yen が足りません（${cost}）`);
  const n = dcopy(life), wait = waitOf(meal, dist, night); n.orders.push({ id: n.seq, key, ready: now + wait * 1000 }); n.seq += 1;
  return { ok: true, life: n, cost, wait, msg: `${meal.name} を注文しました（約 ${wait} 秒）` };
}
// 時間が来た注文を、玄関の前の箱へ。届いた分の一覧も返す
export function arriveOrders(life, now) {
  const done = life.orders.filter((o) => o.ready <= now); if (!done.length) return { life, arrived: [] };
  const n = dcopy(life); n.orders = n.orders.filter((o) => o.ready > now); for (const o of done) n.boxes.push({ id: o.id, key: o.key });
  return { life: n, arrived: done.map((o) => mealOf(o.key)).filter(Boolean) };
}
// 箱を受け取って食料庫へ。いっぱいなら断る
export function pickupBox(life, id, cap) {
  const b = life.boxes.find((x) => x.id === id); if (!b) return dfail('その箱はありません');
  if (pantryCount(life) >= cap) return dfail(`食料庫がいっぱいです（${cap}）`);
  const n = dcopy(life); n.boxes = n.boxes.filter((x) => x.id !== id); n.pantry[b.key] = (n.pantry[b.key] || 0) + 1;
  return { ok: true, life: n, msg: `${(mealOf(b.key) || {}).name || '料理'} を食料庫へ入れた` };
}
// 食べる。回復量を返す（最大 HP・今の HP・スタミナを受け取り、増える分だけ）
export function eatMeal(life, key, { hp, maxHp, en }) {
  const meal = mealOf(key); if (!meal || !(life.pantry[key] > 0)) return dfail('その料理はありません');
  const n = dcopy(life); n.pantry[key] -= 1; if (!n.pantry[key]) delete n.pantry[key];
  const addHp = Math.min(maxHp - hp, Math.round(maxHp * meal.hp)), addEn = Math.min(1 - en, meal.en);
  return { ok: true, life: n, addHp: Math.max(0, addHp), addEn: Math.max(0, addEn), msg: `${meal.name}を食べた` };
}
