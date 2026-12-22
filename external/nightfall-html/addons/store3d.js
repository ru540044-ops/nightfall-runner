// 食料品店「SUPER」の当たり判定と店員の場所。見た目は store-view.js が描く（形は store-plan.js が 1 か所で決める）。
// gy() 内の h() ヘルパー h(x, 高さ中心, z, 幅x, 高さ, 奥行z, 材質名, 固体か) を受け取る。材質 'nr-solid' はゲームの材質の表に無いので、描かれずに当たり判定だけになる。
import { storePlan } from './store-plan.js';

/** S = { x, z, w, d }（集落中心からの相対）。(a, l) = 集落中心。stations に grocer を追加し、見た目を作る側へ店の場所を知らせる */
export function buildStore(h, stations, rand, S, a, l) {
  const cx = a + S.x, cz = l + S.z, p = storePlan(S), s = p.spec;
  for (const [x, y, z, w, hh, d] of p.solids) h(cx + x, y, cz + z, w, hh, d, 'nr-solid', true);
  // 店員: 窓口の内側に立ち、広場側 (+z) を向く
  stations.push({ role: 'grocer', x: cx + s.winX, z: cz + s.zf - 1.1, yaw: 0 });
  const list = (globalThis.__nrStores ||= []); if (!list.some((o) => o.x === cx && o.z === cz)) list.push({ x: cx, z: cz, w: S.w, d: S.d });
  return { door: { x: cx + s.doorX, z: cz + s.zf }, window: { x: cx + s.winX, z: cz + s.zf } };
}
