// ガレージの倉庫（純ロジック）。武器・素材・包帯を、持ち物（gear.data() の形）との間で預ける・出す。保存は `nr-garage`。
// 渡す・返すのは新しい値（元の値は書き換えない）。失敗は { ok:false, msg }。
export const GARAGE_KEY = 'nr-garage';
export const BAG_WEAPONS = 20;      // 持ち物の武器の上限
export const emptyStore = () => ({ weapons: [], mats: {}, bandages: 0, parked: [] });
const nonNeg = (n) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

export function normalize(raw) {
  const s = emptyStore(); if (!raw || typeof raw !== 'object') return s;
  if (Array.isArray(raw.weapons)) s.weapons = raw.weapons.filter((w) => w && typeof w.type === 'string').map((w) => ({ type: w.type, grade: w.grade, mat: w.mat ?? null, dur: Number.isFinite(w.dur) ? w.dur : -1 }));
  if (raw.mats && typeof raw.mats === 'object') for (const [k, v] of Object.entries(raw.mats)) if (nonNeg(v) && /^[\w-]{1,32}$/.test(k)) s.mats[k] = nonNeg(v);
  s.bandages = nonNeg(raw.bandages);
  if (Array.isArray(raw.parked)) s.parked = [...new Set(raw.parked.filter((k) => typeof k === 'string' && /^[a-z0-9]+\.[a-z0-9]+$/i.test(k)))].slice(0, 16);
  return s;
}
// 使っている枠: 武器 1 本 = 1 枠、素材は種類ごとに 1 枠。包帯は枠を使わない
export const used = (s) => s.weapons.length + Object.keys(s.mats).length;
const fail = (msg) => ({ ok: false, msg });
const cloneBag = (b) => ({ ...b, weapons: b.weapons.map((w) => ({ ...w })), mats: { ...b.mats } });

export function depositWeapon(bag, store, i, cap) {
  if (!Number.isInteger(i) || i < 0 || i >= bag.weapons.length) return fail('その武器はありません');
  if (bag.weapons.length <= 1) return fail('最後の 1 本は預けられません');
  if (used(store) >= cap) return fail('倉庫がいっぱいです');
  const b = cloneBag(bag), s = normalize(store), [w] = b.weapons.splice(i, 1); s.weapons.push({ ...w });
  b.index = Math.min(b.index || 0, b.weapons.length - 1); return { ok: true, bag: b, store: s, msg: '預けました' };
}
export function withdrawWeapon(bag, store, i) {
  if (!Number.isInteger(i) || i < 0 || i >= store.weapons.length) return fail('その武器はありません');
  if (bag.weapons.length >= BAG_WEAPONS) return fail('持ち物がいっぱいです');
  const b = cloneBag(bag), s = normalize(store), [w] = s.weapons.splice(i, 1); b.weapons.push({ ...w }); return { ok: true, bag: b, store: s, msg: '出しました' };
}
export function depositMat(bag, store, id, n, cap) {
  const have = nonNeg(bag.mats[id]), want = Math.min(have, nonNeg(n) || have); if (!want) return fail('その素材はありません');
  const s = normalize(store); if (!s.mats[id] && used(s) >= cap) return fail('倉庫がいっぱいです');
  const b = cloneBag(bag); b.mats[id] = have - want; if (!b.mats[id]) delete b.mats[id]; s.mats[id] = (s.mats[id] || 0) + want; return { ok: true, bag: b, store: s, msg: `素材を ${want} 個預けました` };
}
export function withdrawMat(bag, store, id, n) {
  const have = nonNeg(store.mats[id]), want = Math.min(have, nonNeg(n) || have); if (!want) return fail('その素材はありません');
  const b = cloneBag(bag), s = normalize(store); s.mats[id] = have - want; if (!s.mats[id]) delete s.mats[id]; b.mats[id] = nonNeg(b.mats[id]) + want; return { ok: true, bag: b, store: s, msg: `素材を ${want} 個出しました` };
}
export function moveBandages(bag, store, n, toStore) {
  const from = toStore ? nonNeg(bag.bandages) : nonNeg(store.bandages), want = Math.min(from, nonNeg(n) || from); if (!want) return fail('包帯がありません');
  const b = cloneBag(bag), s = normalize(store); b.bandages = nonNeg(b.bandages) + (toStore ? -want : want); s.bandages = nonNeg(s.bandages) + (toStore ? want : -want);
  return { ok: true, bag: b, store: s, msg: `包帯を ${want} 個${toStore ? '預けました' : '出しました'}` };
}
export function setParked(store, key, on) {
  const s = normalize(store), set = new Set(s.parked); if (on) set.add(key); else set.delete(key); s.parked = [...set]; return s;
}
export function loadGarage(storage) { try { return normalize(JSON.parse(storage.getItem(GARAGE_KEY))); } catch { return emptyStore(); } }
export function saveGarage(storage, store) { try { storage.setItem(GARAGE_KEY, JSON.stringify(normalize(store))); return true; } catch { return false; } }
