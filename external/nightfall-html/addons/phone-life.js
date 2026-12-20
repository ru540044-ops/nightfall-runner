// スマホの「おうち」「注文」タブの中身（ブロックの表を作るだけ。DOM・ゲームには触らない）。操作は phone-main.js が home-life.js へ渡す。
import { KIND_NAME } from './rooms-logic.js';
import { CHAINS, mealOf, NIGHT_MUL } from './delivery-logic.js';
import { DOG_NAMES, DOG } from './dogs-logic.js';
import { fmt } from './yen-core.js';

const pct = (v) => `${Math.round(v * 100)}%`;
export function lifeBlocks({ life, home }) {
  const b = [{ t: 'h', text: 'おうち' }], on = !!home.tierInfo.lux, room = life.room, fol = life.dogs.followers;
  if (!on) { b.push({ t: 'p', text: 'ベッドルーム・サウナ・大浴場・発電所・犬は、豪華な家（タワマン・シェルター・セキュリティーハウス）で使えます。ショップで買うか、コマンドで変えられます。' }); return b; }
  b.push({ t: 'kv', k: 'いる部屋', v: life.roomName || '部屋の外' }, { t: 'kv', k: '発電所', v: life.power ? '入っている' : '切れている（暗い・サウナと大浴場は止まる）' });
  b.push({ t: 'btn', id: 'sleep', label: '🛏 寝る（夜明けまで）', sub: 'ベッドルームの中で。夕方から夜の間だけ。HP とスタミナが全回復します', off: !(room && room.kind === 'bedroom') });
  b.push({ t: 'btn', id: `power:${life.power ? 'off' : 'on'}`, label: life.power ? '⚡ 発電所を切る' : '⚡ 発電所を入れる', sub: '発電所の部屋の中で押します。切ると家の明かりが落ちて、UV の安全地帯もなくなります', off: !(room && room.kind === 'power') });
  b.push({ t: 'p', text: 'サウナ・大浴場・ベッドルームの中では、HP とスタミナが家の中より早く戻ります（サウナと大浴場は電気が要ります）。更衣室は、いまは部屋だけです。' });
  b.push({ t: 'h', text: '食料庫' }, { t: 'kv', k: '入っている数', v: `${life.pantryCount} / ${life.foodCap}` });
  const keys = Object.keys(life.life.pantry); if (!keys.length) b.push({ t: 'p', text: '空です。「注文」で頼むと、玄関の前に届きます。' });
  for (const k of keys) { const m = mealOf(k); if (m) b.push({ t: 'item', text: `${m.chain.icon} ${m.name} ×${life.life.pantry[k]}　HP ${pct(m.hp)}・スタミナ ${pct(m.en)}`, acts: [{ id: `eat:${k}`, label: '食べる' }] }); }
  b.push({ t: 'h', text: `犬（ついてくるのは ${DOG.maxFollow} 匹まで）` }, { t: 'kv', k: 'ついてくる犬', v: `${fol.length} / ${DOG.maxFollow}` });
  for (let i = 0; i < 10; i++) { const f = fol.includes(i); b.push({ t: 'item', text: `🐕 ${DOG_NAMES[i]}　${f ? 'ついてくる' : '家の見回り'}`, acts: [{ id: `dog:${i}`, label: f ? '家に戻す' : '連れて行く', off: !f && fol.length >= DOG.maxFollow }] }); }
  b.push({ t: 'p', text: '連れて行った犬は、近くの敵に噛みつきます（ライネルなどのボスには近づきません）。' });
  return b;
}

export function orderBlocks({ life, home, now }) {
  const b = [{ t: 'h', text: '注文中・届いた箱' }], L = life.life, full = life.open >= life.maxOpen;
  for (const o of L.orders) { const m = mealOf(o.key); if (m) b.push({ t: 'item', text: `🛵 ${m.name}　あと ${Math.max(0, Math.ceil((o.ready - now) / 1000))} 秒` }); }
  for (const x of L.boxes) { const m = mealOf(x.key); if (m) b.push({ t: 'item', text: `📦 ${m.name}（玄関の前）`, acts: [{ id: `pick:${x.id}`, label: '受け取る', off: !home.atHome() }] }); }
  if (!L.orders.length && !L.boxes.length) b.push({ t: 'p', text: 'いまは注文がありません。' });
  b.push({ t: 'p', text: `同時に ${life.maxOpen} つまで。届くのは家の玄関の前で、受け取りは家の近くです（食料庫へ入ります）。夜は値段が ${NIGHT_MUL} 倍で、届くのも遅くなります。` });
  for (const c of CHAINS) {
    b.push({ t: 'h', text: `${c.icon} ${c.name}` });
    for (const it of c.items) { const key = `${c.id}.${it.id}`, price = life.price(key); b.push({ t: 'item', text: `${it.name}　${fmt(price)}　HP ${pct(it.hp)}・スタミナ ${pct(it.en)}`, acts: [{ id: `order:${key}`, label: '注文', off: full || home.yen.balance < price }] }); }
  }
  b.push({ t: 'p', text: 'チェーンの名前はすべて架空です。' });
  return b;
}
