// レベルの進み方（純ロジック）。必要経験値の式・既存セーブの換算・強化ポイント・ひらめき・山場まで待たせる判定。
// `?classiclevel` のときは、元のゲームと同じ式・同じ出し方（classic = true）。
export const CAP = 50;                       // 元のゲームの最大レベル
export const HOLD_MAX_S = 20;                // 山場まで待たせる最長時間（秒）
export const LOW_HP = 0.35;                  // 体力がこれを下回ったら、待たせず出す（回復の安心）
export const COMBO_NODES = [10, 25, 50];     // コンボの山場
export const FLASH = { chance: 0.06, boss: 0.3, mult: 3 };

export const needOld = (n) => 30 + (n - 1) * 20;
export const needNew = (n) => Math.round((30 + (n - 1) * 20) * (1 + ((n - 1) * (n - 1)) / 170));
export const need = (n, classic = false) => (classic ? needOld(n) : needNew(n));

// 総経験値 → { lv, into }（into = 今のレベルの中で貯めた分）
export function levelOf(total, classic = false) {
  let lv = 1, e = Math.max(0, total);
  while (lv < CAP && e >= need(lv, classic)) e -= need(lv++, classic);
  return { lv, into: e };
}
export function totalFor(lv, into, classic = false) { let s = 0; for (let i = 1; i < lv; i++) s += need(i, classic); return s + into; }

// 既存のセーブ（元の式で貯めた総経験値）を、新しい式でも「同じレベル・同じ進み具合」になるよう換算する
export function migrateTotal(oldTotal) {
  const { lv, into } = levelOf(oldTotal, true);
  if (lv >= CAP) return totalFor(CAP, 0, false);
  return totalFor(lv, Math.floor((into / needOld(lv)) * needNew(lv)), false);
}
export const CURVE_KEY = 'nr-exp-curve', CURVE_VER = 'v2';
export function loadTotal(storage, classic = false) {
  let raw = 0; try { raw = Math.max(0, Number(storage.getItem('nr-exp')) || 0); } catch { raw = 0; }
  if (classic) return raw;
  let ver = null; try { ver = storage.getItem(CURVE_KEY); } catch { ver = null; }
  if (ver === CURVE_VER) return raw;
  const t = migrateTotal(raw);
  try { storage.setItem('nr-exp', String(t)); storage.setItem(CURVE_KEY, CURVE_VER); } catch { /* 保存できなくても遊びは止めない */ }
  return t;
}

// 強化ポイント: 新しい式では 2 レベルごと（Lv3・5・7…）に 1 つ。classic は毎レベル
export const perkPoints = (lv, classic = false) => (classic ? lv - 1 : Math.floor((lv - 1) / 2));
export const perksOnLevel = (prev, lv, classic = false) => (classic ? 1 : Math.max(0, perkPoints(lv) - perkPoints(prev)));   // classic は元のゲームどおり 1 回につき 1 つ

// 山場まで待たせる: 上がるはずの経験値のうち、レベルが上がる直前（あと 1）までを今入れ、残りは held へ
export function holdPlan({ c, t, e, held, peak, cap = CAP, classic = false }) {
  if (c < 0) return { add: c, held };   // 減らす（管理者のレベル調整など）はそのまま通す
  const all = Math.max(0, c) + held;
  if (classic || t >= cap || peak) return { add: all, held: 0 };
  const room = Math.max(0, need(t, false) - e - 1);
  return all <= room ? { add: all, held: 0 } : { add: room, held: all - room };
}

// ひらめき: 倒した 1 回につき 1 回だけ抽選。当たると経験値が 3 倍
export const flashRoll = (rnd, boss) => rnd() < (boss ? FLASH.boss : FLASH.chance);

// あと少し: 80% で脈打ち、90% で「あと N」を出す
export function nearState(into, nd) {
  const r = nd > 0 ? into / nd : 0;
  return { near: r >= 0.8, show: r >= 0.9, left: Math.max(0, Math.ceil(nd - into)) };
}

// 山場の判定。prev / cur は { combo, chased, day, hp }。当たったものの名前を返す（なければ null）
export function peakOf(prev, cur) {
  if (!prev) return null;
  for (const n of COMBO_NODES) if (prev.combo < n && cur.combo >= n) return 'combo';
  if (prev.chased && !cur.chased) return 'chase';
  if (prev.day < 0.6 && cur.day >= 0.6) return 'dawn';
  if (cur.hp < LOW_HP) return 'lowhp';
  return null;
}
