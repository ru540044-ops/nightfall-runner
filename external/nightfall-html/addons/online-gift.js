// プレゼント（武器）をゲームの持ち物に入れる。ゲームの公開関数 G.gear.data() / G.gear.load() だけを使う
export const BAG_LIMIT = 20;   // ゲーム側の武器の所持上限
export function grantWeapon(G, item) {
  if (!item || item.kind !== 'weapon' || typeof item.type !== 'string') return { ok: false, error: 'bad_item' };
  const d = G.gear.data();
  if (d.weapons.length >= BAG_LIMIT) return { ok: false, error: 'bag_full' };
  const before = d.weapons.length;
  d.weapons.push({ type: item.type, grade: 'std', mat: null, dur: item.dur === undefined ? -1 : item.dur });   // dur -1 は耐久∞
  G.gear.load(d);
  const after = G.gear.data().weapons.length;
  return after === before + 1 ? { ok: true } : { ok: false, error: 'unknown_weapon' };   // ゲームに無い武器は読み込み時に捨てられる
}
// 受け取り済みなのに持ち物に入れられなかった分を端末に残して、次の起動で再挑戦する
export function createPending(storage, key) {
  const read = () => { try { const v = JSON.parse(storage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = (v) => { try { storage.setItem(key, JSON.stringify(v.slice(0, 20))); } catch { /* 無視 */ } };
  return { list: read, add(item) { write([...read(), item]); }, replace: write };
}
