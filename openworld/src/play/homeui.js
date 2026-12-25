// 自分の家の場所（地図の印と、入口）。中の事は house.js
import { homeOf } from './data.js';
import { spotAt } from './spots.js';

export function createHomeUi(X) {
  const { G, save } = X; let spots = []; const S = {
    /** 国が変わった時・家が増えた時に、場所を出し直す */
    lay() { spots = save.homes.map((h) => homeOf(h.id)).filter((o) => o && o.land === G.land.id).map((o) => ({ o, ...(G.land.real ? { x: o.at[0], z: o.at[1] } : spotAt(G.land, o.at[0], o.at[1])) })); return spots; }, get spots() { return spots; },
    near(m) { return m.y < 3 ? spots.find((q) => Math.hypot(q.x - m.x, q.z - m.z) < 3.4) || null : null; },
  }; return S;
}
