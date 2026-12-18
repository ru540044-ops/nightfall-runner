// 会話パネル用の店画面。step(cmd, siteId) -> { text, buttons:[[cmd,label],...] }
// 依存はすべて引数で受ける（G=ゲーム API、kitchen=料理アドオン、ITEMS 等）。localStorage キー nr-super
const KEY = 'nr-super';
const SIZE = { hamlet: 'M', village: 'L', fort: 'L', citadel: 'XL' };
export function createShop({ G, kitchen, ITEMS, TIERS, KINDS, L, now = () => Date.now(), storage = localStorage }) {
  const items = [...ITEMS.values()];
  const load = () => { try { return JSON.parse(storage.getItem(KEY)); } catch { return null; } };
  const state = () => {
    const s = L.freshState(load(), L.bucketOf(now()));
    return s;
  };
  const save = (s) => { try { storage.setItem(KEY, JSON.stringify(s)); } catch { /* 保存失敗は無視 */ } };
  const balance = () => G.gear.data().scrap | 0;
  const list = (siteId, s) => L.assortment(siteId, SIZE[siteId], items, s.bucket);
  const kindCount = (all) => { const c = {}; all.forEach((e) => { c[e.kind] = (c[e.kind] || 0) + 1; }); return c; };
  const head = () => `ネジ ${balance()}`;
  const back = [['back', 'ほかの話をする']];
  const EFFECT = { heal: '体力が回復', power: '攻撃力アップ', guard: '受けるダメージ軽減', speed: '足が速くなる', stamina: 'スタミナが増える',
    jump: 'ジャンプ力アップ', glide: '滑空が伸びる', regen: 'じわじわ回復', immune: '感染に強くなる', luck: 'ネジと経験値が増える' };
  const held = (name) => (kitchen.bag && kitchen.bag[name]) || 0;

  function root(siteId, note) {
    const s = state(), all = list(siteId, s), cnt = kindCount(all);
    const buttons = Object.keys(KINDS).filter((k) => cnt[k]).map((k) => [`sg:k:${k}`, `${KINDS[k].name}の食材 (${cnt[k]})`]);
    const rope = globalThis.__nrRope;
    const ropeBtn = rope ? [['sg:rope', `🪢 縄 ${rope.price}ネジ（持 ${rope.count()}）`]] : [];
    return { text: `${note ? note + '　' : ''}${head()}　食べるとしばらく効果が出る。鍋で料理もできる。縄は感染者を縛るのに使う。種類を選んでくれ。`, buttons: [...buttons, ...ropeBtn, ...back] };
  }
  function buyRope(siteId) {
    const rope = globalThis.__nrRope;
    if (!rope) return root(siteId);
    if (rope.count() >= rope.cap) return root(siteId, `縄は ${rope.cap} 本まで持てる。`);
    if (!G.gear.spend(rope.price)) return root(siteId, 'ネジが足りないね。');
    rope.add(1);
    return root(siteId, '縄を渡したよ。感染者に近づいて「縛る」（K キー）で使いな。');
  }
  function kindPage(siteId, kind, note) {
    const s = state(), all = list(siteId, s).filter((e) => e.kind === kind);
    const buttons = all.map((e) => {
      const left = L.remaining(s, siteId, e);
      return [left > 0 ? `sg:b:${kind}:${e.name}` : `sg:k:${kind}`, `${e.name}［${TIERS[e.grade - 1]}］ ${e.price}ネジ ${left > 0 ? '×' + left : '売切'}${held(e.name) ? '（持' + held(e.name) + '）' : ''}`];
    });
    return { text: `${note ? note + '　' : ''}${head()}｜${KINDS[kind].name}：${EFFECT[kind] || ''}（強さは名前の横）`, buttons: [...buttons, ['sg:root', '食材の種類へ戻る'], ...back] };
  }
  function buy(siteId, kind, name) {
    const s = state(), entry = list(siteId, s).find((e) => e.name === name);
    const held = (kitchen.bag && kitchen.bag[name]) || 0;
    const r = L.canBuy({ state: s, siteId, entry, balance: balance(), held });
    if (!r.ok) {
      const msg = { money: 'ネジが足りないね。外で倒してきな。', soldout: 'それは売り切れだよ。次の入荷を待ちな。', cap: 'それはもう99個持ってるじゃないか。', none: 'おや、その品は今日は置いてないんだ。' }[r.reason];
      return kindPage(siteId, kind, msg);
    }
    if (!G.gear.spend(entry.price)) return kindPage(siteId, kind, 'ネジが足りないね。');
    L.recordSale(s, siteId, name);
    save(s);
    kitchen.get(name, 1);
    return kindPage(siteId, kind, `まいど。「${name}」を渡したよ。`);
  }
  return {
    step(cmd, siteId) {
      if (!SIZE[siteId]) return null;
      if (cmd === 'groceries' || cmd === 'sg:root') return root(siteId);
      if (cmd === 'sg:rope') return buyRope(siteId);
      const p = cmd.split(':');
      if (p[1] === 'k' && KINDS[p[2]]) return kindPage(siteId, p[2]);
      if (p[1] === 'b' && KINDS[p[2]]) return buy(siteId, p[2], p.slice(3).join(':'));
      return root(siteId);
    },
    _state: state, _list: list,
  };
}
